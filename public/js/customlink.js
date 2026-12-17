let storesList = [];
let currentResults = [];

const storeSelect = document.getElementById("store-select");
const storeMeta = document.getElementById("store-meta");
const storeStatusChip = document.getElementById("store-status-chip");
const storeAffiliateId = document.getElementById("store-affiliate-id");
const noStoreAlert = document.getElementById("no-store-alert");

const sub1Input = document.getElementById("sub1");
const sub2Input = document.getElementById("sub2");
const sub3Input = document.getElementById("sub3");
const sub4Input = document.getElementById("sub4");
const sub5Input = document.getElementById("sub5");

const linksInput = document.getElementById("links-input");
const linkCountBadge = document.getElementById("link-count-badge");
const btnSampleLink = document.getElementById("btn-sample-link");
const btnClearLinks = document.getElementById("btn-clear-links");
const btnResetAll = document.getElementById("btn-reset-all");

const btnGenerate = document.getElementById("btn-generate");
const btnSpinner = document.getElementById("btn-spinner");
const btnText = document.getElementById("btn-text");
const generateMsg = document.getElementById("generate-msg");

const resultsSection = document.getElementById("results-section");
const statOk = document.getElementById("stat-ok");
const statErr = document.getElementById("stat-err");
const viewList = document.getElementById("view-list");
const viewBulk = document.getElementById("view-bulk");
const bulkTextarea = document.getElementById("bulk-textarea");

const tabListBtn = document.getElementById("tab-list-btn");
const tabBulkBtn = document.getElementById("tab-bulk-btn");
const btnCopyShortAll = document.getElementById("btn-copy-short-all");
const btnCopyLongAll = document.getElementById("btn-copy-long-all");
const btnBulkCopyDirect = document.getElementById("btn-bulk-copy-direct");
const btnDownloadTxt = document.getElementById("btn-download-txt");

// ----------------------------------------------------
// Init & Store Management
// ----------------------------------------------------

async function loadStores() {
  try {
    const res = await fetch("/api/stores");
    storesList = await res.json();
    Logbox.log("GET /api/stores", storesList);

    if (storesList.length === 0) {
      storeSelect.innerHTML = '<option value="">-- ยังไม่มีร้านค้าในระบบ --</option>';
      noStoreAlert.style.display = "block";
      storeMeta.style.display = "none";
      btnGenerate.disabled = true;
      return;
    }

    noStoreAlert.style.display = "none";
    storeMeta.style.display = "flex";
    btnGenerate.disabled = false;

    // Check stored preference or default store
    const savedStoreId = localStorage.getItem("selected_store_id");
    let activeId = savedStoreId;
    if (!storesList.some((s) => s.id === activeId)) {
      const def = storesList.find((s) => s.is_default);
      activeId = def ? def.id : storesList[0].id;
    }

    storeSelect.innerHTML = storesList
      .map(
        (s) => `
        <option value="${s.id}" ${s.id === activeId ? "selected" : ""}>
          ${s.label} (${s.name ? "@" + s.name : "ID: " + s.affiliate_id}) ${s.is_default ? "★ ค่าเริ่มต้น" : ""}
        </option>`
      )
      .join("");

    updateStoreMeta(activeId);
  } catch (err) {
    Logbox.log("Load stores error", err);
    showToast("เกิดข้อผิดพลาดในการโหลดรายชื่อร้านค้า", "error");
  }
}

function updateStoreMeta(storeId) {
  const store = storesList.find((s) => s.id === storeId);
  if (!store) {
    storeStatusChip.innerHTML = "";
    storeAffiliateId.textContent = "";
    return;
  }

  localStorage.setItem("selected_store_id", store.id);

  if (store.status === "ok") {
    storeStatusChip.innerHTML = '<span class="chip c-ok"><span class="dot"></span>Cookie พร้อมใช้งาน</span>';
  } else {
    storeStatusChip.innerHTML = '<span class="chip c-error"><span class="dot"></span>Cookie อาจหมดอายุ</span>';
  }

  storeAffiliateId.textContent = `Affiliate ID: ${store.affiliate_id || "-"}`;
}

storeSelect.addEventListener("change", (e) => {
  updateStoreMeta(e.target.value);
});

// ----------------------------------------------------
// Link Input Counting & Utilities
// ----------------------------------------------------

function parseLinks(rawText) {
  return rawText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

function updateLinkCount() {
  const count = parseLinks(linksInput.value).length;
  linkCountBadge.textContent = `${count} ลิงก์`;
}

linksInput.addEventListener("input", updateLinkCount);

btnSampleLink.addEventListener("click", () => {
  linksInput.value = [
    "https://shopee.co.th/product/160286087/28754707211",
    "https://shopee.co.th/universal-link/product/160286087/28754707211",
    "https://shopee.co.th/product/382025345/9823485721",
  ].join("\n");
  updateLinkCount();
  sub1Input.value = "facebook";
  sub2Input.value = "page01";
  sub3Input.value = "promo11";
  showToast("ใส่ตัวอย่างลิงก์เรียบร้อยแล้ว");
});

btnClearLinks.addEventListener("click", () => {
  linksInput.value = "";
  updateLinkCount();
});

btnResetAll.addEventListener("click", () => {
  sub1Input.value = "";
  sub2Input.value = "";
  sub3Input.value = "";
  sub4Input.value = "";
  sub5Input.value = "";
  linksInput.value = "";
  updateLinkCount();
  resultsSection.style.display = "none";
  currentResults = [];
  generateMsg.textContent = "";
});

// ----------------------------------------------------
// Tab Switcher (List vs Bulk)
// ----------------------------------------------------

tabListBtn.addEventListener("click", () => {
  tabListBtn.classList.add("active");
  tabBulkBtn.classList.remove("active");
  viewList.style.display = "flex";
  viewBulk.style.display = "none";
});

tabBulkBtn.addEventListener("click", () => {
  tabBulkBtn.classList.add("active");
  tabListBtn.classList.remove("active");
  viewList.style.display = "none";
  viewBulk.style.display = "flex";
});

// ----------------------------------------------------
// Generate Custom Links
// ----------------------------------------------------

btnGenerate.addEventListener("click", async () => {
  const storeId = storeSelect.value;
  if (!storeId) {
    showToast("กรุณาเลือกร้านค้าก่อน", "error");
    return;
  }

  const links = parseLinks(linksInput.value);
  if (links.length === 0) {
    showToast("กรุณาวางลิงก์สินค้า Shopee อย่างน้อย 1 ลิงก์", "error");
    linksInput.focus();
    return;
  }

  const sub_ids = {
    subId1: sub1Input.value.trim(),
    subId2: sub2Input.value.trim(),
    subId3: sub3Input.value.trim(),
    subId4: sub4Input.value.trim(),
    subId5: sub5Input.value.trim(),
  };

  btnGenerate.disabled = true;
  btnSpinner.style.display = "inline-block";
  btnText.textContent = `กำลังแปลง ${links.length} ลิงก์...`;
  generateMsg.textContent = "";

  try {
    Logbox.log("POST /api/custom-link/generate (request)", { store_id: storeId, links_count: links.length, sub_ids });

    const res = await fetch("/api/custom-link/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        store_id: storeId,
        links,
        sub_ids,
      }),
    });

    const data = await res.json();
    Logbox.log("POST /api/custom-link/generate (response)", data);

    if (!res.ok) {
      throw new Error(data.error || "เกิดข้อผิดพลาดในการแปลงลิงก์");
    }

    currentResults = data.results || [];
    renderResults(currentResults, data.count);
    if (data.count.failed > 0) {
      showToast(`สำเร็จ ${data.count.success} ลิงก์ · ไม่สำเร็จ ${data.count.failed} ลิงก์`, "error");
    } else {
      showToast(`แปลงลิงก์สำเร็จ ${data.count.success} ลิงก์!`);
    }
  } catch (err) {
    Logbox.log("Generate links failed", err);
    generateMsg.textContent = err.message;
    generateMsg.className = "msg err";
    showToast(err.message, "error");
  } finally {
    btnGenerate.disabled = false;
    btnSpinner.style.display = "none";
    btnText.textContent = "🚀 แปลงเป็น Custom Link";
  }
});

// ----------------------------------------------------
// Render Results
// ----------------------------------------------------

function renderResults(results, count) {
  resultsSection.style.display = "flex";

  statOk.textContent = `สำเร็จ ${count.success} ลิงก์`;
  if (count.failed > 0) {
    statErr.style.display = "inline-block";
    statErr.textContent = `ไม่สำเร็จ ${count.failed} ลิงก์`;
  } else {
    statErr.style.display = "none";
  }

  // Populate List View
  viewList.innerHTML = results
    .map((r, idx) => {
      const isErr = !r.success;
      const subEntries = Object.entries(r.subIds || {}).filter(([_, v]) => Boolean(v));
      const subsHtml =
        subEntries.length > 0
          ? subEntries.map(([k, v]) => `<span class="sub-tag">${k}: ${escapeHtml(v)}</span>`).join("")
          : '<span class="sub-tag" style="opacity:0.6;">ไม่มี Sub ID</span>';

      return `
      <div class="result-item ${isErr ? "error" : ""}">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div class="result-orig">
            <span style="font-weight:600;">#${idx + 1} ต้นฉบับ:</span>
            <span>${escapeHtml(r.originalLink)}</span>
          </div>
          <div>
            ${
              r.success
                ? '<span class="chip c-ok"><span class="dot"></span>สำเร็จ</span>'
                : `<span class="chip c-error"><span class="dot"></span>${escapeHtml(r.statusText)}</span>`
            }
          </div>
        </div>

        ${
          r.success
            ? `
        <div class="result-links-row">
          <div class="promo-link">
            <div class="promo-link-title">ลิงก์โปรโมต</div>
            <div class="promo-link-hint">กรุณาคัดลอกลิงก์สั้น</div>
            <div class="promo-link-field">
              <span class="promo-link-value">${escapeHtml(r.shortLink)}</span>
              <button type="button" class="promo-copy-btn" data-copy="${escapeHtml(r.shortLink)}" title="คัดลอกลิงก์สั้น">คัดลอกลิงก์</button>
            </div>
            ${r.longLink && r.longLink !== r.shortLink ? `
            <details class="promo-long-link">
              <summary>ดู Long Link</summary>
              <div class="promo-long-link-row">
                <span class="link-val">${escapeHtml(r.longLink)}</span>
                <button type="button" class="copy-btn" data-copy="${escapeHtml(r.longLink)}" title="คัดลอก Long Link">📋 คัดลอก</button>
              </div>
            </details>` : ""}
          </div>
        </div>
        `
            : `
        <div style="font-size:13px; color:var(--status-invalid);">
          ${escapeHtml(r.statusText || "ไม่สามารถแปลงลิงก์นี้ได้")}
        </div>
        `
        }

        <div class="result-subs">
          <span style="color:var(--text-muted);">แท็ก Sub ID:</span>
          ${subsHtml}
        </div>
      </div>
    `;
    })
    .join("");

  // Populate Bulk Textarea (Short links of successful ones)
  const shortLinksList = results.filter((r) => r.success && r.shortLink).map((r) => r.shortLink);
  bulkTextarea.value = shortLinksList.join("\n");

  // Scroll smoothly to results
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ----------------------------------------------------
// Copy Utilities
// ----------------------------------------------------

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // Fallback for older browsers
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const success = document.execCommand("copy");
    document.body.removeChild(ta);
    return success;
  }
}

// Single item copy button delegate
viewList.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-copy]");
  if (!btn) return;
  const text = btn.dataset.copy;
  const ok = await copyToClipboard(text);
  if (ok) {
    const origHtml = btn.innerHTML;
    btn.innerHTML = "✓ คัดลอกแล้ว!";
    btn.style.borderColor = "var(--status-ok)";
    btn.style.color = "var(--status-ok)";
    setTimeout(() => {
      btn.innerHTML = origHtml;
      btn.style.borderColor = "";
      btn.style.color = "";
    }, 1600);
    showToast("คัดลอกลิงก์เรียบร้อยแล้ว");
  }
});

btnCopyShortAll.addEventListener("click", async () => {
  const shortLinks = currentResults.filter((r) => r.success && r.shortLink).map((r) => r.shortLink);
  if (shortLinks.length === 0) {
    showToast("ไม่พบลำดับลิงก์ที่สำเร็จให้คัดลอก", "error");
    return;
  }
  await copyToClipboard(shortLinks.join("\n"));
  showToast(`คัดลอก Short Links ทั้งหมด ${shortLinks.length} ลิงก์แล้ว!`);
});

btnCopyLongAll.addEventListener("click", async () => {
  const longLinks = currentResults.filter((r) => r.success && r.longLink).map((r) => r.longLink);
  if (longLinks.length === 0) {
    showToast("ไม่พบลำดับลิงก์ที่สำเร็จให้คัดลอก", "error");
    return;
  }
  await copyToClipboard(longLinks.join("\n"));
  showToast(`คัดลอก Long Links ทั้งหมด ${longLinks.length} ลิงก์แล้ว!`);
});

btnBulkCopyDirect.addEventListener("click", async () => {
  if (!bulkTextarea.value.trim()) {
    showToast("ไม่มีข้อความให้คัดลอก", "error");
    return;
  }
  await copyToClipboard(bulkTextarea.value.trim());
  showToast("คัดลอกข้อความในช่องเรียบร้อยแล้ว!");
});

btnDownloadTxt.addEventListener("click", () => {
  const shortLinks = currentResults.filter((r) => r.success && r.shortLink).map((r) => r.shortLink);
  if (shortLinks.length === 0) {
    showToast("ไม่มีลิงก์สำหรับดาวน์โหลด", "error");
    return;
  }
  const blob = new Blob([shortLinks.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `shopee-custom-links-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("ดาวน์โหลดไฟล์เรียบร้อยแล้ว");
});

function escapeHtml(s) {
  if (typeof s !== "string") s = String(s || "");
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Start
loadStores();
