const toggle = document.getElementById("toggle");
const counter = document.getElementById("counter");

// Load state
chrome.storage.local.get({ enabled: true, claimsChecked: 0 }, (result) => {
  toggle.checked = result.enabled;
  counter.textContent = result.claimsChecked;
});

// Toggle handler
toggle.addEventListener("change", () => {
  chrome.storage.local.set({ enabled: toggle.checked });
});

// Live counter updates
chrome.storage.onChanged.addListener((changes) => {
  if (changes.claimsChecked) {
    counter.textContent = changes.claimsChecked.newValue;
  }
});
