"use strict";

const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { URL } = require("url");

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const PHOTOS_DIR = path.join(DATA_DIR, "photos");
const RECORDS_FILE = path.join(DATA_DIR, "collection.json");
const PUBLIC_DIR = path.join(ROOT, "public");

const PORT = Number(process.env.PORT) || 3851;
const HOSTS = process.env.HOST ? [process.env.HOST] : ["127.0.0.1", "::1"];
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 50;
const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;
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

function sanitizeText(value, maxLen) {
  if (value == null) return "";
  return String(value).trim().slice(0, maxLen);
}

function parseQuantity(value) {
  const n = Number.parseInt(String(value), 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, 9999);
}

function publicCard(card) {
  return {
    id: card.id,
    photoUrl: `/photos/${encodeURIComponent(card.photo)}`,
    name: card.name,
    setCode: card.setCode,
    collectorNumber: card.collectorNumber,
    quantity: card.quantity,
    originalName: card.originalName,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
}

function isSafePhotoName(name) {
  return typeof name === "string" && /^[a-zA-Z0-9._-]+$/.test(name);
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

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error("Слишком большой запрос"), { status: 413 }));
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
    sendText(res, 400, "Некорректный путь");
    return;
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    sendText(res, 404, "Не найдено");
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream" });
  fs.createReadStream(resolved).pipe(res);
}

function servePhoto(res, filename) {
  if (!isSafePhotoName(filename)) {
    sendText(res, 400, "Некорректное имя файла");
    return;
  }
  const resolved = path.resolve(path.join(PHOTOS_DIR, filename));
  if (!resolved.startsWith(path.resolve(PHOTOS_DIR) + path.sep)) {
    sendText(res, 400, "Некорректный путь");
    return;
  }
  if (!fs.existsSync(resolved)) {
    sendText(res, 404, "Фото не найдено");
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream" });
  fs.createReadStream(resolved).pipe(res);
}

async function handleUpload(req, res) {
  const contentType = req.headers["content-type"] || "";
  const boundary = getBoundary(contentType);
  if (!boundary) {
    sendJson(res, 400, { error: "Ожидалась загрузка файлов" });
    return;
  }

  let buffer;
  try {
    buffer = await readBody(req, MAX_UPLOAD_BYTES);
  } catch (err) {
    sendJson(res, err.status || 400, { error: err.message || "Не удалось прочитать загрузку" });
    return;
  }

  const files = parseMultipart(buffer, boundary).filter((part) => part.name === "photos" && part.filename);
  if (files.length === 0) {
    sendJson(res, 400, { error: "Выберите хотя бы одно фото" });
    return;
  }
  if (files.length > MAX_FILES) {
    sendJson(res, 400, { error: "Слишком много файлов за один раз (максимум 50)" });
    return;
  }

  const saved = [];
  try {
    for (const file of files) {
      if (!isAllowedImage(file)) {
        throw Object.assign(new Error("Можно загружать только изображения"), { status: 400 });
      }
      if (file.body.length > MAX_FILE_BYTES) {
        throw Object.assign(new Error("Файл слишком большой (максимум 25 МБ)"), { status: 400 });
      }
      const ext = extensionFor(file) || ".jpg";
      const filename = `${Date.now()}-${crypto.randomUUID()}${ext}`;
      fs.writeFileSync(path.join(PHOTOS_DIR, filename), file.body);
      saved.push({ filename, originalName: file.filename });
    }

    const now = new Date().toISOString();
    const records = readRecords();
    const created = saved.map((file) => {
      const card = {
        id: crypto.randomUUID(),
        photo: file.filename,
        name: "",
        setCode: "",
        collectorNumber: "",
        quantity: 1,
        originalName: file.originalName,
        createdAt: now,
        updatedAt: now,
      };
      records.push(card);
      return publicCard(card);
    });
    writeRecords(records);
    sendJson(res, 201, { cards: created });
  } catch (err) {
    for (const file of saved) {
      fs.rmSync(path.join(PHOTOS_DIR, file.filename), { force: true });
    }
    sendJson(res, err.status || 500, { error: err.message || "Не удалось сохранить фото" });
  }
}

async function handlePatch(req, res, id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    sendJson(res, 400, { error: "Некорректный идентификатор карты" });
    return;
  }

  let payload;
  try {
    const raw = await readBody(req, MAX_JSON_BYTES);
    payload = JSON.parse(raw.toString("utf8") || "{}");
  } catch (_err) {
    sendJson(res, 400, { error: "Некорректные данные карты" });
    return;
  }

  try {
    const records = readRecords();
    const index = records.findIndex((card) => card.id === id);
    if (index === -1) {
      sendJson(res, 404, { error: "Карта не найдена" });
      return;
    }
    const card = records[index];
    if (Object.prototype.hasOwnProperty.call(payload, "name")) card.name = sanitizeText(payload.name, 200);
    if (Object.prototype.hasOwnProperty.call(payload, "setCode")) card.setCode = sanitizeText(payload.setCode, 40);
    if (Object.prototype.hasOwnProperty.call(payload, "collectorNumber")) {
      card.collectorNumber = sanitizeText(payload.collectorNumber, 40);
    }
    if (Object.prototype.hasOwnProperty.call(payload, "quantity")) card.quantity = parseQuantity(payload.quantity);
    card.updatedAt = new Date().toISOString();
    records[index] = card;
    writeRecords(records);
    sendJson(res, 200, { card: publicCard(card) });
  } catch (_err) {
    sendJson(res, 500, { error: "Не удалось сохранить карту" });
  }
}

function handleDelete(res, id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    sendJson(res, 400, { error: "Некорректный идентификатор карты" });
    return;
  }

  try {
    const records = readRecords();
    const index = records.findIndex((card) => card.id === id);
    if (index === -1) {
      sendJson(res, 404, { error: "Карта не найдена" });
      return;
    }

    const [removed] = records.splice(index, 1);
    writeRecords(records);

    if (removed && isSafePhotoName(removed.photo)) {
      const photoPath = path.resolve(path.join(PHOTOS_DIR, removed.photo));
      if (photoPath.startsWith(path.resolve(PHOTOS_DIR) + path.sep)) {
        fs.rmSync(photoPath, { force: true });
      }
    }

    sendJson(res, 200, { ok: true, id });
  } catch (_err) {
    sendJson(res, 500, { error: "Не удалось удалить карту" });
  }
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

    if (req.method === "POST" && pathname === "/api/cards") {
      await handleUpload(req, res);
      return;
    }

    const patchMatch = /^\/api\/cards\/([^/]+)$/.exec(pathname);
    if (req.method === "PATCH" && patchMatch) {
      await handlePatch(req, res, patchMatch[1]);
      return;
    }
    if (req.method === "DELETE" && patchMatch) {
      handleDelete(res, patchMatch[1]);
      return;
    }

    const photoMatch = /^\/photos\/([^/]+)$/.exec(pathname);
    if (req.method === "GET" && photoMatch) {
      servePhoto(res, photoMatch[1]);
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

    sendText(res, 405, "Метод не поддерживается");
  } catch (_err) {
    if (!res.headersSent) sendJson(res, 500, { error: "Внутренняя ошибка сервера" });
  }
}

function catalogUrl() {
  return `http://127.0.0.1:${PORT}`;
}

async function alreadyServingCatalog() {
  try {
    const response = await fetch(catalogUrl(), { signal: AbortSignal.timeout(1500) });
    const text = await response.text();
    return response.ok && text.includes("Коллекция Pokémon TCG");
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
        console.log(`Коллекция уже запущена: ${catalogUrl()}`);
        console.log("Откройте этот адрес в браузере. Повторно запускать сервер не нужно.");
        process.exit(0);
      }
      if (host === "::1" && (err.code === "EADDRNOTAVAIL" || err.code === "EAFNOSUPPORT" || err.code === "EADDRINUSE")) {
        console.error(`Не удалось открыть [::1]:${PORT}: ${err.message}`);
        continue;
      }
      if (servers.length === 0) {
        console.error(`Не удалось открыть ${host}:${PORT}: ${err.message}`);
        process.exit(1);
      }
    }
  }

  if (servers.length === 0) {
    console.error(`Не удалось запустить сервер на порту ${PORT}`);
    process.exit(1);
  }

  console.log(`Коллекция Pokémon TCG: ${catalogUrl()}`);
  console.log(`Также можно открыть: http://localhost:${PORT}`);
  console.log(`Фото: ${PHOTOS_DIR}`);
  console.log(`Записи: ${RECORDS_FILE}`);
}

start();
