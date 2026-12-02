/**
 * Batch processing queue engine.
 *
 * Runs inside the offscreen document so processing survives popup/tab
 * closes. Design:
 * - Images are processed strictly sequentially (the RMBG model needs
 *   ~200MB at 1024x1024; parallel inference would exhaust tab memory).
 * - The model is loaded once by `removeBackground` and stays hot across items.
 * - The batch manifest lives in chrome.storage.local ("batchState") and is
 *   the source of truth; UIs observe it via chrome.storage.onChanged.
 * - Heavy image data (inputs/outputs) lives in IndexedDB, not in the manifest.
 * - Progress writes are throttled to avoid hammering storage.local.
 * - If the browser closes mid-batch, in-flight state is detectable
 *   ("processing"/"pending" items with no live queue) and recoverable
 *   via BATCH_RETRY.
 */

import { getInput, putResult } from "./batch-idb.js";
import { getStorageValue, setStorageValue } from "./offscreen-storage.js";

/** storage.local key for the batch manifest */
export const BATCH_STATE_KEY = "batchState";

/**
 * Convert a Blob to a data URL (removeBackground's expected input format).
 * @param {Blob} blob
 * @returns {Promise<string>}
 */
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read input image"));
    reader.readAsDataURL(blob);
  });
}

export class BatchQueue {
  /**
   * @param {object} deps
   * @param {(imageDataUrl: string, sendProgress: (label: string, pct: number) => void, method: string) => Promise<string>} deps.removeBackground
   *        The single-image pipeline, injected to keep this module
   *       free of model-specific logic.
   */
  constructor({ removeBackground }) {
    this.removeBackground = removeBackground;
    this.running = false;
    this.cancelRequested = false;
    this.state = null;

    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (msg.type === "BATCH_START") {
        this.start(msg.items, msg.method)
          .then(() => sendResponse({ success: true }))
          .catch((e) => sendResponse({ success: false, error: e?.message }));
        return true;
      }
      if (msg.type === "BATCH_RETRY") {
        this.retry(msg.method)
          .then(() => sendResponse({ success: true }))
          .catch((e) => sendResponse({ success: false, error: e?.message }));
        return true;
      }
      if (msg.type === "BATCH_CANCEL") {
        this.cancelRequested = true;
        sendResponse({ success: true });
        return;
      }
      if (msg.type === "BATCH_STATUS") {
        sendResponse({ active: this.running, state: this.state });
        return;
      }
    });
  }

  /**
   * Start a new batch from staged items.
   * @param {Array<{ id: string, name: string, thumb: string }>} items
   *        Manifest entries only — blobs are already in IndexedDB.
   * @param {string} method "matting" | "segmentation"
   */
  async start(items, method) {
    if (this.running) throw new Error("A batch is already running");
    if (!items || items.length === 0) throw new Error("No images in batch");

    this.cancelRequested = false;
    this.state = {
      id: `batch_${Date.now()}`,
      method: method || "matting",
      createdAt: Date.now(),
      processing: true,
      current: null, // { id, name, label, pct } of in-flight image
      items: items.map((it) => ({
        ...it,
        status: "pending", // pending | processing | done | error
        error: null,
      })),
    };
    await this.save();
    // Don't await completion — callers get an immediate ACK and observe
    // progress via the batchState manifest in storage.local.
    this.run().catch((e) => console.error("AlphaDrop: batch run failed:", e));
  }

  /**
   * Resume an interrupted batch: re-queue every item that isn't done.
   * @param {string} [method] Optional method override.
   */
  async retry(method) {
    if (this.running) throw new Error("A batch is already running");

    const stored = await getStorageValue(BATCH_STATE_KEY);
    const state = stored;
    if (!state) throw new Error("No batch to resume");

    this.cancelRequested = false;
    state.method = method || state.method;
    state.processing = true;
    state.current = null;
    // Items stuck in "processing" (browser closed mid-image) go back to pending.
    for (const item of state.items) {
      if (item.status !== "done") {
        item.status = "pending";
        item.error = null;
      }
    }
    this.state = state;
    await this.save();
    // Don't await completion — progress is observed via storage.local.
    this.run().catch((e) => console.error("AlphaDrop: batch run failed:", e));
  }

  /** Process all pending items sequentially. */
  async run() {
    this.running = true;
    try {
      for (const item of this.state.items) {
        if (this.cancelRequested) break;
        if (item.status === "done") continue;
        await this.processItem(item);
      }
    } finally {
      this.running = false;
      this.state.processing = false;
      this.state.current = null;
      await this.save();
    }
  }

  /** Process one image: input (IndexedDB) -> model -> result (IndexedDB). */
  async processItem(item) {
    item.status = "processing";
    item.error = null;
    this.state.current = { id: item.id, name: item.name, label: "Starting", pct: 0 };
    await this.save();

    // Throttle manifest writes: per-image progress can tick many times a second.
    let lastEmit = 0;
    const onProgress = (label, pct) => {
      const now = Date.now();
      const isFinal = pct >= 100;
      if (!isFinal && now - lastEmit < 300) return;
      lastEmit = now;
      if (this.state?.current?.id === item.id) {
        this.state.current = { id: item.id, name: item.name, label, pct };
        this.save().catch(() => {});
      }
    };

    try {
      const input = await getInput(item.id);
      if (!input?.blob) throw new Error("Input image not found in storage");

      const dataUrl = await blobToDataUrl(input.blob);
      const resultDataUrl = await this.removeBackground(
        dataUrl,
        onProgress,
        this.state.method
      );

      const blob = await (await fetch(resultDataUrl)).blob();
      await putResult({ id: item.id, name: item.name, blob, createdAt: Date.now() });
      item.status = "done";
    } catch (e) {
      console.error(`AlphaDrop: batch item "${item.name}" failed:`, e);
      item.status = "error";
      item.error = e?.message || "Processing failed";
    } finally {
      this.state.current = null;
      await this.save();
    }
  }

  /** Persist the manifest (source of truth for any open batch UI). */
  save() {
    if (!this.state) return Promise.resolve();
    return setStorageValue(BATCH_STATE_KEY, this.state);
  }
}
