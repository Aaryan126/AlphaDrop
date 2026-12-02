/**
 * Storage relay for the offscreen document.
 *
 * chrome.runtime is the ONLY extensions API available inside offscreen
 * documents, so chrome.storage is undefined there. These helpers relay
 * reads/writes through the service worker, which always has storage access.
 * Regular extension pages (popup, batch page) can use chrome.storage
 * directly — only offscreen code needs this.
 */

/**
 * Read a single key from chrome.storage.local (via the service worker).
 * @param {string} key
 * @returns {Promise<any>} the stored value, or undefined on failure
 */
export function getStorageValue(key) {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage({ type: "STORAGE_GET", key }, (res) => {
        void chrome.runtime.lastError; // suppress unchecked-error warning
        resolve(res?.value);
      });
    } catch {
      resolve(undefined);
    }
  });
}

/**
 * Write a single key to chrome.storage.local (via the service worker).
 * @param {string} key
 * @param {any} value JSON-serializable value
 * @returns {Promise<void>}
 */
export function setStorageValue(key, value) {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage({ type: "STORAGE_SET", key, value }, () => {
        void chrome.runtime.lastError;
        resolve();
      });
    } catch {
      resolve();
    }
  });
}
