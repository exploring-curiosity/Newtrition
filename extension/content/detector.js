// Newtrition — Universal Reddit detector
// Scans posts AND comments across all Reddit pages:
//   1. Home feed (reddit.com/) — nutrition posts mixed with everything
//   2. Single post pages (from Google search) — the main post
//   3. Comments within threads — where most misinformation lives
//   4. Subreddit feeds and search results

const NUTRITION_KEYWORDS = new Set([
  // Macronutrients
  "protein", "carbs", "carbohydrates", "fat", "fats", "cholesterol", "fiber",
  "fibre", "calories", "calorie", "macros", "saturated fat", "trans fat",
  "omega-3", "omega-6", "omega 3", "omega 6", "amino acid", "amino acids",

  // Diet names
  "keto", "ketogenic", "paleo", "vegan", "carnivore", "mediterranean",
  "omad", "intermittent fasting", "fasting", "whole30", "atkins", "low carb",
  "low-carb", "high fat", "plant-based", "plant based", "raw food", "juice cleanse",

  // Vitamins and supplements
  "vitamin", "vitamin d", "vitamin c", "vitamin b12", "b12", "magnesium",
  "zinc", "iron", "calcium", "creatine", "omega-3", "probiotics", "prebiotics",
  "collagen", "ashwagandha", "turmeric", "curcumin", "fish oil", "supplement",
  "supplements", "multivitamin", "biotin", "folate", "folic acid", "melatonin",
  "electrolytes", "potassium", "sodium",

  // Commonly debated foods
  "eggs", "red meat", "dairy", "milk", "seed oils", "seed oil", "soy",
  "coffee", "caffeine", "artificial sweetener", "sweeteners", "aspartame",
  "sucralose", "stevia", "msg", "monosodium glutamate", "gluten",
  "processed food", "processed foods", "ultra-processed", "organic",
  "gmo", "raw milk", "butter", "margarine", "canola oil", "coconut oil",
  "olive oil", "avocado", "nuts", "sugar", "fructose", "glucose", "honey",

  // Health outcomes
  "weight loss", "weight gain", "gut health", "inflammation", "anti-inflammatory",
  "blood sugar", "blood pressure", "insulin", "insulin resistance", "metabolism",
  "heart disease", "cardiovascular", "diabetes", "type 2 diabetes", "cancer",
  "alzheimer", "dementia", "longevity", "lifespan", "aging", "anti-aging",
  "immune system", "immunity", "cortisol", "testosterone", "estrogen", "hormone",
  "hormones", "thyroid", "cholesterol levels", "triglycerides", "obesity",
  "bmi", "body fat", "lean mass", "muscle", "bone density", "osteoporosis",
  "liver", "kidney", "digestion", "bloating", "ibs", "leaky gut",

  // Claim-indicating phrases
  "is bad for", "is good for", "causes", "prevents", "cures", "myth",
  "debunked", "superfood", "toxic", "toxin", "toxins", "detox", "detoxify",
  "cleanse", "heal", "healing", "miracle", "proven", "studies show",
  "research shows", "scientists found", "linked to", "associated with",
  "increases risk", "decreases risk", "raises", "lowers", "boosts",
  "destroys", "damages", "protects", "fights",
]);

const MIN_KEYWORD_MATCHES = 2;
const MIN_COMMENT_KEYWORD_MATCHES = 2;
const MIN_COMMENT_LENGTH = 40;
const processed = new Set();
const DETECTION_EVENT = "newtrition-detected";

// ---- Extraction helpers ----

function extractPostData(postEl) {
  let title = "";
  let body = "";
  let postId = "";
  let subreddit = "";

  // New Reddit: shreddit-post element
  if (postEl.tagName === "SHREDDIT-POST") {
    title = postEl.getAttribute("post-title") || "";
    postId = postEl.getAttribute("id") || postEl.getAttribute("content-href") || "";
    subreddit = postEl.getAttribute("subreddit-prefixed-name") || "";
    const textBody = postEl.querySelector('[slot="text-body"]');
    if (textBody) body = textBody.innerText || "";
    const expando = postEl.querySelector(".md, .text-neutral-content");
    if (expando && !body) body = expando.innerText || "";
  }

  // Old Reddit: .thing.link
  if (postEl.classList && postEl.classList.contains("thing")) {
    const titleEl = postEl.querySelector(".title > a.title");
    if (titleEl) title = titleEl.textContent || "";
    const bodyEl = postEl.querySelector(".expando .md");
    if (bodyEl) body = bodyEl.innerText || "";
    postId = postEl.getAttribute("data-fullname") || "";
    const subredditEl = postEl.querySelector(".subreddit");
    if (subredditEl) subreddit = subredditEl.textContent || "";
  }

  return {
    title: title.trim(),
    body: body.trim(),
    fullText: `${title} ${body}`.trim(),
    postId: postId || `post_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    subreddit: subreddit.replace(/^r\//, "").trim(),
    type: "post",
  };
}

function extractCommentData(commentEl) {
  let text = "";
  let commentId = "";

  // New Reddit: shreddit-comment
  if (commentEl.tagName === "SHREDDIT-COMMENT") {
    commentId = commentEl.getAttribute("thingid") || commentEl.getAttribute("id") || "";
    // Comment text is inside the shadow DOM or slotted content
    const contentSlot = commentEl.querySelector('[slot="comment"]');
    if (contentSlot) {
      text = contentSlot.innerText || "";
    }
    // Fallback: look for .md or paragraph content
    if (!text) {
      const md = commentEl.querySelector(".md, .RichTextJSON-root, p");
      if (md) text = md.innerText || "";
    }
  }

  // Old Reddit: .thing.comment
  if (commentEl.classList && commentEl.classList.contains("comment")) {
    commentId = commentEl.getAttribute("data-fullname") || "";
    const md = commentEl.querySelector(":scope > .entry .md");
    if (md) text = md.innerText || "";
  }

  return {
    fullText: text.trim(),
    postId: commentId || `comment_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    subreddit: extractSubredditFromUrl(),
    type: "comment",
  };
}

function extractSubredditFromUrl() {
  const m = window.location.pathname.match(/\/r\/([^/]+)/);
  return m ? m[1] : "";
}

// ---- Keyword matching ----

function countKeywordMatches(text) {
  const lower = text.toLowerCase();
  let matches = 0;
  for (const keyword of NUTRITION_KEYWORDS) {
    if (lower.includes(keyword)) {
      matches++;
      if (matches >= MIN_KEYWORD_MATCHES) return matches;
    }
  }
  return matches;
}

function isNutritionRelated(text, threshold) {
  return countKeywordMatches(text) >= threshold;
}

// ---- Check & dispatch ----

function dispatchDetection(el, data) {
  el.dispatchEvent(
    new CustomEvent(DETECTION_EVENT, {
      bubbles: true,
      detail: {
        element: el,
        text: data.fullText,
        postId: data.postId,
        subreddit: data.subreddit,
        type: data.type,
      },
    })
  );
}

function checkPost(postEl) {
  const data = extractPostData(postEl);
  if (!data.fullText || data.fullText.length < 20) return;
  if (processed.has(data.postId)) return;
  processed.add(data.postId);
  if (!isNutritionRelated(data.fullText, MIN_KEYWORD_MATCHES)) return;
  dispatchDetection(postEl, data);
}

function checkComment(commentEl) {
  const data = extractCommentData(commentEl);
  if (!data.fullText || data.fullText.length < MIN_COMMENT_LENGTH) return;
  if (processed.has(data.postId)) return;
  processed.add(data.postId);
  if (!isNutritionRelated(data.fullText, MIN_COMMENT_KEYWORD_MATCHES)) return;
  dispatchDetection(commentEl, data);
}

// ---- Scanning ----

function scanPosts(root) {
  // New Reddit
  const shredditPosts = root.querySelectorAll
    ? root.querySelectorAll("shreddit-post")
    : [];
  shredditPosts.forEach(checkPost);

  // Old Reddit
  const oldPosts = root.querySelectorAll
    ? root.querySelectorAll(".thing.link")
    : [];
  oldPosts.forEach(checkPost);

  // Root itself
  if (root.tagName === "SHREDDIT-POST") checkPost(root);
  if (root.classList && root.classList.contains("thing") && root.classList.contains("link")) {
    checkPost(root);
  }
}

function scanComments(root) {
  // New Reddit comments
  const shredditComments = root.querySelectorAll
    ? root.querySelectorAll("shreddit-comment")
    : [];
  shredditComments.forEach(checkComment);

  // Old Reddit comments
  const oldComments = root.querySelectorAll
    ? root.querySelectorAll(".thing.comment")
    : [];
  oldComments.forEach(checkComment);

  // Root itself
  if (root.tagName === "SHREDDIT-COMMENT") checkComment(root);
  if (root.classList && root.classList.contains("thing") && root.classList.contains("comment")) {
    checkComment(root);
  }
}

function scanAll(root) {
  scanPosts(root);
  scanComments(root);
}

function isDetailPage() {
  return /\/comments\//.test(window.location.pathname);
}

function startObserving() {
  // Initial scan
  scanAll(document.body);

  // Retry scans for late-rendering content (fixes no-refresh issue)
  setTimeout(() => scanAll(document.body), 500);
  setTimeout(() => scanAll(document.body), 1500);
  setTimeout(() => scanAll(document.body), 3000);

  // MutationObserver for infinite scroll, new comments loading, etc.
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        scanAll(node);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // SPA navigation handler (Reddit changes URL without full reload)
  let lastUrl = location.href;
  const navCheck = () => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      setTimeout(() => scanAll(document.body), 600);
      setTimeout(() => scanAll(document.body), 1500);
    }
  };
  // Check URL changes via multiple methods for reliability
  const titleEl = document.querySelector("title") || document.head;
  if (titleEl) {
    const urlObserver = new MutationObserver(navCheck);
    urlObserver.observe(titleEl, { childList: true, subtree: true, characterData: true });
  }
  // Fallback: periodic URL check for SPA navigation
  setInterval(navCheck, 1000);
}

// Export for main.js
window.__newtrition_startObserving = startObserving;
window.__newtrition_DETECTION_EVENT = DETECTION_EVENT;
