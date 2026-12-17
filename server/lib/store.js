import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.resolve(import.meta.dirname, "..", "..", "data");
const LOCAL_FILE = path.join(DATA_DIR, "stores.json");

let mongoClient = null;
let mongoDbPromise = null;

const MONGODB_URI = process.env.MONGODB_URI;

async function getMongoCollection() {
  if (!MONGODB_URI) return null;
  if (!mongoClient) {
    const { MongoClient } = await import("mongodb");
    mongoClient = new MongoClient(MONGODB_URI);
  }
  if (!mongoDbPromise) {
    mongoDbPromise = mongoClient.connect().then(() => mongoClient.db("dbshopee01"));
  }
  const db = await mongoDbPromise;
  return db.collection("customlink_stores");
}

function ensureLocalFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOCAL_FILE)) {
    fs.writeFileSync(LOCAL_FILE, JSON.stringify([], null, 2), "utf-8");
  }
}

function readLocalStores() {
  ensureLocalFile();
  try {
    const raw = fs.readFileSync(LOCAL_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Failed to read local stores JSON:", err);
    return [];
  }
}

function writeLocalStores(stores) {
  ensureLocalFile();
  fs.writeFileSync(LOCAL_FILE, JSON.stringify(stores, null, 2), "utf-8");
}

// Strips out sensitive fields before sending to client
function toPublic(doc) {
  if (!doc) return null;
  const { cookie, _id, custom_headers, ...rest } = doc;
  return {
    id: _id || doc.id,
    has_cookie: Boolean(cookie && cookie.length > 0),
    cookie_preview: cookie ? `${cookie.slice(0, 16)}... (${cookie.length} chars)` : "",
    has_custom_headers: Boolean(custom_headers && Object.keys(custom_headers).length > 0),
    ...rest,
  };
}

export async function listStores() {
  const col = await getMongoCollection();
  if (col) {
    const docs = await col.find({}).sort({ added_at: 1 }).toArray();
    return docs.map(toPublic);
  }
  const list = readLocalStores();
  return list.map(toPublic);
}

export async function listStoresWithCookies() {
  const col = await getMongoCollection();
  if (col) {
    const docs = await col.find({}).toArray();
    return docs.map(({ _id, ...rest }) => ({ id: _id, ...rest }));
  }
  return readLocalStores();
}

export async function getStore(id) {
  const col = await getMongoCollection();
  if (col) {
    const doc = await col.findOne({ _id: id });
    return doc ? toPublic(doc) : null;
  }
  const list = readLocalStores();
  const doc = list.find((s) => s.id === id);
  return doc ? toPublic(doc) : null;
}

export async function getStoreWithCookie(id) {
  const col = await getMongoCollection();
  if (col) {
    const doc = await col.findOne({ _id: id });
    return doc ? { id: doc._id, ...doc } : null;
  }
  const list = readLocalStores();
  const doc = list.find((s) => s.id === id);
  return doc || null;
}

export async function addStore({ label, cookie, profile, customHeaders = {}, isDefault = false }) {
  const id = crypto.randomUUID();
  const entry = {
    _id: id,
    id,
    label: label?.trim() || profile?.name || "ร้านใหม่",
    cookie: cookie.trim(),
    name: profile?.name || "",
    affiliate_id: profile?.affiliate_id || "",
    custom_headers: customHeaders,
    is_default: Boolean(isDefault),
    added_at: new Date().toISOString(),
    last_checked_at: new Date().toISOString(),
    status: "ok",
  };

  const col = await getMongoCollection();
  if (col) {
    if (entry.is_default) {
      await col.updateMany({}, { $set: { is_default: false } });
    }
    await col.insertOne(entry);
    return toPublic(entry);
  }

  const list = readLocalStores();
  if (entry.is_default || list.length === 0) {
    list.forEach((s) => (s.is_default = false));
    entry.is_default = true;
  }
  list.push(entry);
  writeLocalStores(list);
  return toPublic(entry);
}

export async function updateStore(id, patch) {
  const col = await getMongoCollection();
  if (col) {
    if (patch.is_default) {
      await col.updateMany({ _id: { $ne: id } }, { $set: { is_default: false } });
    }
    const result = await col.findOneAndUpdate(
      { _id: id },
      { $set: patch },
      { returnDocument: "after" }
    );
    const doc = result?.value ?? result;
    return doc ? toPublic(doc) : null;
  }

  const list = readLocalStores();
  const idx = list.findIndex((s) => s.id === id);
  if (idx === -1) return null;

  if (patch.is_default) {
    list.forEach((s) => (s.is_default = false));
  }

  list[idx] = { ...list[idx], ...patch, id };
  writeLocalStores(list);
  return toPublic(list[idx]);
}

export async function removeStore(id) {
  const col = await getMongoCollection();
  if (col) {
    const result = await col.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }

  const list = readLocalStores();
  const next = list.filter((s) => s.id !== id);
  if (next.length === list.length) return false;
  // If we removed the default store, assign next store as default if available
  if (next.length > 0 && !next.some((s) => s.is_default)) {
    next[0].is_default = true;
  }
  writeLocalStores(next);
  return true;
}

export async function setDefaultStore(id) {
  return await updateStore(id, { is_default: true });
}
