/**
 * AlphaDrop - Background Service Worker (Client-Side Version)
 */

async function ensureOffscreen() {
  // Check if offscreen document already exists (handles service worker restart)
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [chrome.runtime.getURL("offscreen.html")]
  });

  if (existingContexts.length > 0) {
    return; // Already exists
  }

  // Create new offscreen document
  await chrome.offscreen.createDocument({
    url: "offscreen.html",
    reasons: ["DOM_PARSER"],
    justification: "Process images with ML model"
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "alphadrop-remove-bg",
    title: "Remove Background",
    contexts: ["image"],
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === "alphadrop-remove-bg" && info.srcUrl) {
    chrome.storage.local.set({
      pendingImage: { url: info.srcUrl, timestamp: Date.now() }
    }, () => chrome.action.openPopup());
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "FETCH_IMAGE") {
    fetch(msg.imageUrl)
      .then(r => r.blob())
      .then(blob => {
        const reader = new FileReader();
        reader.onloadend = () => sendResponse({ success: true, data: reader.result });
        reader.readAsDataURL(blob);
      })
      .catch(e => sendResponse({ success: false, error: e.message }));
    return true;
  }

  if (msg.type === "PROCESS_IMAGE") {
    (async () => {
      await ensureOffscreen();
      const result = await chrome.runtime.sendMessage({
        type: "REMOVE_BG",
        imageData: msg.imageData,
        method: msg.method || "matting"
      });
      sendResponse(result);
    })();
    return true;
  }

  if (msg.type === "ENSURE_OFFSCREEN") {
    // Used by the batch page before talking to the queue.
    ensureOffscreen()
      .then(() => sendResponse({ success: true }))
      .catch(e => sendResponse({ success: false, error: e.message }));
    return true;
  }

  // Storage relay for the offscreen document — chrome.storage is not
  // available there (only chrome.runtime is), so offscreen code asks us.
  if (msg.type === "STORAGE_GET") {
    chrome.storage.local.get(msg.key, (res) => sendResponse({ value: res?.[msg.key] }));
    return true;
  }

  if (msg.type === "STORAGE_SET") {
    chrome.storage.local.set({ [msg.key]: msg.value }, () => sendResponse({ success: true }));
    return true;
  }
});
