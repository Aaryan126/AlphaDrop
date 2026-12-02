/**
 * IndexedDB helpers for batch processing.
 *
 * Raw input images and finished PNG results are stored in IndexedDB (not
 * chrome.storage.local) because storage.local has a ~10MB quota, which a
 * batch of transparent PNGs would exceed. IndexedDB is accessible from both
 * the batch page and the offscreen document (same origin).
 */

const DB_NAME = "alphadrop-batch";
const DB_VERSION = 1;

/** Object store holding raw inputs: { id, blob, name } */
export const INPUT_STORE = "inputs";
/** Object store holding finished results: { id, name, blob, createdAt } */
export const RESULT_STORE = "results";

/**
 * Open (and upgrade) the batch database.
 * @returns {Promise<IDBDatabase>}
 */
export function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(INPUT_STORE)) {
        db.createObjectStore(INPUT_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(RESULT_STORE)) {
        db.createObjectStore(RESULT_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Run an operation against a single object store.
 * @param {string} storeName
 * @param {IDBTransactionMode} mode
 * @param {(store: IDBObjectStore) => IDBRequest} operation
 * @returns {Promise<any>} resolves with the request result
 */
async function withStore(storeName, mode, operation) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const request = operation(tx.objectStore(storeName));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

/**
 * Store a raw input image.
 * @param {{ id: string, name: string, blob: Blob }} record
 */
export function putInput(record) {
  return withStore(INPUT_STORE, "readwrite", (store) => store.put(record));
}

/**
 * Fetch a raw input image by id.
 * @param {string} id
 * @returns {Promise<{ id: string, name: string, blob: Blob } | undefined>}
 */
export function getInput(id) {
  return withStore(INPUT_STORE, "readonly", (store) => store.get(id));
}

/**
 * Store a finished result PNG.
 * @param {{ id: string, name: string, blob: Blob, createdAt: number }} record
 */
export function putResult(record) {
  return withStore(RESULT_STORE, "readwrite", (store) => store.put(record));
}

/**
 * Fetch every finished result (used for "Download all").
 * @returns {Promise<Array<{ id: string, name: string, blob: Blob }>>}
 */
export function getAllResults() {
  return withStore(RESULT_STORE, "readonly", (store) => store.getAll());
}

/**
 * Fetch a single result by id (used for per-item download).
 * @param {string} id
 */
export function getResult(id) {
  return withStore(RESULT_STORE, "readonly", (store) => store.get(id));
}

/**
 * Remove a single input and its result (used when user removes an item pre-run).
 * @param {string} id
 */
export function deleteItem(id) {
  return (async () => {
    await withStore(INPUT_STORE, "readwrite", (store) => store.delete(id));
    await withStore(RESULT_STORE, "readwrite", (store) => store.delete(id));
  })();
}

/**
 * Remove a finished result (called when an input is cropped/replaced,
 * invalidating any result from a previous run).
 * @param {string} id
 */
export function deleteResult(id) {
  return withStore(RESULT_STORE, "readwrite", (store) => store.delete(id));
}

/**
 * Drop all batch data (inputs and results). Used by "New batch".
 */
export function clearAllBatchData() {
  return (async () => {
    await withStore(INPUT_STORE, "readwrite", (store) => store.clear());
    await withStore(RESULT_STORE, "readwrite", (store) => store.clear());
  })();
}
