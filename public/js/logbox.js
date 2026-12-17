// Shared collapsible debug-log panel
const Logbox = (() => {
  const MAX_ENTRIES = 50;
  const entries = [];

  function escapeHtml(s) {
    if (typeof s !== "string") s = String(s);
    return s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  }

  function render() {
    const body = document.getElementById("debug-logs-body");
    const count = document.getElementById("debug-logs-count");
    if (!body || !count) return;
    count.textContent = entries.length;
    body.innerHTML = entries
      .slice()
      .reverse()
      .map(
        (e) => `
      <details class="log-entry">
        <summary><span class="log-time mono">${e.time}</span><span class="log-label">${escapeHtml(e.label)}</span></summary>
        <pre class="log-json mono">${escapeHtml(JSON.stringify(e.data, null, 2))}</pre>
      </details>`
      )
      .join("");
  }

  function log(label, data) {
    entries.push({ time: new Date().toLocaleTimeString("th-TH"), label, data });
    if (entries.length > MAX_ENTRIES) entries.shift();
    render();
  }

  function clear() {
    entries.length = 0;
    render();
  }

  return { log, clear };
})();

// Toast notification utility
function showToast(message, type = "success") {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === "success" ? "✓" : "⚠"}</span> <span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.25s";
    setTimeout(() => toast.remove(), 250);
  }, 2800);
}
