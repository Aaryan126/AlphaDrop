/**
 * AlphaDrop Batch Mode — full-tab UI.
 *
 * This page is a view only: it stages images (IndexedDB), sends the queue to
 * the offscreen document, and renders progress from the batchState manifest
 * in chrome.storage.local. Processing survives closing this tab.
 *
 * Note: BATCH_STATE_KEY is duplicated here (instead of imported) because
 * importing lib/batch-queue.js would execute its chrome.runtime listener
 * in this page's context.
 */

import { Zip, ZipDeflate } from "fflate";
import {
  putInput,
  deleteItem,
  deleteResult,
  getAllResults,
  getResult,
  clearAllBatchData,
} from "../lib/batch-idb.js";

const BATCH_STATE_KEY = "batchState";
// Testing limit for batch size — raise once memory behavior is verified.
const MAX_BATCH_SIZE = 25;
const ZIP_FILENAME = "alphadrop-no-bg.zip";

// ============================================
// DOM references
// ============================================

const el = {
  // Setup view
  setupView: document.getElementById("setup-view"),
  maxCount: document.getElementById("max-count"),
  dropZone: document.getElementById("drop-zone"),
  selectBtn: document.getElementById("select-btn"),
  fileInput: document.getElementById("file-input"),
  stagedSection: document.getElementById("staged-section"),
  stagedCount: document.getElementById("staged-count"),
  stagedGrid: document.getElementById("staged-grid"),
  clearStaged: document.getElementById("clear-staged"),
  setupControls: document.getElementById("setup-controls"),
  startBtn: document.getElementById("start-btn"),
  methodPills: document.querySelectorAll(".method-pill"),
  // Run view
  runView: document.getElementById("run-view"),
  headerActions: document.getElementById("header-actions"),
  resumeBanner: document.getElementById("resume-banner"),
  resumeDetail: document.getElementById("resume-detail"),
  resumeBtn: document.getElementById("resume-btn"),
  doneCount: document.getElementById("done-count"),
  totalCount: document.getElementById("total-count"),
  cancelBtn: document.getElementById("cancel-btn"),
  progressFill: document.getElementById("progress-fill"),
  currentLabel: document.getElementById("current-label"),
  queueList: document.getElementById("queue-list"),
  downloadAllBtn: document.getElementById("download-all-btn"),
  downloadAllLabel: document.getElementById("download-all-label"),
  newBatchBtn: document.getElementById("new-batch-btn"),
  // Shared
  errorBanner: document.getElementById("error-banner"),
  // Lightbox (enlarge view)
  lightbox: document.getElementById("lightbox"),
  lightboxContent: document.getElementById("lightbox-content"),
  lightboxImage: document.getElementById("lightbox-image"),
  lightboxLabel: document.getElementById("lightbox-label"),
  lightboxClose: document.getElementById("lightbox-close"),
  // Crop modal
  cropModal: document.getElementById("crop-modal"),
  cropImage: document.getElementById("crop-image"),
  cropImageContainer: document.getElementById("crop-image-container"),
  cropSelection: document.getElementById("crop-selection"),
  cropCancel: document.getElementById("crop-cancel"),
  cropReset: document.getElementById("crop-reset"),
  cropApply: document.getElementById("crop-apply"),
};

// ============================================
// State
// ============================================

/** Staged images before starting: [{ id, name, thumb, fullUrl }] */
let staged = [];
/** "matting" (Alpha) | "segmentation" (Object) */
let method = "matting";
/** Latest batch manifest from storage.local (null = none) */
let batchState = null;
/** Whether a live queue exists in the offscreen document right now */
let offscreenActive = false;

// ============================================
// Messaging helpers
// ============================================

/**
 * Send a runtime message and resolve with the response (or undefined on
 * failure — never rejects, so callers can treat "no reply" as absent).
 */
function sendRuntime(message) {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage(message, (res) => {
        void chrome.runtime.lastError; // suppress unchecked-error warning
        resolve(res);
      });
    } catch {
      resolve(undefined);
    }
  });
}

/** Make sure the offscreen document (and thus the queue) exists. */
async function ensureOffscreen() {
  await sendRuntime({ type: "ENSURE_OFFSCREEN" });
}

// ============================================
// View switching
// ============================================

function showSetup() {
  el.runView.classList.add("hidden");
  el.headerActions.classList.add("hidden");
  el.setupView.classList.remove("hidden");
  renderSetup();
}

function showRun() {
  el.setupView.classList.add("hidden");
  el.headerActions.classList.remove("hidden");
  el.runView.classList.remove("hidden");
  renderRun();
}

// ============================================
// Setup view: staging images
// ============================================

/**
 * Generate a thumbnail for the queue UI.
 * 320px keeps thumbs sharp at the sizes the staging grid renders
 * (the page is wide, so cells are much larger than the popup's frames).
 */
async function makeThumb(blob) {
  const bitmap = await createImageBitmap(blob);
  const size = 320;
  const scale = Math.min(size / bitmap.width, size / bitmap.height, 1);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

/**
 * Validate and stage dropped/selected files.
 */
async function addFiles(fileList) {
  const files = Array.from(fileList);
  let skipped = 0;
  let overLimit = 0;

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      skipped++;
      continue;
    }
    if (staged.length >= MAX_BATCH_SIZE) {
      overLimit++;
      continue;
    }
    const id = `item_${Date.now()}_${staged.length}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      const thumb = await makeThumb(file);
      // Raw file goes straight to IndexedDB — never held in page memory.
      await putInput({ id, name: file.name, blob: file });
      staged.push({
        id,
        name: file.name,
        thumb,
        fullUrl: URL.createObjectURL(file), // full-res for lightbox/crop
      });
    } catch (e) {
      console.error(`AlphaDrop: could not stage "${file.name}":`, e);
      skipped++;
    }
  }

  renderSetup();

  if (overLimit > 0) {
    showError(`Batch limit is ${MAX_BATCH_SIZE} images — ${overLimit} file(s) not added.`);
  } else if (skipped > 0) {
    showError(`${skipped} file(s) skipped — images only.`);
  }
}

async function removeStaged(id) {
  await deleteItem(id); // input + any stale result
  const item = staged.find((i) => i.id === id);
  if (item?.fullUrl) URL.revokeObjectURL(item.fullUrl);
  staged = staged.filter((i) => i.id !== id);
  renderSetup();
}

function renderSetup() {
  const hasImages = staged.length > 0;
  el.stagedSection.classList.toggle("hidden", !hasImages);
  el.setupControls.classList.toggle("hidden", !hasImages);
  el.stagedCount.textContent = staged.length;
  el.startBtn.disabled = !hasImages;
  el.startBtn.textContent = hasImages ? `Remove Backgrounds (${staged.length})` : "Remove Backgrounds";

  el.stagedGrid.replaceChildren(
    ...staged.map((item) => {
      const cell = document.createElement("div");
      cell.className = "staged-item";
      cell.title = item.name;

      const img = document.createElement("img");
      img.src = item.thumb;
      img.alt = item.name;

      // Hover buttons — same layout as the popup's preview frame buttons
      const buttons = document.createElement("div");
      buttons.className = "frame-buttons";

      const cropBtn = document.createElement("button");
      cropBtn.className = "frame-btn";
      cropBtn.title = "Crop";
      cropBtn.setAttribute("aria-label", `Crop ${item.name}`);
      cropBtn.innerHTML =
        '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
        '<path d="M6 2v14a2 2 0 0 0 2 2h14"/>' +
        '<path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>';
      cropBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openCropModal(item.id);
      });

      const expandBtn = document.createElement("button");
      expandBtn.className = "frame-btn";
      expandBtn.title = "Enlarge";
      expandBtn.setAttribute("aria-label", `Enlarge ${item.name}`);
      expandBtn.innerHTML =
        '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
        '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
      expandBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openLightbox(item);
      });

      buttons.append(cropBtn, expandBtn);

      const remove = document.createElement("button");
      remove.className = "remove-btn";
      remove.textContent = "×";
      remove.title = "Remove";
      remove.setAttribute("aria-label", `Remove ${item.name}`);
      remove.addEventListener("click", (e) => {
        e.stopPropagation();
        removeStaged(item.id);
      });

      // Click anywhere on the card enlarges the image
      cell.addEventListener("click", () => openLightbox(item));

      cell.append(img, buttons, remove);
      return cell;
    })
  );
}

// ============================================
// Starting / resuming / cancelling
// ============================================

async function startBatch() {
  if (staged.length === 0) return;
  el.startBtn.disabled = true;

  await ensureOffscreen();
  const res = await sendRuntime({ type: "BATCH_START", items: staged, method });

  if (!res?.success) {
    el.startBtn.disabled = false;
    showError(res?.error || "Failed to start batch processing.");
    return;
  }
  // Manifest updates from storage.onChanged take over from here.
  showRun();
}

async function resumeBatch() {
  el.resumeBtn.disabled = true;
  await ensureOffscreen();
  const res = await sendRuntime({ type: "BATCH_RETRY", method: batchState?.method });
  el.resumeBtn.disabled = false;
  if (!res?.success) {
    showError(res?.error || "Failed to resume batch.");
  }
  // storage.onChanged re-renders once the queue is live.
}

async function cancelBatch() {
  await sendRuntime({ type: "BATCH_CANCEL" });
  el.cancelBtn.classList.add("hidden");
  el.currentLabel.textContent = "Cancelling — finishing current image…";
}

// ============================================
// Run view: rendering from the batch manifest
// ============================================

function needsResume() {
  if (!batchState || offscreenActive) return false;
  // Interrupted (stuck "processing") or cancelled (items still "pending")
  return batchState.items.some((i) => i.status === "pending" || i.status === "processing");
}

function renderRun() {
  if (!batchState) return;
  const items = batchState.items;
  const total = items.length;
  const done = items.filter((i) => i.status === "done").length;
  const failed = items.filter((i) => i.status === "error").length;
  const running = Boolean(batchState.processing) && offscreenActive;

  // Counts + progress bar (finished images + fraction of in-flight image)
  el.doneCount.textContent = done;
  el.totalCount.textContent = total;
  const current = batchState.current;
  const currentPct = current ? (current.pct || 0) / 100 : 0;
  const overall = total > 0 ? ((done + currentPct) / total) * 100 : 0;
  el.progressFill.style.width = `${Math.min(100, overall)}%`;

  // Current item label
  if (running && current) {
    el.currentLabel.textContent =
      `Processing “${current.name}” — ${current.label || ""} ${Math.round(current.pct || 0)}%`;
  } else if (!batchState.processing) {
    el.currentLabel.textContent = failed > 0
      ? `Finished with ${failed} failure(s).`
      : "All done.";
  } else {
    el.currentLabel.textContent = "";
  }

  // Resume banner (items not processed and no live queue)
  el.resumeBanner.classList.toggle("hidden", !needsResume());
  if (needsResume()) {
    const remaining = items.filter((i) => i.status === "pending" || i.status === "processing").length;
    el.resumeDetail.textContent =
      `${remaining} image(s) weren't processed. Results so far are safe.`;
  }

  // Cancel only makes sense while a live queue is working
  el.cancelBtn.classList.toggle("hidden", !running);

  // Queue rows
  el.queueList.replaceChildren(...items.map(renderQueueItem));

  // Footer actions
  el.downloadAllBtn.classList.toggle("hidden", done === 0);
  el.downloadAllLabel.textContent = `Download all (.zip)`;
  el.downloadAllBtn.disabled = running;
  el.newBatchBtn.disabled = running;
}

function renderQueueItem(item) {
  const row = document.createElement("div");
  row.className = "queue-item";

  const thumb = document.createElement("img");
  thumb.className = "queue-thumb";
  thumb.src = item.thumb;
  thumb.alt = "";

  const nameWrap = document.createElement("div");
  nameWrap.className = "queue-name";
  nameWrap.textContent = item.name;
  if (item.status === "error" && item.error) {
    const err = document.createElement("span");
    err.className = "queue-error";
    err.textContent = item.error;
    err.title = item.error;
    nameWrap.appendChild(err);
  }

  row.append(thumb, nameWrap, renderStatusChip(item));

  if (item.status === "done") {
    row.appendChild(renderDownloadButton(item));
  }
  return row;
}

function renderStatusChip(item) {
  const chip = document.createElement("span");
  chip.className = `status-chip ${item.status}`;

  if (item.status === "pending") {
    chip.textContent = "Waiting";
  } else if (item.status === "processing") {
    const spinner = document.createElement("span");
    spinner.className = "chip-spinner";
    const pct = batchState?.current?.id === item.id
      ? ` ${Math.round(batchState.current.pct || 0)}%`
      : "";
    chip.append(spinner, document.createTextNode(`Processing${pct}`));
  } else if (item.status === "done") {
    chip.textContent = "Done";
  } else {
    chip.textContent = "Failed";
  }
  return chip;
}

function renderDownloadButton(item) {
  const btn = document.createElement("button");
  btn.className = "item-download";
  btn.title = "Download";
  btn.setAttribute("aria-label", `Download ${outputName(item.name)}`);
  btn.innerHTML =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>' +
    '<polyline points="7 10 12 15 17 10"/>' +
    '<line x1="12" y1="15" x2="12" y2="3"/></svg>';
  btn.addEventListener("click", async () => {
    const record = await getResult(item.id);
    if (record?.blob) triggerDownload(record.blob, outputName(record.name));
  });
  return btn;
}

// ============================================
// Lightbox (enlarge view)
// ============================================

function openLightbox(item) {
  el.lightboxImage.src = item.fullUrl;
  el.lightboxLabel.textContent = item.name;
  el.lightbox.classList.add("active");
}

function closeLightbox() {
  el.lightbox.classList.remove("active");
}

// ============================================
// Crop (ported from the popup's crop modal)
// ============================================

const cropState = {
  itemId: null,
  imageWidth: 0,
  imageHeight: 0,
  displayWidth: 0,
  displayHeight: 0,
  selection: { x: 0, y: 0, width: 0, height: 0 },
  isDragging: false,
  dragType: null,
  dragStart: { x: 0, y: 0 },
  selectionStart: { x: 0, y: 0, width: 0, height: 0 },
};

function openCropModal(itemId) {
  const item = staged.find((i) => i.id === itemId);
  if (!item) return;
  cropState.itemId = itemId;

  // Clear src first so onload re-fires even if cropping the same image twice
  el.cropImage.src = "";
  el.cropImage.src = item.fullUrl;
  el.cropImage.onload = () => {
    cropState.imageWidth = el.cropImage.naturalWidth;
    cropState.imageHeight = el.cropImage.naturalHeight;
    cropState.displayWidth = el.cropImage.offsetWidth;
    cropState.displayHeight = el.cropImage.offsetHeight;
    resetCropSelection();
  };

  el.cropModal.classList.add("active");
}

function closeCropModal() {
  el.cropModal.classList.remove("active");
  cropState.isDragging = false;
}

function resetCropSelection() {
  cropState.selection = {
    x: 0,
    y: 0,
    width: cropState.displayWidth,
    height: cropState.displayHeight,
  };
  updateCropSelectionUI();
}

function updateCropSelectionUI() {
  const sel = cropState.selection;
  el.cropSelection.style.left = `${sel.x}px`;
  el.cropSelection.style.top = `${sel.y}px`;
  el.cropSelection.style.width = `${sel.width}px`;
  el.cropSelection.style.height = `${sel.height}px`;
}

function handleCropMouseDown(e) {
  const target = e.target;

  if (target.classList.contains("crop-handle")) {
    cropState.isDragging = true;
    cropState.dragType = target.dataset.handle;
  } else if (target === el.cropSelection || target.closest(".crop-selection")) {
    cropState.isDragging = true;
    cropState.dragType = "move";
  } else {
    return;
  }

  cropState.dragStart = { x: e.clientX, y: e.clientY };
  cropState.selectionStart = { ...cropState.selection };

  e.preventDefault();
}

function handleCropMouseMove(e) {
  if (!cropState.isDragging) return;

  const dx = e.clientX - cropState.dragStart.x;
  const dy = e.clientY - cropState.dragStart.y;
  const start = cropState.selectionStart;
  const minSize = 20;

  let newX = start.x;
  let newY = start.y;
  let newWidth = start.width;
  let newHeight = start.height;

  if (cropState.dragType === "move") {
    newX = Math.max(0, Math.min(cropState.displayWidth - start.width, start.x + dx));
    newY = Math.max(0, Math.min(cropState.displayHeight - start.height, start.y + dy));
  } else {
    const handle = cropState.dragType;

    if (handle.includes("w")) {
      const maxDx = start.width - minSize;
      const clampedDx = Math.max(-start.x, Math.min(maxDx, dx));
      newX = start.x + clampedDx;
      newWidth = start.width - clampedDx;
    }
    if (handle.includes("e")) {
      newWidth = Math.max(minSize, Math.min(cropState.displayWidth - start.x, start.width + dx));
    }

    if (handle.includes("n")) {
      const maxDy = start.height - minSize;
      const clampedDy = Math.max(-start.y, Math.min(maxDy, dy));
      newY = start.y + clampedDy;
      newHeight = start.height - clampedDy;
    }
    if (handle.includes("s")) {
      newHeight = Math.max(minSize, Math.min(cropState.displayHeight - start.y, start.height + dy));
    }
  }

  cropState.selection = { x: newX, y: newY, width: newWidth, height: newHeight };
  updateCropSelectionUI();
}

function handleCropMouseUp() {
  cropState.isDragging = false;
  cropState.dragType = null;
}

async function applyCrop() {
  const sel = cropState.selection;
  const item = staged.find((i) => i.id === cropState.itemId);

  const scaleX = cropState.imageWidth / cropState.displayWidth;
  const scaleY = cropState.imageHeight / cropState.displayHeight;

  const cropX = Math.round(sel.x * scaleX);
  const cropY = Math.round(sel.y * scaleY);
  const cropWidth = Math.round(sel.width * scaleX);
  const cropHeight = Math.round(sel.height * scaleY);

  const cropCanvas = document.createElement("canvas");
  cropCanvas.width = cropWidth;
  cropCanvas.height = cropHeight;
  const ctx = cropCanvas.getContext("2d");
  ctx.drawImage(
    el.cropImage,
    cropX, cropY, cropWidth, cropHeight,
    0, 0, cropWidth, cropHeight
  );

  closeCropModal();
  if (!item) return;

  try {
    const croppedDataUrl = cropCanvas.toDataURL("image/png");
    const blob = await (await fetch(croppedDataUrl)).blob();

    await deleteResult(item.id); // stale result from a previous run
    await putInput({ id: item.id, name: item.name, blob });

    URL.revokeObjectURL(item.fullUrl);
    item.thumb = await makeThumb(blob);
    item.fullUrl = URL.createObjectURL(blob);
    renderSetup();
  } catch (e) {
    console.error("AlphaDrop: crop failed:", e);
    showError("Failed to apply crop.");
  }
}

// ============================================
// Downloads (zip + per-item)
// ============================================

/** "photo.jpg" -> "photo-nobg.png" */
function outputName(name) {
  const base = name.replace(/\.[^.]+$/, "") || "image";
  return `${base}-nobg.png`;
}

/** "photo.png" used twice -> "photo (1).png" */
function uniqueName(name, used) {
  if (!used.has(name)) {
    used.add(name);
    return name;
  }
  const base = name.replace(/\.png$/, "");
  let i = 1;
  let candidate;
  do {
    candidate = `${base} (${i}).png`;
    i++;
  } while (used.has(candidate));
  used.add(candidate);
  return candidate;
}

/**
 * Bundle results into a single zip.
 * level 0 (store) — PNGs are already compressed, so deflation wastes time.
 */
async function buildZip(files) {
  const chunks = [];
  const zip = new Zip((err, data) => {
    if (err) throw err;
    chunks.push(data);
  });
  for (const file of files) {
    const entry = new ZipDeflate(file.name, { level: 0 });
    zip.add(entry);
    const bytes = new Uint8Array(await file.blob.arrayBuffer());
    entry.push(bytes, true);
  }
  zip.end();
  return new Blob(chunks, { type: "application/zip" });
}

async function downloadAll() {
  el.downloadAllBtn.disabled = true;
  el.downloadAllLabel.textContent = "Preparing zip…";
  try {
    const results = await getAllResults();
    const used = new Set();
    const files = results
      .filter((r) => r?.blob)
      .map((r) => ({ name: uniqueName(outputName(r.name), used), blob: r.blob }));
    if (files.length === 0) return;

    const blob = await buildZip(files);
    triggerDownload(blob, ZIP_FILENAME);
  } catch (e) {
    console.error("AlphaDrop: zip creation failed:", e);
    showError("Failed to create zip. Try downloading images individually.");
  } finally {
    el.downloadAllBtn.disabled = false;
    el.downloadAllLabel.textContent = "Download all (.zip)";
  }
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================
// New batch (reset)
// ============================================

async function newBatch() {
  if (batchState?.processing && offscreenActive) return; // guard: still running

  const hasResults = batchState?.items?.some((i) => i.status === "done");
  if (hasResults && !window.confirm("Discard this batch and its downloaded-ready results?")) {
    return;
  }

  await chrome.storage.local.remove(BATCH_STATE_KEY);
  await clearAllBatchData();
  batchState = null;
  offscreenActive = false;
  for (const item of staged) {
    if (item.fullUrl) URL.revokeObjectURL(item.fullUrl);
  }
  staged = [];
  showSetup();
}

// ============================================
// Errors
// ============================================

let errorTimer = null;
function showError(message) {
  el.errorBanner.textContent = message;
  el.errorBanner.classList.remove("hidden");
  clearTimeout(errorTimer);
  errorTimer = setTimeout(() => el.errorBanner.classList.add("hidden"), 5000);
}

// ============================================
// Initialization
// ============================================

function wireEvents() {
  // Drop zone + file input
  el.dropZone.addEventListener("click", () => el.fileInput.click());
  el.dropZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") el.fileInput.click();
  });
  el.selectBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    el.fileInput.click();
  });
  el.fileInput.addEventListener("change", (e) => {
    addFiles(e.target.files);
    e.target.value = ""; // allow re-selecting the same file
  });
  el.dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    el.dropZone.classList.add("drag-over");
  });
  el.dropZone.addEventListener("dragleave", () => {
    el.dropZone.classList.remove("drag-over");
  });
  el.dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    el.dropZone.classList.remove("drag-over");
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  });

  el.clearStaged.addEventListener("click", async () => {
    for (const item of staged) {
      await deleteItem(item.id);
      if (item.fullUrl) URL.revokeObjectURL(item.fullUrl);
    }
    staged = [];
    renderSetup();
  });

  // Replace-image input removed — images are managed via add/remove only.

  // Lightbox
  el.lightboxClose.addEventListener("click", closeLightbox);
  el.lightbox.addEventListener("click", (e) => {
    if (e.target === el.lightbox) closeLightbox();
  });

  // Crop modal
  el.cropCancel.addEventListener("click", closeCropModal);
  el.cropReset.addEventListener("click", resetCropSelection);
  el.cropApply.addEventListener("click", applyCrop);
  el.cropImageContainer.addEventListener("mousedown", handleCropMouseDown);
  document.addEventListener("mousemove", handleCropMouseMove);
  document.addEventListener("mouseup", handleCropMouseUp);

  // Escape closes the top-most modal
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (el.cropModal.classList.contains("active")) closeCropModal();
    else if (el.lightbox.classList.contains("active")) closeLightbox();
  });

  // Method pills
  el.methodPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      el.methodPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      method = pill.dataset.method;
    });
  });

  el.startBtn.addEventListener("click", startBatch);
  el.resumeBtn.addEventListener("click", resumeBatch);
  el.cancelBtn.addEventListener("click", cancelBatch);
  el.downloadAllBtn.addEventListener("click", downloadAll);
  el.newBatchBtn.addEventListener("click", newBatch);

  // Live updates: the manifest in storage.local is the source of truth
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace !== "local" || !changes.batchState) return;
    batchState = changes.batchState.newValue || null;
    if (!batchState) {
      // Manifest removed elsewhere (e.g. "New batch" in another tab)
      staged = [];
      showSetup();
      return;
    }
    renderRun();
  });
}

/** Decide which view to open, and whether a previous batch was interrupted. */
async function init() {
  el.maxCount.textContent = MAX_BATCH_SIZE;
  wireEvents();

  const stored = await chrome.storage.local.get(BATCH_STATE_KEY);
  batchState = stored[BATCH_STATE_KEY] || null;

  if (!batchState) {
    showSetup();
    return;
  }

  showRun();

  // Is there a live queue in the offscreen document?
  await ensureOffscreen();
  const status = await sendRuntime({ type: "BATCH_STATUS" });
  offscreenActive = Boolean(status?.active);
  if (status?.state) batchState = status.state; // prefer in-memory state
  renderRun();
}

init();
