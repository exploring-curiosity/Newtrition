// Newtrition — Card injection into Reddit DOM
// Compact, catchy cards with logo. Works for both posts and comments.

const LOGO_URL = chrome.runtime.getURL("logo.png");

const VERDICT_CONFIG = {
  supported:     { label: "Backed by Research",  color: "#16a34a", meter: 85 },
  not_supported: { label: "Contradicted",         color: "#dc2626", meter: 15 },
  outdated:      { label: "Outdated Claim",        color: "#d97706", meter: 30 },
  mixed:         { label: "It's Complicated",      color: "#ea580c", meter: 50 },
  insufficient:  { label: "Not Enough Data",       color: "#6b7280", meter: 0  },
};

const EVIDENCE_CONFIG = {
  "meta-analysis": { label: "Strong",   color: "#16a34a" },
  rct:             { label: "Good",      color: "#2563eb" },
  observational:   { label: "Moderate",  color: "#d97706" },
  animal:          { label: "Weak",      color: "#dc2626" },
  none:            { label: "None",      color: "#6b7280" },
};

function brandHtml() {
  return `<div class="newtrition-brand">
    <img class="newtrition-logo-img" src="${LOGO_URL}" alt="">
    <span class="newtrition-brand-name">Newtrition</span>
  </div>`;
}

function createLoadingCard(type) {
  const card = document.createElement("div");
  card.className = "newtrition-card newtrition-loading" + (type === "comment" ? " newtrition-card-comment" : "");
  card.innerHTML = `
    <div class="newtrition-header">
      ${brandHtml()}
      <span class="newtrition-status-pill">Checking research\u2026</span>
    </div>
    <div class="newtrition-shimmer-bar" style="width:85%"></div>
    <div class="newtrition-shimmer-bar" style="width:60%"></div>
  `;
  return card;
}

function createVerdictCard(data, type) {
  const vc = VERDICT_CONFIG[data.verdict] || VERDICT_CONFIG.insufficient;
  const ec = EVIDENCE_CONFIG[data.evidence_quality] || EVIDENCE_CONFIG.none;

  const card = document.createElement("div");
  card.className = "newtrition-card newtrition-verdict newtrition-fade-in" + (type === "comment" ? " newtrition-card-comment" : "");
  card.style.borderLeftColor = vc.color;

  // Confidence meter
  const meterPercent = vc.meter;
  const meterHtml = meterPercent > 0 ? `
    <div class="newtrition-meter">
      <div class="newtrition-meter-track">
        <div class="newtrition-meter-fill" style="width:${meterPercent}%;background:${vc.color}"></div>
      </div>
      <span class="newtrition-meter-label">${ec.label} evidence</span>
    </div>
  ` : "";

  // Quick facts (For / Against) in a compact grid
  let factsHtml = "";
  if (
    data.conflicting_evidence &&
    (data.conflicting_evidence.supports || data.conflicting_evidence.contradicts)
  ) {
    const forSide = data.conflicting_evidence.supports
      ? `<div class="newtrition-fact newtrition-fact-for">
           <span class="newtrition-fact-label">For</span>
           <span class="newtrition-fact-text">${escapeHtml(data.conflicting_evidence.supports)}</span>
         </div>`
      : "";
    const againstSide = data.conflicting_evidence.contradicts
      ? `<div class="newtrition-fact newtrition-fact-against">
           <span class="newtrition-fact-label">Against</span>
           <span class="newtrition-fact-text">${escapeHtml(data.conflicting_evidence.contradicts)}</span>
         </div>`
      : "";
    factsHtml = `<div class="newtrition-facts">${forSide}${againstSide}</div>`;
  }

  // Takeaway
  let takeawayHtml = data.actionable_takeaway
    ? `<div class="newtrition-takeaway">${escapeHtml(data.actionable_takeaway)}</div>`
    : "";

  // Sources — subtle collapsed link
  let sourcesHtml = "";
  if (data.papers && data.papers.length > 0) {
    const paperItems = data.papers
      .slice(0, 4)
      .map(
        (p) =>
          `<a class="newtrition-source-link" href="${escapeAttr(p.url)}" target="_blank" rel="noopener">
            <span class="newtrition-source-title">${escapeHtml(p.title)}</span>
            <span class="newtrition-source-meta">${escapeHtml(p.journal)}, ${escapeHtml(p.year)}</span>
          </a>`
      )
      .join("");

    sourcesHtml = `
      <div class="newtrition-sources-toggle" data-newtrition-toggle>
        <span>${data.papers.length} source${data.papers.length > 1 ? "s" : ""}</span>
        <span class="newtrition-chevron"></span>
      </div>
      <div class="newtrition-sources-list">${paperItems}</div>
    `;
  }

  card.innerHTML = `
    <div class="newtrition-header">
      ${brandHtml()}
      <div class="newtrition-badges">
        <span class="newtrition-verdict-pill" style="background:${vc.color}">${vc.label}</span>
        <span class="newtrition-evidence-pill" style="color:${ec.color};border-color:${ec.color}">${ec.label}</span>
      </div>
    </div>
    <div class="newtrition-summary">${escapeHtml(data.summary)}</div>
    ${meterHtml}
    ${factsHtml}
    ${takeawayHtml}
    ${sourcesHtml}
  `;

  // Attach sources toggle (CSP blocks inline handlers)
  const toggleEl = card.querySelector("[data-newtrition-toggle]");
  if (toggleEl) {
    toggleEl.addEventListener("click", () => {
      card.classList.toggle("newtrition-sources-open");
    });
  }

  return card;
}

function createErrorCard(type) {
  const card = document.createElement("div");
  card.className = "newtrition-card newtrition-error newtrition-fade-in" + (type === "comment" ? " newtrition-card-comment" : "");
  card.innerHTML = `
    <div class="newtrition-header">
      ${brandHtml()}
      <span class="newtrition-status-pill newtrition-error-pill">Unavailable</span>
    </div>
  `;
  return card;
}

function injectLoadingState(el, type) {
  el.classList.add("newtrition-analyzing");
  const card = createLoadingCard(type);
  el.after(card);
  return card;
}

function replaceWithVerdict(loadingCard, el, data, type) {
  el.classList.remove("newtrition-analyzing");
  el.classList.add("newtrition-checked");
  const verdictCard = createVerdictCard(data, type);
  loadingCard.replaceWith(verdictCard);
}

function replaceWithError(loadingCard, el, type) {
  el.classList.remove("newtrition-analyzing");
  const errorCard = createErrorCard(type);
  loadingCard.replaceWith(errorCard);
}

function removeLoadingCard(loadingCard, el) {
  el.classList.remove("newtrition-analyzing");
  loadingCard.remove();
}

// Helpers
function escapeHtml(str) {
  if (!str) return "";
  const el = document.createElement("span");
  el.textContent = str;
  return el.innerHTML;
}

function escapeAttr(str) {
  if (!str) return "";
  return str.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Export for main.js
window.__newtrition_injectLoadingState = injectLoadingState;
window.__newtrition_replaceWithVerdict = replaceWithVerdict;
window.__newtrition_replaceWithError = replaceWithError;
window.__newtrition_removeLoadingCard = removeLoadingCard;
