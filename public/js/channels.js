const listEl = document.getElementById("channel-list");
const emptyEl = document.getElementById("empty");
const storeCountBadge = document.getElementById("store-count-badge");

const addBtn = document.getElementById("add-btn");
const addSpinner = document.getElementById("add-spinner");
const addBtnText = document.getElementById("add-btn-text");
const addMsg = document.getElementById("add-msg");
const labelInput = document.getElementById("label-input");
const cookieInput = document.getElementById("cookie-input");
const isDefaultInput = document.getElementById("is-default-input");

// Modal elements
const cookieModal = document.getElementById("cookie-modal");
const modalStoreTitle = document.getElementById("modal-store-title");
const modalCookieInput = document.getElementById("modal-cookie-input");
const modalCloseBtn = document.getElementById("modal-close-btn");
const modalCancelBtn = document.getElementById("modal-cancel-btn");
const modalSaveBtn = document.getElementById("modal-save-btn");
let editingStoreId = null;

function initials(name) {
  if (!name) return "?";
  return name.trim().slice(0, 2).toUpperCase();
}

function statusChip(status) {
  if (status === "ok") return `<span class="chip c-ok"><span class="dot"></span>พร้อมใช้งาน</span>`;
  return `<span class="chip c-error"><span class="dot"></span>Cookie หมดอายุ</span>`;
}

function fmtDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function redactCookie(cookie) {
  return cookie.length > 24 ? `${cookie.slice(0, 20)}… (${cookie.length} ตัวอักษร)` : "(redacted)";
}

async function loadChannels() {
  try {
    const res = await fetch("/api/stores");
    const stores = await res.json();
    Logbox.log("GET /api/stores", stores);
    render(stores);
  } catch (err) {
    Logbox.log("Failed to load stores", err);
    showToast("เกิดข้อผิดพลาดในการโหลดรายชื่อร้านค้า", "error");
  }
}

function render(stores) {
  storeCountBadge.textContent = `ทั้งหมด ${stores.length} ร้านค้า`;

  if (stores.length === 0) {
    listEl.innerHTML = "";
    emptyEl.style.display = "block";
    return;
  }

  emptyEl.style.display = "none";
  listEl.innerHTML = stores
    .map(
      (c) => `
    <div class="card channel-row" data-id="${c.id}">
      <div class="avatar">${initials(c.name || c.label)}</div>
      <div class="info">
        <div class="name-row">
          <span class="name">${escapeHtml(c.label || c.name || "ไม่มีชื่อ")}</span>
          <button class="icon-btn" style="width:24px; height:24px;" title="แก้ไขชื่อร้าน" data-action="edit" data-id="${c.id}">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>
          </button>
          ${c.is_default ? '<span class="chip c-default">★ ร้านเริ่มต้น</span>' : ""}
        </div>
        <div class="meta">
          <span>${c.name ? `@${escapeHtml(c.name)}` : ""}</span>
          <span class="mono">affiliate_id: ${c.affiliate_id || "-"}</span>
          <span>เพิ่มเมื่อ: ${fmtDate(c.added_at)}</span>
          <span>ตรวจล่าสุด: ${fmtDate(c.last_checked_at)}</span>
        </div>
      </div>
      <div class="status">${statusChip(c.status)}</div>
      <div class="actions">
        ${
          !c.is_default
            ? `<button class="icon-btn" title="ตั้งเป็นร้านเริ่มต้น" data-action="set-default" data-id="${c.id}">★</button>`
            : ""
        }
        <button class="icon-btn" title="เปลี่ยน/อัปเดต Cookie" data-action="update-cookie" data-id="${c.id}" data-label="${escapeHtml(c.label)}">🔑</button>
        <button class="icon-btn" title="ตรวจสอบสถานะใหม่ (Refresh)" data-action="refresh" data-id="${c.id}">&#8635;</button>
        <button class="icon-btn danger" title="ลบร้านค้า" data-action="remove" data-id="${c.id}">&times;</button>
      </div>
    </div>`
    )
    .join("");
}

listEl.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === "remove") {
    if (!confirm("ต้องการลบร้านค้านี้และ Cookie ที่บันทึกไว้ถาวรหรือไม่?")) return;
    try {
      const res = await fetch(`/api/stores/${id}`, { method: "DELETE" });
      const data = await res.json();
      Logbox.log(`DELETE /api/stores/${id}`, data);
      showToast("ลบร้านค้าเรียบร้อยแล้ว");
      loadChannels();
    } catch (err) {
      showToast("เกิดข้อผิดพลาดในการลบร้านค้า", "error");
    }
  } else if (action === "refresh") {
    btn.disabled = true;
    try {
      const res = await fetch(`/api/stores/${id}/refresh`, { method: "POST" });
      const data = await res.json();
      Logbox.log(`POST /api/stores/${id}/refresh`, data);
      if (res.ok) {
        showToast("รีเฟรชสถานะสำเร็จ: Cookie ใช้งานได้ปกติ");
      } else {
        showToast(data.error || "Cookie อาจหมดอายุแล้ว", "error");
      }
      loadChannels();
    } catch (err) {
      showToast("ไม่สามารถเชื่อมต่อกับ Shopee ได้", "error");
    } finally {
      btn.disabled = false;
    }
  } else if (action === "set-default") {
    try {
      const res = await fetch(`/api/stores/${id}/default`, { method: "POST" });
      const data = await res.json();
      Logbox.log(`POST /api/stores/${id}/default`, data);
      showToast("ตั้งเป็นร้านเริ่มต้นเรียบร้อยแล้ว");
      loadChannels();
    } catch (err) {
      showToast("เกิดข้อผิดพลาดในการตั้งค่า", "error");
    }
  } else if (action === "edit") {
    startEditingLabel(btn.closest(".name-row"), id);
  } else if (action === "update-cookie") {
    editingStoreId = id;
    modalStoreTitle.textContent = `อัปเดต Cookie: ${btn.dataset.label || ""}`;
    modalCookieInput.value = "";
    cookieModal.classList.add("open");
    modalCookieInput.focus();
  }
});

function startEditingLabel(nameRow, id) {
  const nameEl = nameRow.querySelector(".name");
  const currentLabel = nameEl.textContent;
  nameRow.innerHTML = `<input type="text" class="name-input" value="${currentLabel.replace(/"/g, "&quot;")}">`;
  const input = nameRow.querySelector(".name-input");
  input.focus();
  input.select();

  let done = false;
  const finish = async (save) => {
    if (done) return;
    done = true;
    const newLabel = input.value.trim();
    if (save && newLabel && newLabel !== currentLabel) {
      try {
        const res = await fetch(`/api/stores/${id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ label: newLabel }),
        });
        const data = await res.json();
        Logbox.log(`PATCH /api/stores/${id}`, data);
        showToast("เปลี่ยนชื่อร้านค้าเรียบร้อยแล้ว");
      } catch (err) {
        showToast("แก้ไขชื่อไม่สำเร็จ", "error");
      }
    }
    loadChannels();
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") finish(true);
    else if (e.key === "Escape") finish(false);
  });
  input.addEventListener("blur", () => finish(true));
}

// Add Store
addBtn.addEventListener("click", async () => {
  const cookie = cookieInput.value.trim();
  const label = labelInput.value.trim();
  const isDefault = isDefaultInput.checked;

  addMsg.textContent = "";
  addMsg.className = "msg";

  if (!cookie) {
    addMsg.textContent = "กรุณาวางค่า Cookie ก่อน";
    addMsg.classList.add("err");
    cookieInput.focus();
    return;
  }

  addBtn.disabled = true;
  addSpinner.style.display = "inline-block";
  addBtnText.textContent = "กำลังตรวจสอบกับ Shopee...";

  try {
    Logbox.log("POST /api/stores (request)", { label, cookie: redactCookie(cookie), isDefault });
    const res = await fetch("/api/stores", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cookie, label, isDefault }),
    });

    const data = await res.json();
    Logbox.log("POST /api/stores (response)", data);

    if (!res.ok) {
      throw new Error(data.error || "เพิ่มร้านค้าไม่สำเร็จ");
    }

    addMsg.textContent = `เพิ่มสำเร็จ: ${data.name || data.label} (${data.affiliate_id})`;
    addMsg.classList.add("ok");
    showToast(`เพิ่มร้านค้าสำเร็จ: ${data.name || data.label}`);

    cookieInput.value = "";
    labelInput.value = "";
    isDefaultInput.checked = false;
    loadChannels();
  } catch (err) {
    addMsg.textContent = err.message;
    addMsg.classList.add("err");
    showToast(err.message, "error");
  } finally {
    addBtn.disabled = false;
    addSpinner.style.display = "none";
    addBtnText.textContent = "บันทึกและตรวจสอบร้านค้า";
  }
});

// Cookie Modal Actions
function closeModal() {
  cookieModal.classList.remove("open");
  editingStoreId = null;
  modalCookieInput.value = "";
}

modalCloseBtn.addEventListener("click", closeModal);
modalCancelBtn.addEventListener("click", closeModal);
cookieModal.addEventListener("click", (e) => {
  if (e.target === cookieModal) closeModal();
});

modalSaveBtn.addEventListener("click", async () => {
  const newCookie = modalCookieInput.value.trim();
  if (!newCookie) {
    showToast("กรุณาวางค่า Cookie ใหม่ก่อน", "error");
    return;
  }

  modalSaveBtn.disabled = true;
  modalSaveBtn.textContent = "กำลังตรวจสอบ...";

  try {
    const res = await fetch(`/api/stores/${editingStoreId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cookie: newCookie }),
    });

    const data = await res.json();
    Logbox.log(`PATCH /api/stores/${editingStoreId} (cookie update)`, data);

    if (!res.ok) {
      throw new Error(data.error || "อัปเดต Cookie ไม่สำเร็จ");
    }

    showToast("อัปเดต Cookie และตรวจสอบสถานะสำเร็จ!");
    closeModal();
    loadChannels();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    modalSaveBtn.disabled = false;
    modalSaveBtn.textContent = "บันทึกและตรวจสอบ";
  }
});

function escapeHtml(s) {
  if (typeof s !== "string") s = String(s || "");
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Start
loadChannels();
