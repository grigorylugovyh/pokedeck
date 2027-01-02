"use strict";

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const CATALOG = "zh-cn";
const API_BASE = "https://api.carddex.dev";
const CORPUS_BASE = "https://pokemon.cardcorpus.com/v1";
const SETS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MINUTE_LIMIT = 28;
const TRANSLATION_VERSION = 5;
const RUSSIAN_SPECIES = {
  Torchic: "Торчик",
  Minun: "Майнун",
  Plusle: "Пласл",
  Hoothoot: "Хутхут",
  Snom: "Сном",
  Beldum: "Белдам",
  Turtwig: "Тортвиг",
  Grotle: "Гротл",
  Carvanha: "Карванья",
  Sharpedo: "Шарпедо",
};

const STOP_NAMES = new Set([
  "基础",
  "特性",
  "抗性",
  "弱点",
  "撤退",
  "物品",
  "训练家",
  "支援者",
  "竞技场",
  "宝可梦",
  "进化",
  "一阶进化",
  "二阶进化",
  "1阶进化",
  "2阶进化",
  "1阶价进化",
]);

function createCatalog(options) {
  const dataDir = options.dataDir;
  const cacheDir = path.join(dataDir, "cache");
  const setsFile = path.join(cacheDir, "sets-zh-cn.json");
  const cardsDir = path.join(cacheDir, "cards");
  const corpusSetsFile = path.join(cacheDir, "cardcorpus-sets-zh-hans.json");
  const corpusTextDir = path.join(cacheDir, "cardcorpus-text");
  const translationFile = path.join(cacheDir, "translations-multi.json");
  const oldTranslationFile = path.join(cacheDir, "translations-zh-ru.json");
  const oldEnglishTranslationFile = path.join(cacheDir, "translations-zh-en.json");
  const imagesDir = path.join(dataDir, "catalog-images");
  const workerPath = options.workerPath;
  const pythonBin = options.pythonBin || resolvePython();

  let setsCache = null;
  let corpusSetsCache = null;
  const corpusTextCache = new Map();
  let translationCache = null;
  let worker = null;
  let workerReady = null;
  let workerBuffer = "";
  const workerWaiters = [];
  const requestTimes = [];
  let apiChain = Promise.resolve();

  function ensureDirs() {
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.mkdirSync(cardsDir, { recursive: true });
    fs.mkdirSync(corpusTextDir, { recursive: true });
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  function resolvePython() {
    const local = process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, "Programs", "Python", "Python313", "python.exe")
      : "";
    if (process.env.POKEDECK_PYTHON && fs.existsSync(process.env.POKEDECK_PYTHON)) {
      return process.env.POKEDECK_PYTHON;
    }
    if (local && fs.existsSync(local)) return local;
    return "python";
  }

  function setCodeFromId(setId) {
    return String(setId || "").replace(/^zh-cn-/, "");
  }

  function looksLatinName(value) {
    const text = String(value || "").trim();
    return Boolean(text) && !/[\u4e00-\u9fff]/.test(text);
  }

  function englishSetName(row) {
    if (!row) return "";
    const candidates = [row.name_en, row.nameEn, row.english_name, row.localized_name];
    if (Array.isArray(row.translations)) {
      for (const item of row.translations) {
        if (!item) continue;
        if (typeof item === "string") candidates.push(item);
        else candidates.push(item.en, item.name_en, item.name);
      }
    }
    for (const value of candidates) {
      if (looksLatinName(value)) return String(value).trim();
    }
    return "";
  }

  function applyEnglishDisplay(record, sets) {
    const chineseName = record.nameZh || (!looksLatinName(record.name) ? record.name : "") || "";
    if (chineseName) record.nameZh = chineseName;
    if (record.nameEn) record.name = record.nameEn;
    else if (chineseName) record.name = chineseName;

    const set = (sets || []).find((item) => item.code === record.setCode || item.id === `zh-cn-${record.setCode}`);
    const chineseSet = record.setNameZh || record.setName || (set && set.name) || "";
    if (chineseSet) record.setNameZh = chineseSet;
    const englishSet = (set && set.nameEn) || record.setNameEn || "";
    record.setNameEn = englishSet;
    record.setName = englishSet || chineseSet;
    return record;
  }

  function padNumber(value) {
    const digits = String(value || "").replace(/\D/g, "");
    if (!digits) return "";
    return digits.padStart(3, "0");
  }

  function normalizeText(value) {
    return String(value || "")
      .replace(/\s+/g, "")
      .replace(/[|｜]/g, "")
      .toLowerCase();
  }

  function levenshtein(a, b) {
    const s = String(a);
    const t = String(b);
    const rows = Array.from({ length: s.length + 1 }, () => new Array(t.length + 1).fill(0));
    for (let i = 0; i <= s.length; i += 1) rows[i][0] = i;
    for (let j = 0; j <= t.length; j += 1) rows[0][j] = j;
    for (let i = 1; i <= s.length; i += 1) {
      for (let j = 1; j <= t.length; j += 1) {
        const cost = s[i - 1] === t[j - 1] ? 0 : 1;
        rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      }
    }
    return rows[s.length][t.length];
  }

  function confuse(code) {
    return String(code || "")
      .toUpperCase()
      .replace(/Т/g, "T")
      .replace(/О/g, "O")
      .replace(/[IL]/g, "1")
      .replace(/T/g, "7")
      .replace(/B/g, "6")
      .replace(/S/g, "5")
      .replace(/O/g, "0");
  }

  async function waitForRateLimit() {
    const now = Date.now();
    while (requestTimes.length && now - requestTimes[0] > 60_000) requestTimes.shift();
    if (requestTimes.length >= MINUTE_LIMIT) {
      const waitMs = 60_000 - (now - requestTimes[0]) + 50;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      return waitForRateLimit();
    }
    requestTimes.push(Date.now());
  }

  function catalogRequestError(response, bodyText) {
    const dailyRemaining = response.headers.get("X-RateLimit-Daily-Remaining");
    const daily =
      response.status === 429 &&
      (dailyRemaining === "0" || /daily request limit/i.test(String(bodyText || "")));
    const error = new Error(
      daily || response.status === 429
        ? "The request limit has been exceeded"
        : "The catalog service is unavailable"
    );
    error.status = response.status === 429 ? 429 : 502;
    error.catalog = true;
    return error;
  }

  function isCatalogRequestError(err) {
    return Boolean(err && err.catalog);
  }

  async function apiGet(pathname) {
    const run = apiChain.then(async () => {
      await waitForRateLimit();
      const response = await fetch(`${API_BASE}${pathname}`, {
        headers: { Accept: "application/json", "User-Agent": "pokedeck-local" },
        signal: AbortSignal.timeout(20000),
      });
      if (response.status === 404) return null;
      if (!response.ok) {
        const bodyText = await response.text();
        throw catalogRequestError(response, bodyText);
      }
      return response.json();
    });
    apiChain = run.catch(() => {});
    return run;
  }

  async function loadSets() {
    ensureDirs();
    if (setsCache && Date.now() - setsCache.savedAt < SETS_TTL_MS) return setsCache.sets;
    if (fs.existsSync(setsFile)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(setsFile, "utf8"));
        if (
          parsed &&
          Array.isArray(parsed.sets) &&
          Date.now() - parsed.savedAt < SETS_TTL_MS &&
          parsed.sets.every((set) => Object.prototype.hasOwnProperty.call(set, "nameEn"))
        ) {
          setsCache = parsed;
          return parsed.sets;
        }
      } catch (_err) {
        // Refresh a broken cache from CardDex.
      }
    }
    const payload = await apiGet(`/v1/sets?catalog=${CATALOG}`);
    const rows = Array.isArray(payload && payload.data) ? payload.data : [];
    const sets = rows.map((row) => ({
      id: row.id,
      name: row.name || "",
      nameEn: englishSetName(row),
      code: setCodeFromId(row.id),
      officialCards: row.official_cards == null ? null : Number(row.official_cards),
    }));
    setsCache = { savedAt: Date.now(), sets };
    fs.writeFileSync(setsFile, `${JSON.stringify(setsCache, null, 2)}\n`, "utf8");
    return sets;
  }

  function cardCachePath(id) {
    return path.join(cardsDir, `${id}.json`);
  }

  async function getCard(id) {
    if (!id) return null;
    ensureDirs();
    const cached = cardCachePath(id);
    if (fs.existsSync(cached)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(cached, "utf8"));
        if (parsed && parsed.id && (parsed.catalog !== "zh-cn" || Object.prototype.hasOwnProperty.call(parsed, "english_id"))) {
          return parsed;
        }
      } catch (_err) {
        // Fetch again if the cache file is unreadable.
      }
    }
    const payload = await apiGet(`/v1/cards/${encodeURIComponent(id)}`);
    const card = payload && (payload.data || payload);
    if (!card || !card.id) return null;
    fs.writeFileSync(cached, `${JSON.stringify(card, null, 2)}\n`, "utf8");
    return card;
  }

  async function corpusGet(pathname) {
    const response = await fetch(`${CORPUS_BASE}${pathname}`, {
      headers: { Accept: "application/json", "User-Agent": "pokedeck-local" },
      signal: AbortSignal.timeout(30000),
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error("The catalog service is unavailable");
    return response.json();
  }

  function corpusCacheName(setId) {
    return String(setId || "").replace(/[^a-zA-Z0-9._-]+/g, "_");
  }

  function readFreshJson(file) {
    if (!fs.existsSync(file)) return null;
    try {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      if (parsed && Date.now() - parsed.savedAt < SETS_TTL_MS) return parsed;
    } catch (_err) {
      return null;
    }
    return null;
  }

  async function loadCorpusSets() {
    ensureDirs();
    if (corpusSetsCache && Date.now() - corpusSetsCache.savedAt < SETS_TTL_MS) return corpusSetsCache.sets;
    const cached = readFreshJson(corpusSetsFile);
    if (cached && Array.isArray(cached.sets)) {
      corpusSetsCache = cached;
      return cached.sets;
    }
    const payload = await corpusGet("/sets/zh-hans.json");
    const rows = Array.isArray(payload && payload.sets) ? payload.sets : [];
    const sets = rows
      .map((row) => ({
        id: row.id || "",
        code: String(row.printedCode || row.code || "").trim(),
        name: row.name || "",
      }))
      .filter((row) => row.id && row.code);
    corpusSetsCache = { savedAt: Date.now(), sets };
    fs.writeFileSync(corpusSetsFile, `${JSON.stringify(corpusSetsCache, null, 2)}\n`, "utf8");
    return sets;
  }

  async function loadCorpusText(setId) {
    if (!setId) return null;
    ensureDirs();
    if (corpusTextCache.has(setId)) return corpusTextCache.get(setId);
    const file = path.join(corpusTextDir, `${corpusCacheName(setId)}.json`);
    const cached = readFreshJson(file);
    if (cached && cached.payload) {
      corpusTextCache.set(setId, cached.payload);
      return cached.payload;
    }
    const payload = await corpusGet(`/text/${setId}.json`);
    if (!payload) return null;
    fs.writeFileSync(file, `${JSON.stringify({ savedAt: Date.now(), payload }, null, 2)}\n`, "utf8");
    corpusTextCache.set(setId, payload);
    return payload;
  }

  function formatMatchups(rows) {
    if (!Array.isArray(rows) || !rows.length) return "";
    return rows
      .map((row) => [row && row.type, row && row.value].filter(Boolean).join(" "))
      .filter(Boolean)
      .join(", ");
  }

  function normalizeAttacks(rows) {
    if (!Array.isArray(rows)) return [];
    return rows
      .filter((row) => row && (row.name || row.damage || row.text || (Array.isArray(row.cost) && row.cost.length)))
      .map((row) => ({
        name: row.name || "",
        cost: Array.isArray(row.cost) ? row.cost.filter(Boolean) : [],
        damage: row.damage == null ? "" : String(row.damage),
        text: row.text || "",
      }));
  }

  function normalizeAbilities(rows) {
    if (!Array.isArray(rows)) return [];
    return rows
      .filter((row) => row && (row.name || row.text))
      .map((row) => ({
        label: row.label || "",
        name: row.name || "",
        text: row.text || "",
      }));
  }

  function clearGameParameters(record) {
    record.stage = "";
    record.subtype = "";
    record.evolvesFrom = "";
    record.weakness = "";
    record.resistance = "";
    record.retreatCost = "";
    record.attacks = [];
    record.abilities = [];
    record.rulesText = "";
    record.paramsSource = "";
    record.paramsChecked = "";
    record.nameRu = "";
    record.evolvesFromEn = "";
    record.rulesTextEn = "";
    record.evolvesFromRu = "";
    record.rulesTextRu = "";
    record.translationSource = "";
    record.translationMachine = false;
    record.translationMachineRu = false;
    record.translationFailed = [];
    record.translationVersion = 0;
  }

  function hasChinese(value) {
    return /[\u4e00-\u9fff]/.test(String(value || ""));
  }

  function usableEnglish(chinese, english) {
    const source = String(chinese || "").trim();
    const translated = String(english || "").trim();
    return Boolean(source && translated && translated !== source && !hasChinese(translated));
  }

  function usableRussian(chinese, russian) {
    const source = String(chinese || "").trim();
    const translated = String(russian || "").trim();
    return Boolean(source && translated && translated !== source && /[А-Яа-яЁё]/.test(translated) && !hasChinese(translated));
  }

  function decodeTranslation(text) {
    return String(text || "")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&#(\d+);/g, (_match, code) => String.fromCharCode(Number(code)));
  }

  function snapshotTranslations(record) {
    return {
      translationVersion: Number(record.translationVersion) || 0,
      evolvesFrom: record.evolvesFrom || "",
      nameRu: record.nameRu || "",
      evolvesFromEn: record.evolvesFromEn || "",
      evolvesFromRu: record.evolvesFromRu || "",
      rulesText: record.rulesText || "",
      rulesTextEn: record.rulesTextEn || "",
      rulesTextRu: record.rulesTextRu || "",
      translationMachine: Boolean(record.translationMachine),
      translationMachineRu: Boolean(record.translationMachineRu),
      attacks: Array.isArray(record.attacks)
        ? record.attacks.map((attack) => ({
            name: attack.name || "",
            text: attack.text || "",
            nameEn: attack.nameEn || "",
            textEn: attack.textEn || "",
            nameRu: attack.nameRu || "",
            textRu: attack.textRu || "",
          }))
        : [],
      abilities: Array.isArray(record.abilities)
        ? record.abilities.map((ability) => ({
            label: ability.label || "",
            name: ability.name || "",
            text: ability.text || "",
            labelEn: ability.labelEn || "",
            nameEn: ability.nameEn || "",
            textEn: ability.textEn || "",
            labelRu: ability.labelRu || "",
            nameRu: ability.nameRu || "",
            textRu: ability.textRu || "",
          }))
        : [],
    };
  }

  function restoreTranslations(record, saved) {
    if (!record || !saved || saved.translationVersion !== TRANSLATION_VERSION) return;
    record.translationVersion = TRANSLATION_VERSION;
    if (saved.nameRu) record.nameRu = saved.nameRu;
    if (record.evolvesFrom && record.evolvesFrom === saved.evolvesFrom && usableEnglish(saved.evolvesFrom, saved.evolvesFromEn)) {
      record.evolvesFromEn = saved.evolvesFromEn;
    }
    if (record.evolvesFrom && record.evolvesFrom === saved.evolvesFrom && usableRussian(saved.evolvesFrom, saved.evolvesFromRu)) {
      record.evolvesFromRu = saved.evolvesFromRu;
    }
    if (record.rulesText && record.rulesText === saved.rulesText && usableEnglish(saved.rulesText, saved.rulesTextEn)) {
      record.rulesTextEn = saved.rulesTextEn;
    }
    if (record.rulesText && record.rulesText === saved.rulesText && usableRussian(saved.rulesText, saved.rulesTextRu)) {
      record.rulesTextRu = saved.rulesTextRu;
    }
    const attacks = Array.isArray(record.attacks) ? record.attacks : [];
    for (const attack of attacks) {
      const previous = saved.attacks.find((row) => row.name === attack.name && row.text === attack.text);
      if (!previous) continue;
      if (usableEnglish(attack.name, previous.nameEn)) attack.nameEn = previous.nameEn;
      if (usableEnglish(attack.text, previous.textEn)) attack.textEn = previous.textEn;
      if (usableRussian(attack.name, previous.nameRu)) attack.nameRu = previous.nameRu;
      if (usableRussian(attack.text, previous.textRu)) attack.textRu = previous.textRu;
    }
    const abilities = Array.isArray(record.abilities) ? record.abilities : [];
    for (const ability of abilities) {
      const previous = saved.abilities.find(
        (row) => row.label === ability.label && row.name === ability.name && row.text === ability.text
      );
      if (!previous) continue;
      if (usableEnglish(ability.label, previous.labelEn)) ability.labelEn = previous.labelEn;
      if (usableEnglish(ability.name, previous.nameEn)) ability.nameEn = previous.nameEn;
      if (usableEnglish(ability.text, previous.textEn)) ability.textEn = previous.textEn;
      if (usableRussian(ability.label, previous.labelRu)) ability.labelRu = previous.labelRu;
      if (usableRussian(ability.name, previous.nameRu)) ability.nameRu = previous.nameRu;
      if (usableRussian(ability.text, previous.textRu)) ability.textRu = previous.textRu;
    }
    record.translationMachine = Boolean(saved.translationMachine);
    record.translationMachineRu = Boolean(saved.translationMachineRu);
  }

  function loadTranslationCache() {
    if (translationCache) return translationCache;
    ensureDirs();
    if (fs.existsSync(oldTranslationFile)) fs.rmSync(oldTranslationFile, { force: true });
    if (fs.existsSync(oldEnglishTranslationFile)) fs.rmSync(oldEnglishTranslationFile, { force: true });
    if (!fs.existsSync(translationFile)) {
      translationCache = { version: TRANSLATION_VERSION, entries: {} };
      return translationCache;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(translationFile, "utf8"));
      if (parsed && parsed.version === TRANSLATION_VERSION && parsed.entries && typeof parsed.entries === "object") {
        translationCache = parsed;
      } else {
        translationCache = { version: TRANSLATION_VERSION, entries: {} };
      }
    } catch (_err) {
      translationCache = { version: TRANSLATION_VERSION, entries: {} };
    }
    return translationCache;
  }

  function saveTranslationCache() {
    ensureDirs();
    fs.writeFileSync(translationFile, `${JSON.stringify(translationCache || {}, null, 2)}\n`, "utf8");
  }

  function normalizeCost(cost) {
    return (Array.isArray(cost) ? cost : [])
      .map((item) => String(item || "").trim().toLowerCase())
      .filter(Boolean)
      .join("|");
  }

  function sameAttack(chineseAttack, englishAttack) {
    if (!chineseAttack || !englishAttack) return false;
    return (
      normalizeCost(chineseAttack.cost) === normalizeCost(englishAttack.cost) &&
      String(chineseAttack.damage || "") === String(englishAttack.damage || "")
    );
  }

  function englishRules(twin) {
    if (!twin) return "";
    if (Array.isArray(twin.rules)) return twin.rules.map((line) => String(line || "").trim()).filter(Boolean).join("\n");
    return String(twin.rules || "").trim();
  }

  async function loadEnglishTwin(record) {
    if (!record || !record.catalogId) return null;
    try {
      const chineseCard = await getCard(record.catalogId);
      const englishId = chineseCard && chineseCard.english_id;
      if (!englishId) return null;
      const twin = await getCard(englishId);
      if (!twin || !twin.name) return null;
      if (record.nameEn && twin.name !== record.nameEn) return null;
      return twin;
    } catch (err) {
      if (isCatalogRequestError(err)) throw err;
      return null;
    }
  }

  async function translateWithGoogle(source, from, to) {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(from)}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(source)}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "pokedeck-local" },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return "";
    const payload = await response.json();
    if (!Array.isArray(payload) || !Array.isArray(payload[0])) return "";
    return decodeTranslation(payload[0].map((row) => (row && row[0]) || "").join("")).trim();
  }

  function preservesCoinTerms(source, translated, to) {
    const original = String(source || "");
    const result = String(translated || "");
    const heads = to === "ru" ? /ор[её]л/i : /\bheads\b/i;
    const tails = to === "ru" ? /решк/i : /\btails\b/i;
    if ((/\bheads\b/i.test(original) || /正面/.test(original)) && !heads.test(result)) return false;
    if ((/\btails\b/i.test(original) || /反面/.test(original)) && !tails.test(result)) return false;
    return true;
  }

  function usableTranslation(source, translated, to) {
    const text = String(translated || "").trim();
    if (!text || text === source || hasChinese(text) || /MYMEMORY WARNING/i.test(text)) return false;
    if (to === "ru" && !/[А-Яа-яЁё]/.test(text)) return false;
    return preservesCoinTerms(source, text, to);
  }

  function catalogEnglish(value) {
    const text = String(value || "").trim();
    return text && !hasChinese(text) ? text : "";
  }

  async function translateWithMyMemory(source, from, to) {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(source)}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "pokedeck-local" },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return "";
    const payload = await response.json();
    if (Number(payload.responseStatus) !== 200) return "";
    return decodeTranslation((payload.responseData && payload.responseData.translatedText) || "").trim();
  }

  async function translateTo(text, from, to, prefer) {
    const source = String(text || "").trim();
    if (!source) return { ok: true, text: "", skipped: true };
    if (from === "zh-CN" && !hasChinese(source)) return { ok: true, text: source, skipped: true };
    const cache = loadTranslationCache();
    const key = `${from}|${to}:${source}`;
    if (cache.entries[key] && usableTranslation(source, cache.entries[key].text, to)) {
      return { ok: true, text: cache.entries[key].text };
    }
    const engines = prefer === "google" ? ["google", "mymemory"] : ["mymemory", "google"];
    try {
      for (const engine of engines) {
        const translated =
          engine === "google" ? await translateWithGoogle(source, from, to) : await translateWithMyMemory(source, from, to);
        if (!usableTranslation(source, translated, to)) continue;
        cache.entries[key] = { text: translated, source: engine === "google" ? "Google" : "MyMemory", savedAt: Date.now() };
        saveTranslationCache();
        return { ok: true, text: translated };
      }
      return { ok: false, text: "" };
    } catch (_err) {
      return { ok: false, text: "" };
    }
  }

  async function translateField(record, label, text, from, to, prefer) {
    const result = await translateTo(text, from, to, prefer);
    if (result.skipped) return result.text || "";
    if (!result.ok) {
      record.translationFailed = record.translationFailed || [];
      const failedLabel = `${to}:${label}`;
      if (!record.translationFailed.includes(failedLabel)) record.translationFailed.push(failedLabel);
      return "";
    }
    if (to === "ru") record.translationMachineRu = true;
    else record.translationMachine = true;
    return result.text;
  }

  function canReuse(record, chinese, english) {
    return Number(record.translationVersion) === TRANSLATION_VERSION && usableEnglish(chinese, english);
  }

  function canReuseRu(record, chinese, russian) {
    return Number(record.translationVersion) === TRANSLATION_VERSION && usableRussian(chinese, russian);
  }

  async function russianFrom(record, label, chinese, english, prefer) {
    if (english) return translateField(record, label, english, "en", "ru", prefer);
    if (chinese) return translateField(record, label, chinese, "zh-CN", "ru", prefer);
    return "";
  }

  async function applyTranslations(record) {
    if (!record) return record;
    record.translationFailed = [];
    record.translationMachine = false;
    record.translationMachineRu = false;
    const twin = await loadEnglishTwin(record);
    const attacks = Array.isArray(record.attacks) ? record.attacks : [];
    const abilities = Array.isArray(record.abilities) ? record.abilities : [];
    const twinAttacks = Array.isArray(twin && twin.attacks) ? twin.attacks : [];
    const twinAbilities = Array.isArray(twin && twin.abilities) ? twin.abilities : [];
    const attacksMatch =
      Boolean(twin) &&
      attacks.length > 0 &&
      attacks.length === twinAttacks.length &&
      attacks.every((attack, index) => sameAttack(attack, twinAttacks[index]));
    const abilitiesMatch = Boolean(twin) && abilities.length > 0 && abilities.length === twinAbilities.length;
    const twinRules = englishRules(twin);
    const rulesMatch = Boolean(twin && record.rulesText && twinRules);
    const evolvesMatch = Boolean(twin && record.evolvesFrom && twin.evolves_from);

    if (record.evolvesFrom) {
      if (canReuse(record, record.evolvesFrom, record.evolvesFromEn)) {
        record.evolvesFromEn = record.evolvesFromEn;
      } else if (evolvesMatch && catalogEnglish(twin.evolves_from)) {
        record.evolvesFromEn = catalogEnglish(twin.evolves_from);
      } else {
        record.evolvesFromEn = await translateField(record, "evolvesFrom", record.evolvesFrom, "zh-CN", "en", "mymemory");
      }
    } else {
      record.evolvesFromEn = "";
    }

    if (record.rulesText) {
      if (canReuse(record, record.rulesText, record.rulesTextEn)) {
        record.rulesTextEn = record.rulesTextEn;
      } else if (rulesMatch) {
        record.rulesTextEn = twinRules;
      } else {
        record.rulesTextEn = await translateField(record, "rulesText", record.rulesText, "zh-CN", "en", "mymemory");
      }
    } else {
      record.rulesTextEn = "";
    }

    for (let i = 0; i < attacks.length; i += 1) {
      const attack = attacks[i];
      const twinAttack = attacksMatch ? twinAttacks[i] : null;
      if (canReuse(record, attack.name, attack.nameEn)) {
        attack.nameEn = attack.nameEn;
      } else if (twinAttack && catalogEnglish(twinAttack.name)) {
        attack.nameEn = catalogEnglish(twinAttack.name);
      } else {
        attack.nameEn = attack.name ? await translateField(record, `attackName:${attack.name}`, attack.name, "zh-CN", "en", "google") : "";
      }
      if (!attack.text) {
        attack.textEn = "";
      } else if (canReuse(record, attack.text, attack.textEn)) {
        attack.textEn = attack.textEn;
      } else if (twinAttack && catalogEnglish(twinAttack.text)) {
        attack.textEn = catalogEnglish(twinAttack.text);
      } else {
        attack.textEn = await translateField(record, `attackText:${attack.name || i}`, attack.text, "zh-CN", "en", "mymemory");
      }
    }

    for (let i = 0; i < abilities.length; i += 1) {
      const ability = abilities[i];
      const twinAbility = abilitiesMatch ? twinAbilities[i] : null;
      if (ability.label === "特性") ability.labelEn = "Ability";
      else if (canReuse(record, ability.label, ability.labelEn)) ability.labelEn = ability.labelEn;
      else if (twinAbility && catalogEnglish(twinAbility.type)) ability.labelEn = catalogEnglish(twinAbility.type);
      else ability.labelEn = ability.label ? await translateField(record, `abilityLabel:${ability.label}`, ability.label, "zh-CN", "en", "mymemory") : "";
      if (canReuse(record, ability.name, ability.nameEn)) {
        ability.nameEn = ability.nameEn;
      } else if (twinAbility && catalogEnglish(twinAbility.name)) {
        ability.nameEn = catalogEnglish(twinAbility.name);
      } else {
        ability.nameEn = ability.name ? await translateField(record, `abilityName:${ability.name}`, ability.name, "zh-CN", "en", "google") : "";
      }
      if (!ability.text) {
        ability.textEn = "";
      } else if (canReuse(record, ability.text, ability.textEn)) {
        ability.textEn = ability.textEn;
      } else if (twinAbility && catalogEnglish(twinAbility.text)) {
        ability.textEn = catalogEnglish(twinAbility.text);
      } else {
        ability.textEn = await translateField(record, `abilityText:${ability.name || i}`, ability.text, "zh-CN", "en", "mymemory");
      }
    }

    record.nameRu = RUSSIAN_SPECIES[record.nameEn] || "";

    if (record.evolvesFrom) {
      if (canReuseRu(record, record.evolvesFrom, record.evolvesFromRu)) {
        record.evolvesFromRu = record.evolvesFromRu;
      } else if (record.evolvesFromEn && RUSSIAN_SPECIES[record.evolvesFromEn]) {
        record.evolvesFromRu = RUSSIAN_SPECIES[record.evolvesFromEn];
      } else {
        record.evolvesFromRu = await russianFrom(record, "evolvesFrom", record.evolvesFrom, record.evolvesFromEn, "google");
      }
    } else {
      record.evolvesFromRu = "";
    }

    if (record.rulesText) {
      record.rulesTextRu = canReuseRu(record, record.rulesText, record.rulesTextRu)
        ? record.rulesTextRu
        : await russianFrom(record, "rulesText", record.rulesText, record.rulesTextEn, "mymemory");
    } else {
      record.rulesTextRu = "";
    }

    for (let i = 0; i < attacks.length; i += 1) {
      const attack = attacks[i];
      attack.nameRu = canReuseRu(record, attack.name, attack.nameRu)
        ? attack.nameRu
        : attack.name
          ? await russianFrom(record, `attackName:${attack.name}`, attack.name, attack.nameEn, "google")
          : "";
      attack.textRu = !attack.text
        ? ""
        : canReuseRu(record, attack.text, attack.textRu)
          ? attack.textRu
          : await russianFrom(record, `attackText:${attack.name || i}`, attack.text, attack.textEn, "mymemory");
    }

    for (let i = 0; i < abilities.length; i += 1) {
      const ability = abilities[i];
      if (ability.label === "特性") ability.labelRu = "Способность";
      else {
        ability.labelRu = canReuseRu(record, ability.label, ability.labelRu)
          ? ability.labelRu
          : ability.label
            ? await russianFrom(record, `abilityLabel:${ability.label}`, ability.label, ability.labelEn, "mymemory")
            : "";
      }
      ability.nameRu = canReuseRu(record, ability.name, ability.nameRu)
        ? ability.nameRu
        : ability.name
          ? await russianFrom(record, `abilityName:${ability.name}`, ability.name, ability.nameEn, "google")
          : "";
      ability.textRu = !ability.text
        ? ""
        : canReuseRu(record, ability.text, ability.textRu)
          ? ability.textRu
          : await russianFrom(record, `abilityText:${ability.name || i}`, ability.text, ability.textEn, "mymemory");
    }

    const translatedSomething =
      record.evolvesFromEn ||
      record.rulesTextEn ||
      record.evolvesFromRu ||
      record.rulesTextRu ||
      attacks.some((attack) => attack.nameEn || attack.textEn || attack.nameRu || attack.textRu) ||
      abilities.some((ability) => ability.labelEn || ability.nameEn || ability.textEn || ability.labelRu || ability.nameRu || ability.textRu);
    record.translationSource = translatedSomething
      ? record.translationMachine || record.translationMachineRu
        ? "Machine translation"
        : "CardDex twin"
      : "";
    record.translationVersion = record.translationFailed.length ? 0 : TRANSLATION_VERSION;
    return record;
  }

  async function applyGameParameters(record) {
    if (!record || !record.setCode || !record.collectorNumber) return record;
    const number = padNumber(record.collectorNumber);
    if (!number) return record;
    const savedTranslations = snapshotTranslations(record);
    try {
      const sets = await loadCorpusSets();
      const set = sets.find((item) => item.code.toLowerCase() === String(record.setCode).trim().toLowerCase());
      if (!set) return record;
      const payload = await loadCorpusText(set.id);
      const cards = Array.isArray(payload && payload.cards) ? payload.cards : [];
      const corpusCard = cards.find((card) => padNumber(card.id || (card.number && card.number.short)) === number);
      if (!corpusCard || !corpusCard.text) return record;
      const printedName = corpusCard.name || corpusCard.text.name || "";
      if (record.nameZh && printedName && printedName !== record.nameZh) return record;

      const text = corpusCard.text;
      if (text.hp != null && text.hp !== "") record.hp = String(text.hp);
      if (Array.isArray(text.types) && text.types.length) record.types = text.types.join(", ");
      record.stage = text.stage || "";
      record.subtype = text.subtype || "";
      record.evolvesFrom = text.evolvesFrom || "";
      record.weakness = formatMatchups(text.weakness);
      record.resistance = formatMatchups(text.resistance);
      record.retreatCost = text.retreat == null ? "" : String(text.retreat);
      record.attacks = normalizeAttacks(text.attacks);
      record.abilities = normalizeAbilities(text.abilities);
      const rules = []
        .concat(Array.isArray(text.effect) ? text.effect : [])
        .concat(Array.isArray(text.rules) ? text.rules : [])
        .map((line) => String(line || "").trim())
        .filter(Boolean);
      record.rulesText = rules.join("\n");
      record.paramsSource = "CardCorpus";
      record.paramsChecked = corpusCard.checked || "";
      restoreTranslations(record, savedTranslations);
    } catch (_err) {
      // Keep CardDex identity fields if CardCorpus is unavailable.
    }
    return record;
  }

  async function searchCards(params) {
    const query = new URLSearchParams({ catalog: CATALOG, pageSize: "50" });
    for (const [key, value] of Object.entries(params)) {
      if (value) query.set(key, value);
    }
    const payload = await apiGet(`/v1/cards?${query.toString()}`);
    return Array.isArray(payload && payload.data) ? payload.data : [];
  }

  function startWorker() {
    if (workerReady) return workerReady;
    workerReady = new Promise((resolve, reject) => {
      worker = spawn(pythonBin, ["-u", workerPath], {
        cwd: path.dirname(workerPath),
        env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" },
        stdio: ["pipe", "pipe", "pipe"],
      });
      worker.stdout.setEncoding("utf8");
      worker.stderr.setEncoding("utf8");
      worker.stdout.on("data", (chunk) => {
        workerBuffer += chunk;
        let idx;
        while ((idx = workerBuffer.indexOf("\n")) !== -1) {
          const line = workerBuffer.slice(0, idx).trim();
          workerBuffer = workerBuffer.slice(idx + 1);
          if (!line) continue;
          let parsed;
          try {
            parsed = JSON.parse(line);
          } catch (_err) {
            parsed = { ok: false, error: "The recognition reply was not valid", lines: [] };
          }
          if (parsed.ready) {
            resolve();
            continue;
          }
          const waiter = workerWaiters.shift();
          if (waiter) waiter.resolve(parsed);
        }
      });
      worker.stderr.on("data", () => {});
      worker.on("error", (err) => {
        workerReady = null;
        reject(err);
        while (workerWaiters.length) workerWaiters.shift().reject(err);
      });
      worker.on("exit", () => {
        worker = null;
        workerReady = null;
        while (workerWaiters.length) {
          workerWaiters.shift().resolve({ ok: false, error: "Card recognition stopped", lines: [] });
        }
      });
    });
    return workerReady;
  }

  function sendWorker(payload) {
    return new Promise((resolve, reject) => {
      workerWaiters.push({ resolve, reject });
      worker.stdin.write(`${JSON.stringify(payload)}\n`);
    });
  }

  async function ocrPhoto(photoPath) {
    try {
      await startWorker();
    } catch (err) {
      return { ok: false, error: err.message || "Could not start card recognition", lines: [] };
    }
    return sendWorker({ path: photoPath });
  }

  async function orientPhoto(photoPath) {
    try {
      await startWorker();
    } catch (err) {
      return { ok: false, rotated: false, degrees: 0, error: err.message || "Could not start card recognition" };
    }
    try {
      return await sendWorker({ op: "orient", path: photoPath });
    } catch (err) {
      return { ok: false, rotated: false, degrees: 0, error: err.message || "Could not check photo orientation" };
    }
  }

  function parseOcr(lines, sets) {
    const texts = (lines || []).map((line) => line.text || "");
    const joined = texts.join("\n");
    const compact = joined.replace(/\s+/g, "");
    const numberMatch = /(\d{1,3})\s*[\/／]\s*(\d{2,3})/.exec(joined);
    const names = [];
    for (const text of texts) {
      const cleaned = String(text).replace(/\s+/g, "");
      if (!/^[\u4e00-\u9fff]{2,12}$/.test(cleaned)) continue;
      if (STOP_NAMES.has(cleaned)) continue;
      if (cleaned.includes("全国") || cleaned.includes("宝可梦") || cleaned.includes("身高") || cleaned.includes("体重")) {
        continue;
      }
      if (!names.includes(cleaned)) names.push(cleaned);
    }

    const exactSets = sets.filter((set) => compact.toUpperCase().includes(set.code.toUpperCase()));
    const tokens = joined.toUpperCase().match(/[A-Z0-9.]{3,12}/g) || [];
    const fuzzySets = [];
    for (const token of tokens) {
      for (const set of sets) {
        const code = set.code.toUpperCase();
        const tokenNorm = token.replace(/[^A-Z0-9.]/g, "");
        if (!tokenNorm || tokenNorm === code) continue;
        const close =
          levenshtein(tokenNorm, code) <= 1 ||
          levenshtein(confuse(tokenNorm), confuse(code)) <= 1 ||
          code.endsWith(tokenNorm) ||
          tokenNorm.endsWith(code);
        if (close && !fuzzySets.some((item) => item.id === set.id)) fuzzySets.push(set);
      }
    }

    return {
      text: joined,
      names,
      number: numberMatch ? padNumber(numberMatch[1]) : "",
      setTotal: numberMatch ? Number(numberMatch[2]) : null,
      exactSets,
      fuzzySets,
    };
  }

  function candidateView(card) {
    return {
      id: card.id,
      name: card.name_en || card.name || "",
      nameZh: card.name || "",
      nameEn: card.name_en || "",
      setCode: setCodeFromId(card.set_id),
      setName: card.set_name || "",
      setNameZh: card.set_name || "",
      collectorNumber: card.number || "",
      hp: card.hp == null ? "" : String(card.hp),
      artist: card.artist || "",
      imageUrl: (card.images && card.images[0] && card.images[0].small_url) || card.image_url || "",
    };
  }

  function uniqueById(cards) {
    const seen = new Set();
    const out = [];
    for (const card of cards) {
      if (!card || !card.id || seen.has(card.id)) continue;
      seen.add(card.id);
      out.push(card);
    }
    return out;
  }

  function filterByNumber(cards, number) {
    if (!number) return cards;
    return cards.filter((card) => padNumber(card.number) === number);
  }

  function filterBySets(cards, sets) {
    if (!sets.length) return cards;
    const ids = new Set(sets.map((set) => set.id));
    const filtered = cards.filter((card) => ids.has(card.set_id));
    return filtered.length ? filtered : cards;
  }

  function filterByTotal(cards, sets, total) {
    if (!total) return cards;
    const matchingSets = sets.filter((set) => set.officialCards === total);
    if (!matchingSets.length) return cards;
    return filterBySets(cards, matchingSets);
  }

  async function cacheImage(card) {
    ensureDirs();
    const remote =
      (card.images && card.images[0] && (card.images[0].large_url || card.images[0].small_url)) || card.image_url || "";
    if (!remote) return "";
    const filename = `${card.id}.webp`;
    const dest = path.join(imagesDir, filename);
    if (!fs.existsSync(dest)) {
      const response = await fetch(remote, {
        headers: { "User-Agent": "pokedeck-local" },
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) return "";
      const buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(dest, buffer);
    }
    return filename;
  }

  async function applyCatalogCard(record, catalogCard) {
    const image = await cacheImage(catalogCard);
    const sets = await loadSets();
    record.nameZh = catalogCard.name || "";
    record.nameEn = catalogCard.name_en || "";
    record.name = record.nameEn || record.nameZh;
    record.setCode = setCodeFromId(catalogCard.set_id);
    record.setNameZh = catalogCard.set_name || "";
    applyEnglishDisplay(record, sets);
    record.collectorNumber = catalogCard.number || "";
    record.hp = catalogCard.hp == null ? "" : String(catalogCard.hp);
    record.types = Array.isArray(catalogCard.types) ? catalogCard.types.join(", ") : "";
    record.rarity = catalogCard.rarity || "";
    record.artist = catalogCard.artist || "";
    record.regulationMark = catalogCard.regulation_mark || "";
    record.supertype = catalogCard.supertype || "";
    record.catalogId = catalogCard.id;
    record.catalogImage = image;
    record.matchStatus = "matched";
    record.matchNote = "";
    record.candidates = [];
    clearGameParameters(record);
    await applyGameParameters(record);
    await applyTranslations(record);
    record.updatedAt = new Date().toISOString();
    return record;
  }

  function markUncertain(record, status, note, candidates) {
    record.matchStatus = status;
    record.matchNote = note;
    record.candidates = (candidates || []).slice(0, 8).map(candidateView);
    record.updatedAt = new Date().toISOString();
    return record;
  }

  async function identifyRecord(record, photoPath) {
    const sets = await loadSets();
    const ocr = await ocrPhoto(photoPath);
    const parsed = parseOcr(ocr.ok ? ocr.lines : [], sets);
    record.ocrText = parsed.text.slice(0, 2000);

    if (!ocr.ok) {
      return markUncertain(record, "unmatched", ocr.error || "Could not read the photo", []);
    }

    let found = [];
    for (const name of parsed.names.slice(0, 4)) {
      const rows = await searchCards({ name });
      const exact = rows.filter((card) => card.name === name || normalizeText(parsed.text).includes(normalizeText(card.name)));
      if (exact.length) {
        found = exact;
        break;
      }
    }

    if (found.length) {
      let narrowed = filterByNumber(found, parsed.number);
      if (parsed.number && narrowed.length === 0) {
        return markUncertain(
          record,
          "needs_confirmation",
          "The name was found in the catalog, but the number on the photo did not match.",
          found
        );
      }
      if (!narrowed.length) narrowed = found;
      if (narrowed.length > 1 && parsed.exactSets.length) narrowed = filterBySets(narrowed, parsed.exactSets);
      if (narrowed.length > 1) narrowed = filterByTotal(narrowed, sets, parsed.setTotal);
      if (narrowed.length > 1 && parsed.fuzzySets.length) {
        const fuzzy = filterBySets(narrowed, parsed.fuzzySets);
        if (fuzzy.length === 1) narrowed = fuzzy;
      }
      narrowed = uniqueById(narrowed);
      if (narrowed.length === 1) {
        const full = (await getCard(narrowed[0].id)) || narrowed[0];
        if (parsed.names.length && !normalizeText(parsed.text).includes(normalizeText(full.name))) {
          return markUncertain(record, "needs_confirmation", "The catalog name did not match the text on the photo.", [full]);
        }
        return applyCatalogCard(record, full);
      }
      return markUncertain(
        record,
        "needs_confirmation",
        "Several matching cards were found. Confirm the right one.",
        narrowed.length ? narrowed : found
      );
    }

    if (parsed.exactSets.length === 1 && parsed.number) {
      const guessId = `zh-cn-${parsed.exactSets[0].code}-${parsed.number}`;
      const full = await getCard(guessId);
      if (full) {
        if (parsed.names.length && !normalizeText(parsed.text).includes(normalizeText(full.name))) {
          return markUncertain(
            record,
            "needs_confirmation",
            "The set code and number point to a different card than the name on the photo.",
            [full]
          );
        }
        return applyCatalogCard(record, full);
      }
    }

    return markUncertain(
      record,
      "unmatched",
      parsed.names.length || parsed.number
        ? "The card could not be identified uniquely. Check the fields by hand."
        : "The name or number could not be read from the photo.",
      []
    );
  }

  async function lookupManual(record) {
    const setCode = String(record.setCode || "").trim();
    const number = padNumber(record.collectorNumber);
    if (!setCode || !number) return record;
    const sets = await loadSets();
    const set = sets.find((item) => item.code.toLowerCase() === setCode.toLowerCase());
    if (!set) return record;
    const full = await getCard(`zh-cn-${set.code}-${number}`);
    if (!full) return record;
    if (
      record.name &&
      normalizeText(record.name) !== normalizeText(full.name) &&
      record.name !== full.name_en &&
      normalizeText(record.name) !== normalizeText(record.nameZh)
    ) {
      return markUncertain(record, "needs_confirmation", "The entered name did not match the card for this set and number.", [full]);
    }
    return applyCatalogCard(record, full);
  }

  async function confirmCandidate(record, catalogId) {
    const allowed = (record.candidates || []).some((item) => item.id === catalogId) || record.catalogId === catalogId;
    if (!allowed) {
      const full = await getCard(catalogId);
      if (!full) throw Object.assign(new Error("Catalog card not found"), { status: 404 });
      return applyCatalogCard(record, full);
    }
    const full = await getCard(catalogId);
    if (!full) throw Object.assign(new Error("Catalog card not found"), { status: 404 });
    return applyCatalogCard(record, full);
  }

  function priceChartingUrl(record) {
    const setCode = String((record && record.setCode) || "")
      .trim()
      .toLowerCase();
    const name = String((record && (record.nameEn || record.name)) || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const number = String(Number(String((record && record.collectorNumber) || "").replace(/\D/g, "")));
    if (!setCode || !name || !number || number === "NaN") return "";
    return `https://www.pricecharting.com/game/pokemon-chinese-${setCode}/${name}-${number}`;
  }

  function pageLooksBlocked(text) {
    return /just a moment|cf-browser-verification|checking your browser|один момент/i.test(String(text || ""));
  }

  function parsePriceChartingPage(text, record) {
    const body = String(text || "");
    if (!body || pageLooksBlocked(body)) return null;
    const setCode = String((record && record.setCode) || "").trim();
    const name = String((record && (record.nameEn || record.name)) || "").trim();
    const number = String(Number(String((record && record.collectorNumber) || "").replace(/\D/g, "")));
    if (!setCode || !name || !number || number === "NaN") return null;
    const haystack = body.toLowerCase();
    if (!haystack.includes(name.toLowerCase()) || !haystack.includes(`#${number}`) || !haystack.includes(setCode.toLowerCase())) {
      return null;
    }
    const guide = body.split(/Full Price Guide/i)[1] || body;
    const ungraded = /Ungraded\s*\$?\s*([0-9]+(?:\.[0-9]+)?|-)/i.exec(guide);
    if (!ungraded || ungraded[1] === "-") return { found: false };
    const amount = Number(ungraded[1]);
    if (!Number.isFinite(amount) || amount <= 0) return { found: false };
    return {
      found: true,
      price: amount.toFixed(2),
      currency: "USD",
      source: "PriceCharting",
    };
  }

  async function fetchPricePage(url) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
        signal: AbortSignal.timeout(20000),
      });
      const text = await response.text();
      if (response.ok && !pageLooksBlocked(text)) return text;
    } catch (_err) {
      // Fall through to the public reader when the price page blocks a direct request.
    }
    const reader = await fetch(`https://r.jina.ai/${url}`, {
      headers: { Accept: "text/plain", "User-Agent": "pokedeck-local" },
      signal: AbortSignal.timeout(30000),
    });
    if (!reader.ok) return "";
    return reader.text();
  }

  async function lookupPrice(record) {
    const url = priceChartingUrl(record);
    if (!url) return { found: false, checked: false };
    const text = await fetchPricePage(url);
    const parsed = parsePriceChartingPage(text, record);
    if (!parsed) return { found: false, checked: false, url };
    if (!parsed.found) return { found: false, checked: true, url };
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return { ...parsed, url, date, checked: true };
  }

  function imagePath(filename) {
    return path.join(imagesDir, filename);
  }

  function stop() {
    if (worker) worker.kill();
  }

  return {
    identifyRecord,
    orientPhoto,
    lookupManual,
    confirmCandidate,
    applyEnglishDisplay,
    applyGameParameters,
    applyTranslations,
    lookupPrice,
    clearGameParameters,
    loadSets,
    imagePath,
    stop,
    imagesDir,
  };
}

module.exports = { createCatalog };
