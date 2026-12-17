import "dotenv/config";
import dns from "node:dns";
import express from "express";
import path from "node:path";
import * as store from "./lib/store.js";
import { getProfile, generateCustomLinks, ShopeeApiError, extractCsrfToken } from "./lib/shopeeClient.js";

// Use public DNS resolvers to prevent MongoDB SRV resolution issues on some local networks
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {
  // Ignore if unsupported in environment
}

const app = express();
const PORT = process.env.PORT || 4173;
const HOST = process.env.HOST || "0.0.0.0";
const PUBLIC_DIR = path.resolve(import.meta.dirname, "..", "public");

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));
app.use(express.static(PUBLIC_DIR));

// Helper for error responses
function handleShopeeError(res, err, fallbackMsg) {
  if (err instanceof ShopeeApiError) {
    return res.status(502).json({
      error: `${fallbackMsg}: ${err.message}`,
      code: err.code,
      details: err.raw,
    });
  }
  console.error("Server Error:", err);
  res.status(500).json({ error: fallbackMsg || "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" });
}

// ==========================================
// Stores & Cookie API
// ==========================================

// Get all stores
app.get("/api/stores", async (_req, res) => {
  try {
    const list = await store.listStores();
    res.json(list);
  } catch (err) {
    handleShopeeError(res, err, "ไม่สามารถดึงข้อมูลร้านค้าได้");
  }
});

// Add new store
app.post("/api/stores", async (req, res) => {
  const { cookie, label, customHeaders, isDefault } = req.body || {};
  if (!cookie || typeof cookie !== "string" || !cookie.trim()) {
    return res.status(400).json({ error: "ต้องระบุค่า Cookie ของร้านค้า" });
  }

  try {
    // Verify cookie validity and extract username/affiliate_id
    const profile = await getProfile(cookie.trim(), customHeaders);
    const newStore = await store.addStore({
      label: label?.trim() || profile.name,
      cookie: cookie.trim(),
      profile,
      customHeaders: customHeaders || {},
      isDefault: Boolean(isDefault),
    });
    res.json(newStore);
  } catch (err) {
    handleShopeeError(res, err, "เพิ่มร้านค้าไม่สำเร็จ ตรวจสอบว่า Cookie ถูกต้องและยังไม่หมดอายุ");
  }
});

// Refresh store status
app.post("/api/stores/:id/refresh", async (req, res) => {
  const target = await store.getStoreWithCookie(req.params.id);
  if (!target) return res.status(404).json({ error: "ไม่พบข้อมูลร้านค้านี้" });

  try {
    const profile = await getProfile(target.cookie, target.custom_headers);
    const updated = await store.updateStore(req.params.id, {
      name: profile.name,
      affiliate_id: profile.affiliate_id,
      status: "ok",
      last_checked_at: new Date().toISOString(),
    });
    res.json(updated);
  } catch (err) {
    await store.updateStore(req.params.id, {
      status: "error",
      last_checked_at: new Date().toISOString(),
    });
    handleShopeeError(res, err, "รีเฟรชสถานะไม่สำเร็จ — Cookie อาจหมดอายุแล้ว");
  }
});

// Update store details (label, cookie, custom_headers)
app.patch("/api/stores/:id", async (req, res) => {
  const { label, cookie, customHeaders, isDefault } = req.body || {};
  const patch = {};

  if (typeof label === "string" && label.trim()) {
    patch.label = label.trim();
  }

  if (typeof isDefault === "boolean") {
    patch.is_default = isDefault;
  }

  if (customHeaders && typeof customHeaders === "object") {
    patch.custom_headers = customHeaders;
  }

  if (cookie && typeof cookie === "string" && cookie.trim()) {
    try {
      const profile = await getProfile(cookie.trim(), customHeaders || {});
      patch.cookie = cookie.trim();
      patch.name = profile.name;
      patch.affiliate_id = profile.affiliate_id;
      patch.status = "ok";
      patch.last_checked_at = new Date().toISOString();
    } catch (err) {
      return handleShopeeError(res, err, "อัปเดต Cookie ไม่สำเร็จ — ค่า Cookie ไม่ถูกต้องหรือหมดอายุ");
    }
  }

  try {
    const updated = await store.updateStore(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: "ไม่พบข้อมูลร้านค้านี้" });
    res.json(updated);
  } catch (err) {
    handleShopeeError(res, err, "ไม่สามารถอัปเดตร้านค้าได้");
  }
});

// Set store as default
app.post("/api/stores/:id/default", async (req, res) => {
  try {
    const updated = await store.setDefaultStore(req.params.id);
    if (!updated) return res.status(404).json({ error: "ไม่พบร้านค้า" });
    res.json(updated);
  } catch (err) {
    handleShopeeError(res, err, "ตั้งค่าร้านค้าเริ่มต้นไม่สำเร็จ");
  }
});

// Delete store
app.delete("/api/stores/:id", async (req, res) => {
  try {
    const ok = await store.removeStore(req.params.id);
    if (!ok) return res.status(404).json({ error: "ไม่พบข้อมูลร้านค้านี้" });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    handleShopeeError(res, err, "ลบร้านค้าไม่สำเร็จ");
  }
});

// ==========================================
// Custom Link Generation API
// ==========================================

app.post("/api/custom-link/generate", async (req, res) => {
  const { store_id, links, sub_ids } = req.body || {};

  if (!links || !Array.isArray(links) || links.length === 0) {
    return res.status(400).json({ error: "กรุณาระบุลิงก์อย่างน้อย 1 ลิงก์" });
  }

  const invalidSubId = Object.entries(sub_ids || {}).find(([, value]) =>
    value && (typeof value !== "string" || !/^[a-z0-9]+$/i.test(value.trim()))
  );
  if (invalidSubId) {
    return res.status(400).json({ error: `${invalidSubId[0]} ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษและตัวเลข` });
  }

  // Find targeted store
  const allStores = await store.listStoresWithCookies();
  if (allStores.length === 0) {
    return res.status(400).json({
      error: "ยังไม่มีร้านค้าในระบบ กรุณาไปที่หน้า 'จัดการร้านค้า / คุกกี้' เพื่อเพิ่มร้านค้าก่อน",
    });
  }

  let selectedStore = null;
  if (store_id) {
    selectedStore = allStores.find((s) => s.id === store_id);
  }
  if (!selectedStore) {
    selectedStore = allStores.find((s) => s.is_default) || allStores[0];
  }

  if (!selectedStore || !selectedStore.cookie) {
    return res.status(400).json({ error: "ไม่พบ Cookie ของร้านค้าที่เลือก กรุณาตรวจสอบการตั้งค่าร้านค้า" });
  }

  try {
    const subParams = {
      subId1: sub_ids?.subId1 || "",
      subId2: sub_ids?.subId2 || "",
      subId3: sub_ids?.subId3 || "",
      subId4: sub_ids?.subId4 || "",
      subId5: sub_ids?.subId5 || "",
    };

    const results = await generateCustomLinks(
      selectedStore,
      links,
      subParams,
      selectedStore.custom_headers
    );

    const successCount = results.filter((r) => r.success).length;
    const failCount = results.length - successCount;

    res.json({
      store: {
        id: selectedStore.id,
        label: selectedStore.label,
        name: selectedStore.name,
        affiliate_id: selectedStore.affiliate_id,
      },
      count: {
        total: results.length,
        success: successCount,
        failed: failCount,
      },
      results,
    });
  } catch (err) {
    if (err instanceof ShopeeApiError && (err.code === 401 || err.code === 3)) {
      await store.updateStore(selectedStore.id, {
        status: "error",
        last_checked_at: new Date().toISOString(),
      });
    }
    handleShopeeError(res, err, `แปลงลิงก์ไม่สำเร็จ (${selectedStore.label})`);
  }
});

app.listen(PORT, HOST, () => {
  console.log(`Shopee Custom Link app running at http://localhost:${PORT}`);
});
