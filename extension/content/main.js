// Newtrition — Orchestrator
// Connects detector events to card injection and background worker

(function () {
  const DETECTION_EVENT = window.__newtrition_DETECTION_EVENT;
  const injectLoadingState = window.__newtrition_injectLoadingState;
  const replaceWithVerdict = window.__newtrition_replaceWithVerdict;
  const replaceWithError = window.__newtrition_replaceWithError;
  const removeLoadingCard = window.__newtrition_removeLoadingCard;
  const startObserving = window.__newtrition_startObserving;

  // Cache to avoid re-querying the same post
  const cache = new Map();

  // Concurrency limiter to avoid hammering the backend
  let activeRequests = 0;
  const MAX_CONCURRENT = 2;
  const pendingQueue = [];

  function processQueue() {
    while (activeRequests < MAX_CONCURRENT && pendingQueue.length > 0) {
      const task = pendingQueue.shift();
      activeRequests++;
      task().finally(() => {
        activeRequests--;
        processQueue();
      });
    }
  }

  function enqueue(fn) {
    pendingQueue.push(fn);
    processQueue();
  }

  function handleDetection(event) {
    const { element, text, postId, subreddit, type: contentType } = event.detail;

    // Check cache first
    if (cache.has(postId)) {
      const cached = cache.get(postId);
      if (cached.has_claim) {
        const card = document.createElement("div");
        element.after(card);
        replaceWithVerdict(card, element, cached, contentType);
      }
      return;
    }

    // Inject loading state immediately
    const loadingCard = injectLoadingState(element, contentType);

    // Queue the API call
    enqueue(() => {
      return new Promise((resolve) => {
        chrome.runtime.sendMessage(
          {
            type: "ANALYZE_CLAIM",
            post_text: text,
            post_id: postId,
            subreddit: subreddit,
          },
          (response) => {
            if (chrome.runtime.lastError) {
              replaceWithError(loadingCard, element, contentType);
              resolve();
              return;
            }

            if (!response || !response.success) {
              replaceWithError(loadingCard, element, contentType);
              resolve();
              return;
            }

            const data = response.data;
            cache.set(postId, data);

            if (!data.has_claim) {
              // Not a real claim, silently remove the loading card and border
              removeLoadingCard(loadingCard, element);
              resolve();
              return;
            }

            // Show the verdict
            replaceWithVerdict(loadingCard, element, data, contentType);
            chrome.runtime.sendMessage({ type: "INCREMENT_COUNTER" });
            resolve();
          }
        );
      });
    });
  }

  // Check if extension is enabled before starting
  chrome.storage.local.get({ enabled: true }, (result) => {
    if (!result.enabled) return;

    // Listen for detection events
    document.addEventListener(DETECTION_EVENT, handleDetection);

    // Start the MutationObserver
    startObserving();
  });

  // Listen for enable/disable changes in real time
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.enabled) {
      if (changes.enabled.newValue) {
        document.addEventListener(DETECTION_EVENT, handleDetection);
        startObserving();
      } else {
        document.removeEventListener(DETECTION_EVENT, handleDetection);
      }
    }
  });
})();
