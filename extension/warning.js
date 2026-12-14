const params = new URLSearchParams(window.location.search);
const flaggedUrl = params.get("url") || "";
const prob = Number(params.get("prob") || 0);
const risk = params.get("risk") || "High";

document.getElementById("flaggedUrlBox").textContent = flaggedUrl || "Unknown URL";
document.getElementById("probText").textContent = `${Math.round(prob * 100)}%`;
document.getElementById("riskText").textContent = `${risk} Risk`;

chrome.storage.local.get(["theme"]).then(({ theme }) => {
  document.body.classList.toggle("light-theme", theme === "light");
});

document.getElementById("leaveSiteBtn").addEventListener("click", () => {
  if (window.history.length > 2) {
    window.history.go(-2);
  } else {
    window.location.href = "about:blank";
  }
});

document.getElementById("dismissWarningBtn").addEventListener("click", async () => {
  if (!flaggedUrl) return;
  await chrome.runtime.sendMessage({ type: "DISMISS_WARNING_URL", url: flaggedUrl });
  window.location.href = flaggedUrl;
});
