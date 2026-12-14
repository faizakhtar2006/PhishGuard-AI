let allHistory = [];

function applyTheme(theme) {
  document.body.classList.toggle("light-theme", theme === "light");
}

function getBadgeClass(risk) {
  if (risk === "High") return "badge badge-high";
  if (risk === "Medium") return "badge badge-medium";
  if (risk === "Low") return "badge badge-low";
  return "badge badge-grey";
}

function renderTable() {
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const filter = document.getElementById("filterSelect").value;
  const tbody = document.getElementById("historyTableBody");
  const emptyEl = document.getElementById("emptyState");

  tbody.textContent = "";

  const filtered = allHistory.filter((item) => {
    const matchesFilter = filter === "all" || item.classification === filter;
    const matchesQuery = !query || String(item.url || "").toLowerCase().includes(query);
    return matchesFilter && matchesQuery;
  });

  emptyEl.classList.toggle("hidden", filtered.length > 0);

  for (const item of filtered) {
    const tr = document.createElement("tr");

    const urlTd = document.createElement("td");
    urlTd.style.maxWidth = "340px";
    urlTd.style.wordBreak = "break-all";
    urlTd.textContent = item.url;

    const resultTd = document.createElement("td");
    resultTd.textContent = item.classification;

    const probTd = document.createElement("td");
    probTd.textContent = `${Math.round(Number(item.phishing_probability || 0) * 100)}%`;

    const riskTd = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = getBadgeClass(item.risk_level);
    badge.textContent = item.risk_level || "Unknown";
    riskTd.appendChild(badge);

    const timeTd = document.createElement("td");
    timeTd.textContent = item.timestamp ? new Date(item.timestamp).toLocaleString() : "-";

    tr.append(urlTd, resultTd, probTd, riskTd, timeTd);
    tbody.appendChild(tr);
  }
}

async function loadHistory() {
  const data = await chrome.storage.local.get(["scanHistory", "theme"]);
  applyTheme(data.theme || "dark");
  allHistory = Array.isArray(data.scanHistory) ? data.scanHistory : [];
  renderTable();
}

document.getElementById("searchInput").addEventListener("input", renderTable);
document.getElementById("filterSelect").addEventListener("change", renderTable);

document.getElementById("clearHistoryBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ scanHistory: [] });
  allHistory = [];
  renderTable();
});

document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const headers = ["URL", "Classification", "Phishing Probability", "Risk Level", "Model", "Timestamp"];
  const rows = allHistory.map((item) => [
    `"${String(item.url || "").replace(/"/g, '""')}"`,
    item.classification,
    item.phishing_probability,
    item.risk_level,
    item.model_name || "",
    item.timestamp || ""
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "phishguard-extension-history.csv";
  a.click();
  URL.revokeObjectURL(url);
});

loadHistory();
