const BACKEND_URL = "http://localhost:8000";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "ANALYZE_CLAIM") {
    fetch(`${BACKEND_URL}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        post_text: message.post_text,
        post_id: message.post_id,
        subreddit: message.subreddit,
      }),
    })
      .then((res) => res.json())
      .then((data) => sendResponse({ success: true, data }))
      .catch((err) => sendResponse({ success: false, error: err.message }));

    return true; // keep message channel open for async response
  }

  if (message.type === "INCREMENT_COUNTER") {
    chrome.storage.local.get({ claimsChecked: 0 }, (result) => {
      chrome.storage.local.set({ claimsChecked: result.claimsChecked + 1 });
    });
  }
});
