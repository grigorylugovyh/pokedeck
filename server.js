"use strict";

const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const zlib = require("zlib");
const { URL } = require("url");
const { createCatalog } = require("./catalog");

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const PHOTOS_DIR = path.join(DATA_DIR, "photos");
const CACHE_DIR = path.join(DATA_DIR, "cache");
const RECORDS_FILE = path.join(DATA_DIR, "collection.json");
const PUBLIC_DIR = path.join(ROOT, "public");

const PORT = Number(process.env.PORT) || 3851;
const HOSTS = process.env.HOST ? [process.env.HOST] : ["127.0.0.1", "::1"];
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 100;
const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;
const MAX_JSON_BYTES = 32 * 1024;

const MIME_BY_EXT = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".svg": "image/svg+xml",
};

const EXT_BY_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/heic": ".heic",
  "image/heif": ".heif",
};

const ALLOWED_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".heif"]);

const catalog = createCatalog({
  dataDir: DATA_DIR,
  workerPath: path.join(ROOT, "ocr-worker.py"),
});

let recordsLock = Promise.resolve();

function ensureStorage() {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  if (!fs.existsSync(RECORDS_FILE)) {
    writeRecords([]);
  }
}

function readRecords() {
  const raw = fs.readFileSync(RECORDS_FILE, "utf8");
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("collection.json must contain an array");
  }
  return parsed;
}

function writeRecords(records) {
  const tmp = `${RECORDS_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(records, null, 2)}\n`, "utf8");
  fs.renameSync(tmp, RECORDS_FILE);
}

function withRecords(mutator) {
  const run = recordsLock.then(async () => mutator());
  recordsLock = run.catch(() => {});
  return run;
}

function sanitizeText(value, maxLen) {
  if (value == null) return "";
  return String(value).trim().slice(0, maxLen);
}

function parseQuantity(value) {
  const n = Number.parseInt(String(value), 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, 9999);
}

function normalizeSetCode(value) {
  return String(value || "")
    .trim()
    .toUpperCase();
}

function normalizeCollectorNumber(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.padStart(3, "0");
}

function isConfidentMatch(card) {
  return Boolean(card && card.matchStatus === "matched");
}

function sameIdentifiedCard(left, right) {
  if (!isConfidentMatch(left) || !isConfidentMatch(right)) return false;
  if (left.catalogId && right.catalogId && left.catalogId === right.catalogId) return true;
  const leftSet = normalizeSetCode(left.setCode);
  const rightSet = normalizeSetCode(right.setCode);
  const leftNumber = normalizeCollectorNumber(left.collectorNumber);
  const rightNumber = normalizeCollectorNumber(right.collectorNumber);
  return Boolean(leftSet && rightSet && leftNumber && rightNumber && leftSet === rightSet && leftNumber === rightNumber);
}

function normalizeEvolutionName(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function cardNameKeys(card) {
  return [card && card.name, card && card.nameZh, card && card.nameEn, card && card.nameRu]
    .map(normalizeEvolutionName)
    .filter(Boolean);
}

function evolvesFromKeys(card) {
  return [card && card.evolvesFrom, card && card.evolvesFromEn, card && card.evolvesFromRu]
    .map(normalizeEvolutionName)
    .filter(Boolean);
}

function cardEvolvesFrom(evolved, preEvolution) {
  if (!evolved || !preEvolution || evolved.id === preEvolution.id) return false;
  const from = new Set(evolvesFromKeys(evolved));
  if (!from.size) return false;
  return cardNameKeys(preEvolution).some((name) => from.has(name));
}

function refreshEvolutionPairs(records) {
  for (const card of records) {
    card.evolvesFromIds = [];
    card.evolvesToIds = [];
  }
  let pairCount = 0;
  for (const evolved of records) {
    for (const preEvolution of records) {
      if (!cardEvolvesFrom(evolved, preEvolution)) continue;
      evolved.evolvesFromIds.push(preEvolution.id);
      preEvolution.evolvesToIds.push(evolved.id);
      pairCount += 1;
    }
  }
  return pairCount;
}

async function saveEvolutionPairs() {
  return withRecords(async () => {
    const records = readRecords();
    const pairCount = refreshEvolutionPairs(records);
    writeRecords(records);
    return pairCount;
  });
}

async function cardAfterEvolutionPairs(card) {
  if (!card) return card;
  await saveEvolutionPairs();
  return readRecords().find((item) => item.id === card.id) || card;
}

function deleteOwnerPhoto(filename) {
  if (!isSafePhotoName(filename)) return;
  const photoPath = path.resolve(path.join(PHOTOS_DIR, filename));
  if (photoPath.startsWith(path.resolve(PHOTOS_DIR) + path.sep)) {
    fs.rmSync(photoPath, { force: true });
  }
}

async function mergeIdentifiedDuplicate(id) {
  return withRecords(async () => {
    const records = readRecords();
    const index = records.findIndex((card) => card.id === id);
    if (index === -1) return null;
    const incoming = records[index];
    if (!isConfidentMatch(incoming)) return incoming;
    const existingIndex = records.findIndex((card, cardIndex) => cardIndex !== index && sameIdentifiedCard(card, incoming));
    if (existingIndex === -1) return incoming;

    const existing = records[existingIndex];
    existing.quantity = parseQuantity((Number(existing.quantity) || 1) + (Number(incoming.quantity) || 1));
    existing.createdAt = new Date().toISOString();
    existing.updatedAt = existing.createdAt;
    records.splice(index, 1);
    const movedIndex = records.findIndex((card) => card.id === existing.id);
    if (movedIndex !== -1) {
      records.splice(movedIndex, 1);
      records.push(existing);
    }
    writeRecords(records);
    deleteOwnerPhoto(incoming.photo);
    return existing;
  });
}

function isSafePhotoName(name) {
  return typeof name === "string" && /^[a-zA-Z0-9._-]+$/.test(name);
}

function publicCard(card) {
  const catalogImage = card.catalogImage && isSafePhotoName(card.catalogImage) ? card.catalogImage : "";
  return {
    id: card.id,
    photoUrl: card.photo && isSafePhotoName(card.photo) ? `/photos/${encodeURIComponent(card.photo)}` : "",
    catalogImageUrl: catalogImage ? `/catalog-images/${encodeURIComponent(catalogImage)}` : "",
    displayImageUrl: catalogImage
      ? `/catalog-images/${encodeURIComponent(catalogImage)}`
      : card.photo && isSafePhotoName(card.photo)
        ? `/photos/${encodeURIComponent(card.photo)}`
        : "",
    name: card.nameEn || card.name || "",
    nameZh: card.nameZh || (card.nameEn && card.name && card.name !== card.nameEn ? card.name : ""),
    nameEn: card.nameEn || "",
    nameRu: card.nameRu || "",
    setCode: card.setCode || "",
    setName: card.setNameEn || card.setNameZh || card.setName || "",
    setNameZh: card.setNameZh || card.setName || "",
    setNameEn: card.setNameEn || "",
    collectorNumber: card.collectorNumber || "",
    quantity: card.quantity || 1,
    price: card.price || "",
    priceCurrency: card.priceCurrency || "",
    priceSource: card.priceSource || "",
    priceDate: card.priceDate || "",
    priceChecked: card.priceChecked || "",
    priceUrl: card.priceUrl || "",
    hp: card.hp || "",
    types: card.types || "",
    stage: card.stage || "",
    subtype: card.subtype || "",
    evolvesFrom: card.evolvesFrom || "",
    evolvesFromEn: card.evolvesFromEn || "",
    evolvesFromRu: card.evolvesFromRu || "",
    evolvesFromIds: Array.isArray(card.evolvesFromIds) ? card.evolvesFromIds : [],
    evolvesToIds: Array.isArray(card.evolvesToIds) ? card.evolvesToIds : [],
    weakness: card.weakness || "",
    resistance: card.resistance || "",
    retreatCost: card.retreatCost || "",
    attacks: Array.isArray(card.attacks) ? card.attacks : [],
    abilities: Array.isArray(card.abilities) ? card.abilities : [],
    rulesText: card.rulesText || "",
    rulesTextEn: card.rulesTextEn || "",
    rulesTextRu: card.rulesTextRu || "",
    translationSource: card.translationSource || "",
    translationMachine: Boolean(card.translationMachine),
    translationMachineRu: Boolean(card.translationMachineRu),
    translationVersion: Number(card.translationVersion) || 0,
    translationFailed: Array.isArray(card.translationFailed) ? card.translationFailed : [],
    paramsSource: card.paramsSource || "",
    rarity: card.rarity || "",
    artist: card.artist || "",
    regulationMark: card.regulationMark || "",
    supertype: card.supertype || "",
    catalogId: card.catalogId || "",
    matchStatus: card.matchStatus || "",
    matchNote: card.matchNote || "",
    candidates: Array.isArray(card.candidates) ? card.candidates : [],
    originalName: card.originalName,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function sendText(res, status, text) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(text);
}

function isInsideDir(filePath, dir) {
  const resolved = path.resolve(filePath);
  const root = path.resolve(dir);
  return resolved === root || resolved.startsWith(root + path.sep);
}

function isExcludedArchivePath(filePath) {
  return isInsideDir(filePath, CACHE_DIR) || isInsideDir(filePath, PHOTOS_DIR);
}

function listCatalogArchiveFiles(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (isExcludedArchivePath(fullPath)) continue;
    if (entry.isDirectory()) {
      listCatalogArchiveFiles(fullPath, files);
      continue;
    }
    if (!entry.isFile()) continue;
    if (entry.name.endsWith(".tmp")) continue;
    files.push(fullPath);
  }
  return files;
}

function dosDateTime(date) {
  const year = Math.max(date.getFullYear(), 1980);
  const time =
    ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | (Math.floor(date.getSeconds() / 2) & 0x1f);
  const day = (((year - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0xf) << 5) | (date.getDate() & 0x1f);
  return { time, day };
}

function zipEntryName(filePath) {
  return path.relative(DATA_DIR, filePath).split(path.sep).join("/");
}

function buildCatalogArchive() {
  const files = listCatalogArchiveFiles(DATA_DIR).sort((a, b) => zipEntryName(a).localeCompare(zipEntryName(b)));
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  let entryCount = 0;

  for (const filePath of files) {
    const name = zipEntryName(filePath);
    if (!name || name.startsWith("../") || name.includes("\\")) continue;
    entryCount += 1;
    const nameBuf = Buffer.from(name, "utf8");
    const data = fs.readFileSync(filePath);
    const compressed = zlib.deflateRawSync(data);
    const crc = zlib.crc32(data);
    const stat = fs.statSync(filePath);
    const { time, day } = dosDateTime(stat.mtime);
    const flags = 0x800;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, nameBuf, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuf);

    offset += local.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entryCount, 8);
  end.writeUInt16LE(entryCount, 10);
  end.writeUInt32LE(centralDir.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, centralDir, end]);
}

function archiveFileName() {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  return `pokedeck-catalog-${stamp}.zip`;
}

function handleArchive(res) {
  try {
    const zip = buildCatalogArchive();
    const filename = archiveFileName();
    res.writeHead(200, {
      "Content-Type": "application/zip",
      "Content-Length": zip.length,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    });
    res.end(zip);
  } catch (_err) {
    sendJson(res, 500, { error: "Could not create the catalog archive" });
  }
}

function wantsNdjson(req) {
  return String(req.headers.accept || "").includes("application/x-ndjson");
}

function writeNdjson(res, payload) {
  res.write(`${JSON.stringify(payload)}\n`);
}

function cardProgressName(card, fallback) {
  return (card && (card.name || card.nameEn || card.nameZh)) || fallback || "";
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error("The request is too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function getBoundary(contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || "");
  return match ? (match[1] || match[2]).trim() : "";
}

function parseMultipart(buffer, boundary) {
  const delim = Buffer.from(`--${boundary}`);
  const parts = [];
  let offset = buffer.indexOf(delim);
  if (offset === -1) return parts;

  while (offset !== -1) {
    let start = offset + delim.length;
    if (buffer[start] === 45 && buffer[start + 1] === 45) break;
    if (buffer[start] === 13 && buffer[start + 1] === 10) start += 2;

    const next = buffer.indexOf(delim, start);
    if (next === -1) break;

    let part = buffer.subarray(start, next);
    if (part.length >= 2 && part[part.length - 2] === 13 && part[part.length - 1] === 10) {
      part = part.subarray(0, part.length - 2);
    }

    const headerEnd = part.indexOf("\r\n\r\n");
    if (headerEnd !== -1) {
      const headerText = part.subarray(0, headerEnd).toString("utf8");
      const body = part.subarray(headerEnd + 4);
      const headers = {};
      for (const line of headerText.split("\r\n")) {
        const idx = line.indexOf(":");
        if (idx !== -1) headers[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
      }
      const disposition = headers["content-disposition"] || "";
      const nameMatch = /name="([^"]*)"/i.exec(disposition);
      const fileMatch = /filename="([^"]*)"/i.exec(disposition);
      parts.push({
        name: nameMatch ? nameMatch[1] : "",
        filename: fileMatch ? fileMatch[1] : "",
        mime: (headers["content-type"] || "").toLowerCase(),
        body,
      });
    }
    offset = next;
  }
  return parts;
}

function extensionFor(file) {
  if (EXT_BY_MIME[file.mime]) return EXT_BY_MIME[file.mime];
  const ext = path.extname(file.filename || "").toLowerCase();
  if (ALLOWED_EXTS.has(ext)) return ext === ".jpeg" ? ".jpg" : ext;
  return "";
}

function isAllowedImage(file) {
  if (file.mime.startsWith("image/")) return Boolean(extensionFor(file) || file.mime);
  return Boolean(extensionFor(file));
}

function serveStatic(res, filePath) {
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(PUBLIC_DIR) + path.sep) && resolved !== path.resolve(PUBLIC_DIR)) {
    sendText(res, 400, "Invalid path");
    return;
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    sendText(res, 404, "Not found");
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream" });
  fs.createReadStream(resolved).pipe(res);
}

function serveNamedFile(res, dir, filename, missingText) {
  if (!isSafePhotoName(filename)) {
    sendText(res, 400, "Invalid file name");
    return;
  }
  const resolved = path.resolve(path.join(dir, filename));
  if (!resolved.startsWith(path.resolve(dir) + path.sep)) {
    sendText(res, 400, "Invalid path");
    return;
  }
  if (!fs.existsSync(resolved)) {
    sendText(res, 404, missingText);
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream" });
  fs.createReadStream(resolved).pipe(res);
}

function emptyCardFields() {
  return {
    name: "",
    nameZh: "",
    nameEn: "",
    nameRu: "",
    setCode: "",
    setName: "",
    setNameZh: "",
    setNameEn: "",
    collectorNumber: "",
    quantity: 1,
    price: "",
    priceCurrency: "",
    priceSource: "",
    priceDate: "",
    priceChecked: "",
    priceUrl: "",
    hp: "",
    types: "",
    stage: "",
    subtype: "",
    evolvesFrom: "",
    evolvesFromEn: "",
    evolvesFromRu: "",
    evolvesFromIds: [],
    evolvesToIds: [],
    weakness: "",
    resistance: "",
    retreatCost: "",
    attacks: [],
    abilities: [],
    rulesText: "",
    rulesTextEn: "",
    rulesTextRu: "",
    translationSource: "",
    translationMachine: false,
    translationMachineRu: false,
    translationVersion: 0,
    translationFailed: [],
    paramsSource: "",
    paramsChecked: "",
    rarity: "",
    artist: "",
    regulationMark: "",
    supertype: "",
    catalogId: "",
    catalogImage: "",
    matchStatus: "pending",
    matchNote: "",
    candidates: [],
    ocrText: "",
  };
}

async function identifyCardById(id) {
  const records = readRecords();
  const index = records.findIndex((card) => card.id === id);
  if (index === -1) return null;
  const card = JSON.parse(JSON.stringify(records[index]));
  const photoPath = path.join(PHOTOS_DIR, card.photo);
  try {
    await catalog.identifyRecord(card, photoPath);
  } catch (err) {
    card.matchStatus = "unmatched";
    card.matchNote = err.message || "Could not identify the card";
    card.candidates = [];
    card.updatedAt = new Date().toISOString();
  }
  return withRecords(async () => {
    const latest = readRecords();
    const latestIndex = latest.findIndex((item) => item.id === id);
    if (latestIndex === -1) return null;
    const current = latest[latestIndex];
    card.id = current.id;
    card.photo = current.photo;
    card.originalName = current.originalName;
    card.createdAt = current.createdAt;
    card.quantity = current.quantity;
    latest[latestIndex] = card;
    writeRecords(latest);
    return card;
  });
}

async function applyEnglishNames() {
  const sets = await catalog.loadSets();
  await withRecords(async () => {
    const records = readRecords();
    let changed = false;
    for (const card of records) {
      if (card.matchStatus !== "matched") continue;
      const before = JSON.stringify({
        name: card.name,
        nameZh: card.nameZh,
        setName: card.setName,
        setNameZh: card.setNameZh,
        setNameEn: card.setNameEn,
      });
      catalog.applyEnglishDisplay(card, sets);
      const after = JSON.stringify({
        name: card.name,
        nameZh: card.nameZh,
        setName: card.setName,
        setNameZh: card.setNameZh,
        setNameEn: card.setNameEn,
      });
      if (before !== after) {
        card.updatedAt = new Date().toISOString();
        changed = true;
      }
    }
    if (changed) writeRecords(records);
  });
}

async function backfillCollection() {
  const records = readRecords();
  const pending = records.filter((card) => card.matchStatus !== "matched" && card.matchStatus !== "needs_confirmation");
  for (const card of pending) {
    await identifyCardById(card.id);
  }
  await applyEnglishNames();
  await applySavedGameParameters();
}

async function applySavedGameParameters() {
  const records = readRecords();
  for (const card of records) {
    if (card.matchStatus !== "matched" || !card.setCode || !card.collectorNumber) continue;
    try {
      await catalog.applyGameParameters(card);
      await catalog.applyTranslations(card);
    } catch (_err) {
      // Keep the saved card if CardDex refuses a background refresh.
    }
  }
  await withRecords(async () => {
    const current = readRecords();
    let changed = false;
    for (const card of current) {
      const updated = records.find((item) => item.id === card.id);
      if (!updated || updated.matchStatus !== "matched") continue;
      const before = JSON.stringify({
        hp: card.hp,
        types: card.types,
        stage: card.stage,
        subtype: card.subtype,
        evolvesFrom: card.evolvesFrom,
        evolvesFromEn: card.evolvesFromEn,
        evolvesFromRu: card.evolvesFromRu,
        weakness: card.weakness,
        resistance: card.resistance,
        retreatCost: card.retreatCost,
        attacks: card.attacks,
        abilities: card.abilities,
        rulesText: card.rulesText,
        rulesTextEn: card.rulesTextEn,
        rulesTextRu: card.rulesTextRu,
        translationSource: card.translationSource,
        translationVersion: card.translationVersion,
        paramsSource: card.paramsSource,
      });
      card.hp = updated.hp;
      card.types = updated.types;
      card.stage = updated.stage;
      card.subtype = updated.subtype;
      card.evolvesFrom = updated.evolvesFrom;
      card.weakness = updated.weakness;
      card.resistance = updated.resistance;
      card.retreatCost = updated.retreatCost;
      card.attacks = updated.attacks;
      card.abilities = updated.abilities;
      card.rulesText = updated.rulesText;
      card.rulesTextEn = updated.rulesTextEn;
      card.rulesTextRu = updated.rulesTextRu;
      card.evolvesFromEn = updated.evolvesFromEn;
      card.evolvesFromRu = updated.evolvesFromRu;
      card.nameRu = updated.nameRu || "";
      card.translationSource = updated.translationSource;
      card.translationMachine = Boolean(updated.translationMachine);
      card.translationMachineRu = Boolean(updated.translationMachineRu);
      card.translationVersion = updated.translationVersion;
      card.translationFailed = updated.translationFailed;
      card.paramsSource = updated.paramsSource;
      card.paramsChecked = updated.paramsChecked;
      const after = JSON.stringify({
        hp: card.hp,
        types: card.types,
        stage: card.stage,
        subtype: card.subtype,
        evolvesFrom: card.evolvesFrom,
        evolvesFromEn: card.evolvesFromEn,
        evolvesFromRu: card.evolvesFromRu,
        weakness: card.weakness,
        resistance: card.resistance,
        retreatCost: card.retreatCost,
        attacks: card.attacks,
        abilities: card.abilities,
        rulesText: card.rulesText,
        rulesTextEn: card.rulesTextEn,
        rulesTextRu: card.rulesTextRu,
        translationSource: card.translationSource,
        translationVersion: card.translationVersion,
        paramsSource: card.paramsSource,
      });
      if (before !== after) {
        card.updatedAt = new Date().toISOString();
        changed = true;
      }
    }
    if (changed) writeRecords(current);
  });
}

async function handleUpload(req, res) {
  const contentType = req.headers["content-type"] || "";
  const boundary = getBoundary(contentType);
  if (!boundary) {
    sendJson(res, 400, { error: "A file upload was expected" });
    return;
  }

  let buffer;
  try {
    buffer = await readBody(req, MAX_UPLOAD_BYTES);
  } catch (err) {
    sendJson(res, err.status || 400, { error: err.message || "Could not read the upload" });
    return;
  }

  const files = parseMultipart(buffer, boundary).filter((part) => part.name === "photos" && part.filename);
  if (files.length === 0) {
    sendJson(res, 400, { error: "Choose at least one photo" });
    return;
  }
  if (files.length > MAX_FILES) {
    sendJson(res, 400, { error: "Too many files at once (maximum 100)" });
    return;
  }

  for (const file of files) {
    if (!isAllowedImage(file)) {
      sendJson(res, 400, { error: "Only image files can be uploaded" });
      return;
    }
    if (file.body.length > MAX_FILE_BYTES) {
      sendJson(res, 400, { error: "The file is too large (maximum 25 MB)" });
      return;
    }
  }

  const stream = wantsNdjson(req);
  const saved = [];
  const created = [];
  let recordsStarted = false;

  try {
    if (stream) {
      res.writeHead(201, {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      });
      writeNdjson(res, { type: "start", done: 0, total: files.length });
    }

    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      const originalName = file.filename;
      if (stream) {
        writeNdjson(res, {
          type: "processing",
          done: index,
          total: files.length,
          index: index + 1,
          name: originalName,
        });
      }

      const ext = extensionFor(file) || ".jpg";
      const filename = `${Date.now()}-${crypto.randomUUID()}${ext}`;
      const photoPath = path.join(PHOTOS_DIR, filename);
      fs.writeFileSync(photoPath, file.body);
      saved.push({ filename, originalName });
      try {
        await catalog.orientPhoto(photoPath);
      } catch (_err) {
        // Keep the uploaded photo unchanged if orientation cannot be checked.
      }

      const now = new Date().toISOString();
      const id = await withRecords(async () => {
        const records = readRecords();
        const card = {
          id: crypto.randomUUID(),
          photo: filename,
          originalName,
          createdAt: now,
          updatedAt: now,
          ...emptyCardFields(),
        };
        records.push(card);
        writeRecords(records);
        return card.id;
      });
      recordsStarted = true;

      const identified = await identifyCardById(id);
      const merged = identified ? await mergeIdentifiedDuplicate(identified.id) : null;
      const card = merged ? await cardAfterEvolutionPairs(merged) : null;
      if (card) {
        const published = publicCard(card);
        created.push(published);
        if (stream) {
          writeNdjson(res, {
            type: "card",
            done: index + 1,
            total: files.length,
            index: index + 1,
            name: cardProgressName(published, originalName),
            originalName,
            merged: published.id !== id,
            card: published,
          });
        }
      } else if (stream) {
        writeNdjson(res, {
          type: "card",
          done: index + 1,
          total: files.length,
          index: index + 1,
          name: originalName,
          originalName,
          merged: false,
          card: null,
        });
      }
    }

    if (stream) {
      writeNdjson(res, { type: "done", done: files.length, total: files.length, cards: created });
      res.end();
    } else {
      sendJson(res, 201, { cards: created });
    }
  } catch (err) {
    if (!recordsStarted) {
      for (const file of saved) {
        fs.rmSync(path.join(PHOTOS_DIR, file.filename), { force: true });
      }
    }
    const message = err.message || "Could not save the photo";
    if (stream && res.headersSent) {
      writeNdjson(res, { type: "error", error: message, done: created.length, total: files.length, cards: created });
      res.end();
    } else {
      sendJson(res, err.status || 500, { error: message });
    }
  }
}

function readManualIdentity(payload) {
  const setCode = sanitizeText(payload && payload.setCode, 40);
  const collectorNumber = sanitizeText(payload && payload.collectorNumber, 40);
  return { setCode, collectorNumber };
}

async function lookupManualIdentity(setCode, collectorNumber) {
  const card = {
    ...emptyCardFields(),
    setCode,
    collectorNumber,
    name: "",
  };
  await catalog.lookupManual(card);
  return card;
}

async function handleCatalogLookup(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`);
  const { setCode, collectorNumber } = readManualIdentity({
    setCode: url.searchParams.get("setCode"),
    collectorNumber: url.searchParams.get("collectorNumber"),
  });
  if (!setCode || !collectorNumber) {
    sendJson(res, 400, { error: "Enter the set code and collector number" });
    return;
  }

  try {
    const card = await lookupManualIdentity(setCode, collectorNumber);
    if (card.matchStatus !== "matched") {
      sendJson(res, 404, { error: "Could not find this card in the catalog" });
      return;
    }
    sendJson(res, 200, { card: publicCard({ ...card, id: "", photo: "" }) });
  } catch (_err) {
    sendJson(res, 500, { error: "Could not look up the card" });
  }
}

async function handleManualAdd(req, res) {
  let payload;
  try {
    const raw = await readBody(req, MAX_JSON_BYTES);
    payload = JSON.parse(raw.toString("utf8") || "{}");
  } catch (_err) {
    sendJson(res, 400, { error: "Invalid card data" });
    return;
  }

  const { setCode, collectorNumber } = readManualIdentity(payload);
  if (!setCode || !collectorNumber) {
    sendJson(res, 400, { error: "Enter the set code and collector number" });
    return;
  }

  try {
    const identified = await lookupManualIdentity(setCode, collectorNumber);
    if (identified.matchStatus !== "matched") {
      sendJson(res, 404, { error: "Could not find this card in the catalog" });
      return;
    }

    const now = new Date().toISOString();
    const id = await withRecords(async () => {
      const records = readRecords();
      const card = {
        id: crypto.randomUUID(),
        photo: "",
        originalName: "",
        createdAt: now,
        updatedAt: now,
        ...emptyCardFields(),
        ...identified,
        quantity: 1,
      };
      records.push(card);
      writeRecords(records);
      return card.id;
    });

    const merged = await mergeIdentifiedDuplicate(id);
    const card = merged ? await cardAfterEvolutionPairs(merged) : null;
    if (!card) {
      sendJson(res, 500, { error: "Could not add the card" });
      return;
    }
    sendJson(res, 201, { card: publicCard(card), merged: card.id !== id });
  } catch (_err) {
    sendJson(res, 500, { error: "Could not add the card" });
  }
}

async function handlePatch(req, res, id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    sendJson(res, 400, { error: "Invalid card id" });
    return;
  }

  let payload;
  try {
    const raw = await readBody(req, MAX_JSON_BYTES);
    payload = JSON.parse(raw.toString("utf8") || "{}");
  } catch (_err) {
    sendJson(res, 400, { error: "Invalid card data" });
    return;
  }

  try {
    const records = readRecords();
    const index = records.findIndex((item) => item.id === id);
    if (index === -1) {
      sendJson(res, 404, { error: "Card not found" });
      return;
    }
    const current = JSON.parse(JSON.stringify(records[index]));
    const submittedName = Object.prototype.hasOwnProperty.call(payload, "name") ? sanitizeText(payload.name, 200) : "";
    const knownNames = [current.name, current.nameEn, current.nameZh, current.nameRu].filter(Boolean);
    const identityChanged =
      (Object.prototype.hasOwnProperty.call(payload, "name") && !knownNames.includes(submittedName)) ||
      (Object.prototype.hasOwnProperty.call(payload, "setCode") && sanitizeText(payload.setCode, 40) !== (current.setCode || "")) ||
      (Object.prototype.hasOwnProperty.call(payload, "collectorNumber") &&
        sanitizeText(payload.collectorNumber, 40) !== (current.collectorNumber || ""));

    if (Object.prototype.hasOwnProperty.call(payload, "name") && !knownNames.includes(submittedName)) {
      current.name = submittedName;
    }
    if (Object.prototype.hasOwnProperty.call(payload, "setCode")) current.setCode = sanitizeText(payload.setCode, 40);
    if (Object.prototype.hasOwnProperty.call(payload, "collectorNumber")) {
      current.collectorNumber = sanitizeText(payload.collectorNumber, 40);
    }
    if (Object.prototype.hasOwnProperty.call(payload, "quantity")) current.quantity = parseQuantity(payload.quantity);

    if (identityChanged) {
      current.price = "";
      current.priceCurrency = "";
      current.priceSource = "";
      current.priceDate = "";
      current.priceChecked = "";
      current.priceUrl = "";
      current.catalogId = "";
      current.catalogImage = "";
      current.nameZh = "";
      current.nameEn = "";
      current.setName = "";
      current.setNameZh = "";
      current.setNameEn = "";
      current.hp = "";
      current.types = "";
      current.rarity = "";
      current.artist = "";
      current.regulationMark = "";
      current.supertype = "";
      catalog.clearGameParameters(current);
      current.candidates = [];
      try {
        if (!current.name) current.name = "";
        await catalog.lookupManual(current);
        if (current.matchStatus !== "matched") {
          current.matchStatus = current.setCode && current.collectorNumber ? "unmatched" : current.matchStatus || "unmatched";
          if (!current.matchNote) current.matchNote = "Card saved. The catalog match is not confirmed.";
        }
      } catch (err) {
        current.matchStatus = "unmatched";
        current.matchNote = err.message || "Could not check the card in the catalog";
      }
    }

    current.updatedAt = new Date().toISOString();
    const saved = await withRecords(async () => {
      const latest = readRecords();
      const latestIndex = latest.findIndex((item) => item.id === id);
      if (latestIndex === -1) return null;
      const existing = latest[latestIndex];
      current.id = existing.id;
      current.photo = existing.photo;
      current.originalName = existing.originalName;
      current.createdAt = existing.createdAt;
      latest[latestIndex] = current;
      writeRecords(latest);
      return { card: current, shouldMerge: identityChanged && current.matchStatus === "matched" };
    });

    if (!saved) {
      sendJson(res, 404, { error: "Card not found" });
      return;
    }
    const merged = saved.shouldMerge ? (await mergeIdentifiedDuplicate(saved.card.id)) || saved.card : saved.card;
    const card = await cardAfterEvolutionPairs(merged);
    sendJson(res, 200, { card: publicCard(card), merged: card.id !== saved.card.id });
  } catch (_err) {
    sendJson(res, 500, { error: "Could not save the card" });
  }
}

async function handleConfirm(req, res, id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    sendJson(res, 400, { error: "Invalid card id" });
    return;
  }

  let payload;
  try {
    const raw = await readBody(req, MAX_JSON_BYTES);
    payload = JSON.parse(raw.toString("utf8") || "{}");
  } catch (_err) {
    sendJson(res, 400, { error: "Invalid confirmation data" });
    return;
  }

  const catalogId = sanitizeText(payload.catalogId, 80);
  if (!catalogId) {
    sendJson(res, 400, { error: "Choose a card from the catalog" });
    return;
  }

  try {
    const records = readRecords();
    const index = records.findIndex((item) => item.id === id);
    if (index === -1) {
      sendJson(res, 404, { error: "Card not found" });
      return;
    }
    const working = JSON.parse(JSON.stringify(records[index]));
    await catalog.confirmCandidate(working, catalogId);
    const card = await withRecords(async () => {
      const latest = readRecords();
      const latestIndex = latest.findIndex((item) => item.id === id);
      if (latestIndex === -1) return null;
      const current = latest[latestIndex];
      working.id = current.id;
      working.photo = current.photo;
      working.originalName = current.originalName;
      working.createdAt = current.createdAt;
      working.quantity = current.quantity;
      working.updatedAt = new Date().toISOString();
      latest[latestIndex] = working;
      writeRecords(latest);
      return working;
    });
    if (!card) {
      sendJson(res, 404, { error: "Card not found" });
      return;
    }
    const merged = await mergeIdentifiedDuplicate(card.id);
    const saved = await cardAfterEvolutionPairs(merged || card);
    sendJson(res, 200, { card: publicCard(saved) });
  } catch (err) {
    sendJson(res, err.status || 500, { error: err.message || "Could not confirm the card" });
  }
}

async function handlePriceLookup(res, id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    sendJson(res, 400, { error: "Invalid card id" });
    return;
  }

  try {
    const card = readRecords().find((item) => item.id === id);
    if (!card) {
      sendJson(res, 404, { error: "Card not found" });
      return;
    }
    if (card.matchStatus !== "matched" || !card.setCode || !card.collectorNumber) {
      sendJson(res, 400, { error: "Price lookup is only available for an identified card" });
      return;
    }

    const quote = await catalog.lookupPrice(card);
    const checkedAt = new Date().toISOString();
    if (!quote || !quote.found) {
      let currentCard = card;
      if (quote && quote.checked) {
        const checked = await withRecords(async () => {
          const records = readRecords();
          const current = records.find((item) => item.id === id);
          if (!current) return null;
          current.priceChecked = checkedAt;
          current.updatedAt = checkedAt;
          writeRecords(records);
          return current;
        });
        if (checked) currentCard = checked;
      }
      sendJson(res, 200, { found: false, card: publicCard(currentCard), message: "No price found" });
      return;
    }

    const saved = await withRecords(async () => {
      const records = readRecords();
      const current = records.find((item) => item.id === id);
      if (!current) return null;
      current.price = quote.price;
      current.priceCurrency = quote.currency;
      current.priceSource = quote.source;
      current.priceDate = quote.date;
      current.priceChecked = checkedAt;
      current.priceUrl = quote.url || "";
      current.updatedAt = checkedAt;
      writeRecords(records);
      return current;
    });
    if (!saved) {
      sendJson(res, 404, { error: "Card not found" });
      return;
    }
    sendJson(res, 200, { found: true, card: publicCard(saved) });
  } catch (_err) {
    sendJson(res, 500, { error: "Could not look up the price" });
  }
}

async function handleEvolutionPairs(res) {
  try {
    const pairCount = await saveEvolutionPairs();
    sendJson(res, 200, { pairCount });
  } catch (_err) {
    sendJson(res, 500, { error: "Could not find evolution pairs" });
  }
}

async function handleDelete(res, id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    sendJson(res, 400, { error: "Invalid card id" });
    return;
  }

  await withRecords(async () => {
    const records = readRecords();
    const index = records.findIndex((card) => card.id === id);
    if (index === -1) {
      sendJson(res, 404, { error: "Card not found" });
      return;
    }

    const [removed] = records.splice(index, 1);
    refreshEvolutionPairs(records);
    writeRecords(records);

    if (removed && isSafePhotoName(removed.photo)) {
      const photoPath = path.resolve(path.join(PHOTOS_DIR, removed.photo));
      if (photoPath.startsWith(path.resolve(PHOTOS_DIR) + path.sep)) {
        fs.rmSync(photoPath, { force: true });
      }
    }

    if (removed && removed.catalogImage && isSafePhotoName(removed.catalogImage)) {
      const stillUsed = records.some((card) => card.catalogImage === removed.catalogImage);
      if (!stillUsed) {
        const imagePath = path.resolve(catalog.imagePath(removed.catalogImage));
        if (imagePath.startsWith(path.resolve(catalog.imagesDir) + path.sep)) {
          fs.rmSync(imagePath, { force: true });
        }
      }
    }

    sendJson(res, 200, { ok: true, id });
  }).catch(() => {
    if (!res.headersSent) sendJson(res, 500, { error: "Could not delete the card" });
  });
}

ensureStorage();

async function handleRequest(req, res) {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`);
    const pathname = decodeURIComponent(url.pathname);

    if (req.method === "GET" && pathname === "/api/cards") {
      const cards = readRecords()
        .slice()
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      sendJson(res, 200, { cards: cards.map(publicCard) });
      return;
    }

    if (req.method === "GET" && pathname === "/api/archive") {
      handleArchive(res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/evolution-pairs") {
      await handleEvolutionPairs(res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/catalog/lookup") {
      await handleCatalogLookup(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/cards") {
      await handleUpload(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/cards/manual") {
      await handleManualAdd(req, res);
      return;
    }

    const confirmMatch = /^\/api\/cards\/([^/]+)\/confirm$/.exec(pathname);
    if (req.method === "POST" && confirmMatch) {
      await handleConfirm(req, res, confirmMatch[1]);
      return;
    }

    const priceMatch = /^\/api\/cards\/([^/]+)\/price$/.exec(pathname);
    if (req.method === "POST" && priceMatch) {
      await handlePriceLookup(res, priceMatch[1]);
      return;
    }

    const patchMatch = /^\/api\/cards\/([^/]+)$/.exec(pathname);
    if (req.method === "PATCH" && patchMatch) {
      await handlePatch(req, res, patchMatch[1]);
      return;
    }
    if (req.method === "DELETE" && patchMatch) {
      await handleDelete(res, patchMatch[1]);
      return;
    }

    const photoMatch = /^\/photos\/([^/]+)$/.exec(pathname);
    if (req.method === "GET" && photoMatch) {
      serveNamedFile(res, PHOTOS_DIR, photoMatch[1], "Photo not found");
      return;
    }

    const catalogImageMatch = /^\/catalog-images\/([^/]+)$/.exec(pathname);
    if (req.method === "GET" && catalogImageMatch) {
      serveNamedFile(res, catalog.imagesDir, catalogImageMatch[1], "Catalog image not found");
      return;
    }

    if (req.method === "GET" && (pathname === "/" || pathname === "/index.html")) {
      serveStatic(res, path.join(PUBLIC_DIR, "index.html"));
      return;
    }

    if (req.method === "GET") {
      serveStatic(res, path.join(PUBLIC_DIR, pathname.replace(/^\/+/, "")));
      return;
    }

    sendText(res, 405, "Method not allowed");
  } catch (_err) {
    if (!res.headersSent) sendJson(res, 500, { error: "Internal server error" });
  }
}

function catalogUrl() {
  return `http://127.0.0.1:${PORT}`;
}

async function alreadyServingCatalog() {
  try {
    const response = await fetch(catalogUrl(), { signal: AbortSignal.timeout(1500) });
    const text = await response.text();
    return response.ok && text.includes("Pokémon TCG Collection");
  } catch (_err) {
    return false;
  }
}

function listenOn(host) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(handleRequest);
    server.on("error", reject);
    server.listen({ port: PORT, host, ipv6Only: host === "::1", exclusive: true }, () => resolve(server));
  });
}

async function start() {
  const servers = [];
  for (const host of HOSTS) {
    try {
      servers.push(await listenOn(host));
    } catch (err) {
      if (servers.length === 0 && err.code === "EADDRINUSE" && (await alreadyServingCatalog())) {
        console.log(`Collection already running: ${catalogUrl()}`);
        console.log("Open this address in the browser. You do not need to start the server again.");
        process.exit(0);
      }
      if (host === "::1" && (err.code === "EADDRNOTAVAIL" || err.code === "EAFNOSUPPORT" || err.code === "EADDRINUSE")) {
        console.error(`Could not open [::1]:${PORT}: ${err.message}`);
        continue;
      }
      if (servers.length === 0) {
        console.error(`Could not open ${host}:${PORT}: ${err.message}`);
        process.exit(1);
      }
    }
  }

  if (servers.length === 0) {
    console.error(`Could not start the server on port ${PORT}`);
    process.exit(1);
  }

  console.log(`Pokémon TCG Collection: ${catalogUrl()}`);
  console.log(`You can also open: http://localhost:${PORT}`);
  console.log(`Photos: ${PHOTOS_DIR}`);
  console.log(`Records: ${RECORDS_FILE}`);

  backfillCollection().catch((err) => {
    console.error(`Could not fill the catalog: ${err.message}`);
  });
  applyEnglishNames().catch((err) => {
    console.error(`Could not show English names: ${err.message}`);
  });
}

start();
