const uploadForm = document.getElementById("upload-form");
const photoInput = document.getElementById("photo-input");
const uploadButton = document.getElementById("upload-button");
const uploadStatus = document.getElementById("upload-status");
const dropzone = document.getElementById("dropzone");
const cardGrid = document.getElementById("card-grid");
const emptyState = document.getElementById("empty-state");
const countEl = document.getElementById("count");
const catalogStatus = document.getElementById("catalog-status");
const cardTemplate = document.getElementById("card-template");
const languageSelect = document.getElementById("language-select");
const uploadProgress = document.getElementById("upload-progress");
const uploadProgressBar = document.getElementById("upload-progress-bar");
const uploadProgressText = document.getElementById("upload-progress-text");

const LANGUAGE_KEY = "pokedeck-language";
const STRINGS = {
  en: {
    title: "Pokémon TCG Collection",
    eyebrow: "Personal collection",
    lead: "Upload card photos. The name, set, number, and catalog image are filled in automatically, and your photo is kept.",
    language: "Language",
    uploadTitle: "Upload photos",
    uploadHelp: "You can choose several photos at once. If a card cannot be identified confidently, it stays in the collection and you can confirm it by hand.",
    choosePhotos: "Choose photos",
    photoHint: "JPEG, PNG, WebP, GIF, or HEIC · up to 100 files at a time",
    saveCollection: "Save to collection",
    catalog: "Catalog",
    empty: "No cards yet. Upload photos to start the catalog.",
    yourPhoto: "Your photo",
    name: "Name",
    setCode: "Set code",
    collectorNumber: "Collector number",
    quantity: "Quantity",
    set: "Set",
    chineseSet: "Chinese set name",
    type: "Type",
    stage: "Stage",
    subtype: "Subtype",
    evolvesFrom: "Evolves from",
    weakness: "Weakness",
    resistance: "Resistance",
    retreat: "Retreat",
    rarity: "Rarity",
    artist: "Artist",
    regulationMark: "Regulation mark",
    price: "Price",
    currency: "Currency",
    priceSource: "Price source",
    priceDate: "Price date",
    lookupPrice: "Look up price",
    save: "Save",
    delete: "Delete",
    deleteConfirm: "Delete this card and its photo from the collection?",
    yesDelete: "Yes, delete",
    cancel: "Cancel",
    abilities: "Abilities",
    attacks: "Attacks",
    cardText: "Card text",
    machineTranslation: "Machine translation",
    possibleMatches: "Possible matches",
    confirmMatch: "Confirm: {label}",
    matched: "Identified from the CardDex catalog",
    needsConfirmation: "Confirm the catalog match",
    pending: "Identifying card…",
    unmatched: "Enter the card details by hand",
    saving: "Saving…",
    saved: "Saved",
    lookingUpPrice: "Looking up price…",
    priceSaved: "Price saved",
    noPrice: "No price found",
    confirming: "Confirming…",
    matchConfirmed: "Match confirmed",
    deleting: "Deleting…",
    deleted: "Card deleted",
    loadingCatalog: "Loading catalog…",
    fillingCatalog: "Filling cards from the catalog…",
    choosePhotosFirst: "Choose photos first",
    savingUpload: "Saving and identifying the card…",
    uploadProgress: "{done} of {total} done · Processing {name}",
    cardSaved: "Card saved",
    cardsSaved: "{n} cards saved",
    onePhoto: "1 photo selected",
    photosSelected: "{n} photos selected",
    oneCard: "1 card",
    cardsCount: "{n} cards",
    cardPhoto: "Card photo",
    namedCard: "{name} card",
    uploadedPhoto: "Uploaded card photo",
    couldNotSave: "Could not save",
    couldNotPrice: "Could not look up the price",
    couldNotConfirm: "Could not confirm the card",
    couldNotDelete: "Could not delete the card",
    couldNotOpen: "Could not open the catalog",
    couldNotUpload: "Could not upload the photos",
  },
  ru: {
    title: "Коллекция Pokémon TCG",
    eyebrow: "Личная коллекция",
    lead: "Загрузите фото карт. Название, набор, номер и изображение из каталога заполняются автоматически, ваше фото сохраняется.",
    language: "Язык",
    uploadTitle: "Загрузка фото",
    uploadHelp: "Можно выбрать сразу несколько снимков. Если карту нельзя определить уверенно, запись останется в коллекции, и её можно подтвердить вручную.",
    choosePhotos: "Выбрать фото",
    photoHint: "JPEG, PNG, WebP, GIF или HEIC · до 100 файлов за раз",
    saveCollection: "Сохранить в коллекцию",
    catalog: "Каталог",
    empty: "Пока нет карт. Загрузите фотографии, чтобы начать каталог.",
    yourPhoto: "Ваше фото",
    name: "Название",
    setCode: "Код набора",
    collectorNumber: "Номер коллекционера",
    quantity: "Количество",
    set: "Набор",
    chineseSet: "Китайское название набора",
    type: "Тип",
    stage: "Стадия",
    subtype: "Подтип",
    evolvesFrom: "Эволюционирует из",
    weakness: "Слабость",
    resistance: "Сопротивление",
    retreat: "Отступление",
    rarity: "Редкость",
    artist: "Художник",
    regulationMark: "Метка регуляции",
    price: "Цена",
    currency: "Валюта",
    priceSource: "Источник цены",
    priceDate: "Дата цены",
    lookupPrice: "Узнать цену",
    save: "Сохранить",
    delete: "Удалить",
    deleteConfirm: "Удалить эту карту и её фото из коллекции?",
    yesDelete: "Да, удалить",
    cancel: "Отмена",
    abilities: "Способности",
    attacks: "Атаки",
    cardText: "Текст карты",
    machineTranslation: "Машинный перевод",
    possibleMatches: "Возможные совпадения",
    confirmMatch: "Подтвердить: {label}",
    matched: "Определена по каталогу CardDex",
    needsConfirmation: "Нужно подтвердить совпадение",
    pending: "Определяем карту…",
    unmatched: "Карту нужно указать вручную",
    saving: "Сохранение…",
    saved: "Сохранено",
    lookingUpPrice: "Ищем цену…",
    priceSaved: "Цена сохранена",
    noPrice: "Цена не найдена",
    confirming: "Подтверждение…",
    matchConfirmed: "Совпадение подтверждено",
    deleting: "Удаление…",
    deleted: "Карта удалена",
    loadingCatalog: "Загрузка каталога…",
    fillingCatalog: "Заполняем карточки по каталогу…",
    choosePhotosFirst: "Сначала выберите фото",
    savingUpload: "Сохранение и определение карты…",
    uploadProgress: "Готово {done} из {total} · Обрабатывается {name}",
    cardSaved: "Карта сохранена",
    cardsSaved: "Сохранено карт: {n}",
    onePhoto: "Выбрано 1 фото",
    photosSelected: "Выбрано фото: {n}",
    oneCard: "1 карта",
    cardsCount: "{n} карт",
    cardPhoto: "Фото карты",
    namedCard: "Карта {name}",
    uploadedPhoto: "Загруженное фото карты",
    couldNotSave: "Не удалось сохранить",
    couldNotPrice: "Не удалось узнать цену",
    couldNotConfirm: "Не удалось подтвердить карту",
    couldNotDelete: "Не удалось удалить карту",
    couldNotOpen: "Не удалось открыть каталог",
    couldNotUpload: "Не удалось загрузить фото",
  },
  zh: {
    title: "Pokémon TCG 收藏",
    eyebrow: "个人收藏",
    lead: "上传卡牌照片。名称、系列、编号和目录图片会自动填写，你的照片会保留。",
    language: "语言",
    uploadTitle: "上传照片",
    uploadHelp: "可以一次选择多张照片。如果无法可靠识别卡牌，记录仍会留在收藏中，你可以手动确认。",
    choosePhotos: "选择照片",
    photoHint: "JPEG、PNG、WebP、GIF 或 HEIC · 一次最多 100 个文件",
    saveCollection: "保存到收藏",
    catalog: "目录",
    empty: "还没有卡牌。上传照片以开始目录。",
    yourPhoto: "你的照片",
    name: "名称",
    setCode: "系列代码",
    collectorNumber: "收藏编号",
    quantity: "数量",
    set: "系列",
    chineseSet: "中文系列名称",
    type: "属性",
    stage: "阶段",
    subtype: "子类型",
    evolvesFrom: "进化自",
    weakness: "弱点",
    resistance: "抗性",
    retreat: "撤退",
    rarity: "稀有度",
    artist: "画师",
    regulationMark: "标记",
    price: "价格",
    currency: "货币",
    priceSource: "价格来源",
    priceDate: "价格日期",
    lookupPrice: "查询价格",
    save: "保存",
    delete: "删除",
    deleteConfirm: "从收藏中删除这张卡及其照片？",
    yesDelete: "是，删除",
    cancel: "取消",
    abilities: "特性",
    attacks: "招式",
    cardText: "卡牌文字",
    machineTranslation: "机器翻译",
    possibleMatches: "可能的匹配",
    confirmMatch: "确认：{label}",
    matched: "已通过 CardDex 目录识别",
    needsConfirmation: "需要确认匹配",
    pending: "正在识别卡牌…",
    unmatched: "请手动填写卡牌信息",
    saving: "正在保存…",
    saved: "已保存",
    lookingUpPrice: "正在查询价格…",
    priceSaved: "价格已保存",
    noPrice: "未找到价格",
    confirming: "正在确认…",
    matchConfirmed: "匹配已确认",
    deleting: "正在删除…",
    deleted: "卡牌已删除",
    loadingCatalog: "正在加载目录…",
    fillingCatalog: "正在按目录填写卡牌…",
    choosePhotosFirst: "请先选择照片",
    savingUpload: "正在保存并识别卡牌…",
    uploadProgress: "已完成 {done}/{total} · 正在处理 {name}",
    cardSaved: "卡牌已保存",
    cardsSaved: "已保存 {n} 张卡牌",
    onePhoto: "已选择 1 张照片",
    photosSelected: "已选择 {n} 张照片",
    oneCard: "1 张卡牌",
    cardsCount: "{n} 张卡牌",
    cardPhoto: "卡牌照片",
    namedCard: "{name} 卡牌",
    uploadedPhoto: "已上传的卡牌照片",
    couldNotSave: "无法保存",
    couldNotPrice: "无法查询价格",
    couldNotConfirm: "无法确认卡牌",
    couldNotDelete: "无法删除卡牌",
    couldNotOpen: "无法打开目录",
    couldNotUpload: "无法上传照片",
  },
};

const SERVER_MESSAGES = {
  "Could not save": "couldNotSave",
  "Could not save the card": "couldNotSave",
  "Could not look up the price": "couldNotPrice",
  "No price found": "noPrice",
  "Could not confirm the card": "couldNotConfirm",
  "Could not delete the card": "couldNotDelete",
  "Could not open the catalog": "couldNotOpen",
  "Could not upload the photos": "couldNotUpload",
  "Card saved. The CardDex match is not confirmed.": "needsConfirmation",
  "The name was found in the catalog, but the number on the photo did not match.": "needsConfirmation",
  "The catalog name did not match the text on the photo.": "needsConfirmation",
  "Several matching cards were found. Confirm the right one.": "needsConfirmation",
  "The set code and number point to a different card than the name on the photo.": "needsConfirmation",
  "The card could not be identified uniquely in CardDex. Check the fields by hand.": "unmatched",
  "The name or number could not be read from the photo.": "unmatched",
  "The entered name did not match the card for this set and number.": "needsConfirmation",
};

const TERM_MAP = {
  Fire: { ru: "Огонь", zh: "火" },
  Water: { ru: "Вода", zh: "水" },
  Grass: { ru: "Трава", zh: "草" },
  Lightning: { ru: "Молния", zh: "雷" },
  Psychic: { ru: "Психика", zh: "超" },
  Fighting: { ru: "Борьба", zh: "斗" },
  Darkness: { ru: "Тьма", zh: "恶" },
  Metal: { ru: "Металл", zh: "钢" },
  Dragon: { ru: "Дракон", zh: "龙" },
  Colorless: { ru: "Бесцветный", zh: "无色" },
  Fairy: { ru: "Фея", zh: "妖精" },
  Basic: { ru: "Базовый", zh: "基础" },
  "Stage 1": { ru: "Стадия 1", zh: "1阶进化" },
  "Stage 2": { ru: "Стадия 2", zh: "2阶进化" },
  Item: { ru: "Предмет", zh: "物品" },
  Supporter: { ru: "Сторонник", zh: "支援者" },
  Stadium: { ru: "Стадион", zh: "竞技场" },
  Tool: { ru: "Снаряжение", zh: "宝可梦道具" },
  Common: { ru: "Обычная", zh: "常见" },
  Uncommon: { ru: "Необычная", zh: "非常见" },
  Rare: { ru: "Редкая", zh: "稀有" },
};

let pollTimer = 0;
let currentLanguage = readLanguage();
let catalogCards = [];
let uploadProgressState = null;

function readLanguage() {
  const saved = localStorage.getItem(LANGUAGE_KEY);
  return saved === "ru" || saved === "zh" || saved === "en" ? saved : "en";
}

function t(key, vars) {
  const table = STRINGS[currentLanguage] || STRINGS.en;
  let text = table[key] || STRINGS.en[key] || key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replace(`{${name}}`, String(value));
    }
  }
  return text;
}

function translateServerMessage(message) {
  const key = SERVER_MESSAGES[message];
  return key ? t(key) : message;
}

function cardsWord(n) {
  if (currentLanguage === "ru") {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return `${n} карта`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} карты`;
    return `${n} карт`;
  }
  return n === 1 ? t("oneCard") : t("cardsCount", { n });
}

function setStatus(el, message, kind) {
  el.textContent = message || "";
  el.classList.toggle("ok", kind === "ok");
  el.classList.toggle("err", kind === "err");
}

function hideUploadProgress() {
  uploadProgressState = null;
  uploadProgress.hidden = true;
  uploadProgressBar.value = 0;
  uploadProgressText.textContent = "";
}

function showUploadProgress(done, total, name) {
  uploadProgressState = { done, total, name: name || "" };
  uploadProgress.hidden = false;
  uploadProgressBar.max = Math.max(total, 1);
  uploadProgressBar.value = done;
  const message = t("uploadProgress", {
    done,
    total,
    name: uploadProgressState.name,
  });
  uploadProgressText.textContent = message;
  setStatus(uploadStatus, "");
}

function updateCount(n) {
  countEl.textContent = cardsWord(n);
}

function applyStaticLanguage() {
  document.documentElement.lang = currentLanguage === "zh" ? "zh-CN" : currentLanguage;
  document.title = t("title");
  languageSelect.value = currentLanguage;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
  languageSelect.setAttribute("aria-label", t("language"));
}

function originalText(value) {
  return String(value || "").trim();
}

function displayName(card) {
  if (currentLanguage === "zh") return originalText(card.nameZh || card.name);
  if (currentLanguage === "ru") return originalText(card.nameRu || card.nameEn || card.name);
  return originalText(card.nameEn || card.name);
}

function localizedTerm(value) {
  const raw = originalText(value);
  if (!raw || currentLanguage === "en") return raw;
  return raw
    .split(/\s*,\s*/)
    .map((part) => {
      const mapped = TERM_MAP[part] && TERM_MAP[part][currentLanguage];
      if (mapped) return mapped;
      return part.replace(/\b(Fire|Water|Grass|Lightning|Psychic|Fighting|Darkness|Metal|Dragon|Colorless|Fairy)\b/g, (type) => {
        return (TERM_MAP[type] && TERM_MAP[type][currentLanguage]) || type;
      });
    })
    .join(", ");
}

function localizedField(card, field) {
  const raw = originalText(card[field]);
  if (field === "evolvesFrom") {
    if (currentLanguage === "zh") return raw;
    if (currentLanguage === "ru") return originalText(card.evolvesFromRu) || raw;
    return originalText(card.evolvesFromEn) || raw;
  }
  if (["types", "stage", "subtype", "weakness", "resistance", "rarity"].includes(field)) {
    return localizedTerm(raw);
  }
  return raw;
}

function matchLabel(card) {
  if (card.matchStatus === "matched") return t("matched");
  if (card.matchStatus === "needs_confirmation") return translateServerMessage(card.matchNote) || t("needsConfirmation");
  if (card.matchStatus === "pending") return t("pending");
  if (card.matchStatus === "unmatched") return translateServerMessage(card.matchNote) || t("unmatched");
  return translateServerMessage(card.matchNote) || "";
}

function appendOriginal(parent, original) {
  const text = originalText(original);
  if (!text) return;
  const line = document.createElement("p");
  line.className = "zh-original";
  line.textContent = text;
  parent.append(line);
}

function appendMainAndOriginal(parent, main, original, className) {
  const originalValue = originalText(original);
  const mainValue = originalText(main) || originalValue;
  if (!mainValue) return;
  const line = document.createElement("p");
  if (className) line.className = className;
  line.textContent = mainValue;
  parent.append(line);
  if (originalValue) appendOriginal(parent, originalValue);
}

function fillMeta(article, card) {
  for (const field of [
    "setName",
    "setNameZh",
    "hp",
    "types",
    "stage",
    "subtype",
    "evolvesFrom",
    "weakness",
    "resistance",
    "retreatCost",
    "rarity",
    "artist",
    "regulationMark",
    "price",
    "priceCurrency",
    "priceSource",
    "priceDate",
  ]) {
    const el = article.querySelector(`[data-field="${field}"]`);
    if (!el) continue;
    const raw = originalText(card[field]);
    const value = localizedField(card, field);
    el.replaceChildren();
    if (value) {
      const main = document.createElement("span");
      main.textContent = value;
      el.append(main);
      if (field === "evolvesFrom" && raw) {
        const original = document.createElement("span");
        original.className = "zh-original";
        original.textContent = raw;
        el.append(original);
      }
    }
    const row = el.closest("div");
    if (row && field !== "setNameZh") row.hidden = !value;
  }
  const chineseSet = article.querySelector(".chinese-set");
  chineseSet.hidden = !(card.setNameZh && card.setNameEn && card.setNameZh !== card.setNameEn);
  const priceActions = article.querySelector(".price-actions");
  if (priceActions) priceActions.hidden = card.matchStatus !== "matched";
  fillGameText(article, card);
}

function localizedAttackName(attack) {
  if (currentLanguage === "zh") return originalText(attack.name);
  if (currentLanguage === "ru") return originalText(attack.nameRu || attack.nameEn || attack.name);
  return originalText(attack.nameEn || attack.name);
}

function localizedAttackText(attack) {
  if (currentLanguage === "zh") return originalText(attack.text);
  if (currentLanguage === "ru") return originalText(attack.textRu || attack.text);
  return originalText(attack.textEn || attack.text);
}

function localizedAbility(ability, key) {
  const original = originalText(ability[key]);
  if (currentLanguage === "zh") return original;
  if (currentLanguage === "ru") return originalText(ability[`${key}Ru`] || ability[`${key}En`] || original);
  return originalText(ability[`${key}En`] || original);
}

function fillGameText(article, card) {
  const abilities = article.querySelector('[data-game="abilities"]');
  const attacks = article.querySelector('[data-game="attacks"]');
  const rules = article.querySelector('[data-game="rules"]');
  const abilityRows = Array.isArray(card.abilities) ? card.abilities : [];
  const attackRows = Array.isArray(card.attacks) ? card.attacks : [];
  let showedMachine = false;

  abilities.replaceChildren();
  abilities.hidden = abilityRows.length === 0;
  if (abilityRows.length) {
    const title = document.createElement("p");
    title.className = "game-title";
    title.textContent = t("abilities");
    abilities.append(title);
    for (const ability of abilityRows) {
      const label = localizedAbility(ability, "label");
      const name = localizedAbility(ability, "name");
      const line = document.createElement("p");
      line.textContent = [label, name].filter(Boolean).join(": ");
      abilities.append(line);
      appendOriginal(abilities, [ability.label, ability.name].filter(Boolean).join(": "));
      if (ability.text) appendMainAndOriginal(abilities, localizedAbility(ability, "text"), ability.text, "game-detail");
      if (currentLanguage === "ru" && (ability.nameRu || ability.textRu)) showedMachine = Boolean(card.translationMachineRu);
      if (currentLanguage === "en" && card.translationMachine && (ability.nameEn || ability.textEn)) showedMachine = true;
    }
  }

  attacks.replaceChildren();
  attacks.hidden = attackRows.length === 0;
  if (attackRows.length) {
    const title = document.createElement("p");
    title.className = "game-title";
    title.textContent = t("attacks");
    attacks.append(title);
    for (const attack of attackRows) {
      const cost = Array.isArray(attack.cost) && attack.cost.length ? attack.cost.map(localizedTerm).join(" + ") : "";
      const line = document.createElement("p");
      line.textContent = [localizedAttackName(attack), cost, attack.damage].filter(Boolean).join(" · ");
      attacks.append(line);
      appendOriginal(attacks, attack.name);
      if (attack.text) appendMainAndOriginal(attacks, localizedAttackText(attack), attack.text, "game-detail");
      if (currentLanguage === "ru" && (attack.nameRu || attack.textRu) && card.translationMachineRu) showedMachine = true;
      if (currentLanguage === "en" && card.translationMachine && (attack.nameEn || attack.textEn)) showedMachine = true;
    }
  }

  rules.replaceChildren();
  rules.hidden = !card.rulesText;
  if (card.rulesText) {
    const title = document.createElement("p");
    title.className = "game-title";
    title.textContent = t("cardText");
    rules.append(title);
    const main =
      currentLanguage === "zh"
        ? card.rulesText
        : currentLanguage === "ru"
          ? card.rulesTextRu || card.rulesText
          : card.rulesTextEn || card.rulesText;
    appendMainAndOriginal(rules, main, card.rulesText, "game-detail");
    if (currentLanguage === "ru" && card.rulesTextRu && card.translationMachineRu) showedMachine = true;
    if (currentLanguage === "en" && card.rulesTextEn && card.translationMachine) showedMachine = true;
  }

  if (showedMachine) {
    const note = document.createElement("p");
    note.className = "zh-original";
    note.textContent = t("machineTranslation");
    if (!rules.hidden) rules.append(note);
    else if (!attacks.hidden) attacks.append(note);
    else if (!abilities.hidden) abilities.append(note);
  }
}

function fillCard(article, card) {
  article.dataset.id = card.id;
  const img = article.querySelector(".card-photo");
  img.src = card.displayImageUrl || card.photoUrl;
  const shownName = displayName(card);
  img.alt = shownName ? t("namedCard", { name: shownName }) : t("cardPhoto");

  const ownerWrap = article.querySelector(".owner-photo-wrap");
  const ownerImg = article.querySelector(".owner-photo");
  ownerImg.src = card.photoUrl;
  ownerImg.alt = t("uploadedPhoto");
  ownerWrap.hidden = !card.catalogImageUrl;

  article.querySelector('[name="name"]').value = shownName;
  const chineseName = article.querySelector(".chinese-name");
  if (card.nameZh) {
    chineseName.hidden = false;
    chineseName.className = "chinese-name zh-original";
    chineseName.textContent = card.nameZh;
  } else {
    chineseName.hidden = true;
    chineseName.textContent = "";
  }
  article.querySelector('[name="setCode"]').value = card.setCode || "";
  article.querySelector('[name="collectorNumber"]').value = card.collectorNumber || "";
  article.querySelector('[name="quantity"]').value = String(card.quantity || 1);

  const matchStatus = article.querySelector(".match-status");
  matchStatus.textContent = matchLabel(card);
  matchStatus.dataset.status = card.matchStatus || "";
  fillMeta(article, card);

  const box = article.querySelector(".candidates");
  box.replaceChildren();
  const candidates = card.candidates || [];
  box.hidden = candidates.length === 0;
  if (candidates.length) {
    const title = document.createElement("p");
    title.textContent = t("possibleMatches");
    box.append(title);
    for (const candidate of candidates) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "candidate";
      button.dataset.catalogId = candidate.id;
      const label = [candidate.nameEn || candidate.name, candidate.setCode, candidate.collectorNumber].filter(Boolean).join(" · ");
      button.textContent = t("confirmMatch", { label });
      box.append(button);
    }
  }

  for (const el of article.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
}

function createCardNode(card) {
  const node = cardTemplate.content.firstElementChild.cloneNode(true);
  fillCard(node, card);
  const form = node.querySelector(".card-fields");
  const status = node.querySelector(".card-status");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setStatus(status, t("saving"));
    try {
      const payload = {
        name: form.name.value,
        setCode: form.setCode.value,
        collectorNumber: form.collectorNumber.value,
        quantity: form.quantity.value,
      };
      const response = await fetch(`/api/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(translateServerMessage(data.error) || t("couldNotSave"));
      fillCard(node, data.card);
      const index = catalogCards.findIndex((item) => item.id === data.card.id);
      if (index !== -1) catalogCards[index] = data.card;
      setStatus(status, t("saved"), "ok");
    } catch (err) {
      setStatus(status, err.message, "err");
    }
  });

  node.querySelector(".lookup-price").addEventListener("click", async () => {
    const button = node.querySelector(".lookup-price");
    button.disabled = true;
    setStatus(status, t("lookingUpPrice"));
    try {
      const response = await fetch(`/api/cards/${card.id}/price`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(translateServerMessage(data.error) || t("couldNotPrice"));
      if (!data.found) {
        setStatus(status, translateServerMessage(data.message) || t("noPrice"), "err");
        return;
      }
      fillCard(node, data.card);
      const index = catalogCards.findIndex((item) => item.id === data.card.id);
      if (index !== -1) catalogCards[index] = data.card;
      setStatus(status, t("priceSaved"), "ok");
    } catch (err) {
      setStatus(status, err.message, "err");
    } finally {
      button.disabled = false;
    }
  });

  node.querySelector(".candidates").addEventListener("click", async (event) => {
    const button = event.target.closest(".candidate");
    if (!button) return;
    button.disabled = true;
    setStatus(status, t("confirming"));
    try {
      const response = await fetch(`/api/cards/${card.id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catalogId: button.dataset.catalogId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(translateServerMessage(data.error) || t("couldNotConfirm"));
      if (data.card && data.card.id !== card.id) {
        await loadCatalog();
      } else {
        fillCard(node, data.card);
        const index = catalogCards.findIndex((item) => item.id === data.card.id);
        if (index !== -1) catalogCards[index] = data.card;
      }
      setStatus(status, t("matchConfirmed"), "ok");
    } catch (err) {
      button.disabled = false;
      setStatus(status, err.message, "err");
    }
  });

  const deleteButton = node.querySelector(".delete-card");
  const confirmBox = node.querySelector(".delete-confirm");
  const confirmDelete = node.querySelector(".confirm-delete");
  const cancelDelete = node.querySelector(".cancel-delete");

  deleteButton.addEventListener("click", () => {
    confirmBox.hidden = false;
    deleteButton.hidden = true;
  });

  cancelDelete.addEventListener("click", () => {
    confirmBox.hidden = true;
    deleteButton.hidden = false;
  });

  confirmDelete.addEventListener("click", async () => {
    confirmDelete.disabled = true;
    setStatus(status, t("deleting"));
    try {
      const response = await fetch(`/api/cards/${card.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(translateServerMessage(data.error) || t("couldNotDelete"));
      await loadCatalog();
      setStatus(catalogStatus, t("deleted"), "ok");
    } catch (err) {
      confirmDelete.disabled = false;
      setStatus(status, err.message, "err");
    }
  });

  return node;
}

function renderCards(cards) {
  catalogCards = cards;
  cardGrid.replaceChildren();
  emptyState.hidden = cards.length > 0;
  updateCount(cards.length);

  for (const card of cards) {
    cardGrid.append(createCardNode(card));
  }
}

function upsertCatalogCard(card) {
  if (!card || !card.id) return;
  const index = catalogCards.findIndex((item) => item.id === card.id);
  if (index === -1) {
    catalogCards.unshift(card);
    cardGrid.prepend(createCardNode(card));
  } else {
    catalogCards[index] = card;
    const node = [...cardGrid.querySelectorAll("article.card")].find((item) => item.dataset.id === card.id);
    if (node) fillCard(node, card);
    else renderCards(catalogCards);
  }
  emptyState.hidden = catalogCards.length > 0;
  updateCount(catalogCards.length);
}

async function readNdjson(response, onEvent) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const flushLine = (line) => {
    const text = line.trim();
    if (text) onEvent(JSON.parse(text));
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline = buffer.indexOf("\n");
    while (newline !== -1) {
      flushLine(buffer.slice(0, newline));
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf("\n");
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) flushLine(buffer);
}

async function loadCatalog() {
  setStatus(catalogStatus, t("loadingCatalog"));
  try {
    const response = await fetch("/api/cards");
    const data = await response.json();
    if (!response.ok) throw new Error(translateServerMessage(data.error) || t("couldNotOpen"));
    const cards = data.cards || [];
    renderCards(cards);
    const pending = cards.some((card) => !card.matchStatus || card.matchStatus === "pending");
    if (pending) {
      setStatus(catalogStatus, t("fillingCatalog"));
      clearTimeout(pollTimer);
      pollTimer = setTimeout(loadCatalog, 1500);
    } else {
      setStatus(catalogStatus, "");
    }
  } catch (err) {
    setStatus(catalogStatus, err.message, "err");
  }
}

languageSelect.addEventListener("change", () => {
  currentLanguage = languageSelect.value;
  localStorage.setItem(LANGUAGE_KEY, currentLanguage);
  applyStaticLanguage();
  renderCards(catalogCards);
  if (uploadProgressState) {
    showUploadProgress(uploadProgressState.done, uploadProgressState.total, uploadProgressState.name);
  }
});

photoInput.addEventListener("change", () => {
  const n = photoInput.files.length;
  if (n === 0) {
    setStatus(uploadStatus, "");
    return;
  }
  setStatus(uploadStatus, n === 1 ? t("onePhoto") : t("photosSelected", { n }));
});

["dragenter", "dragover"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
  });
});

dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  if (!event.dataTransfer || !event.dataTransfer.files.length) return;
  photoInput.files = event.dataTransfer.files;
  photoInput.dispatchEvent(new Event("change"));
});

uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!photoInput.files.length) {
    setStatus(uploadStatus, t("choosePhotosFirst"), "err");
    return;
  }

  const files = [...photoInput.files];
  const body = new FormData();
  for (const file of files) {
    body.append("photos", file);
  }

  uploadButton.disabled = true;
  photoInput.disabled = true;
  showUploadProgress(0, files.length, files[0] ? files[0].name : "");
  try {
    const response = await fetch("/api/cards", {
      method: "POST",
      headers: { Accept: "application/x-ndjson" },
      body,
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(translateServerMessage(data.error) || t("couldNotUpload"));
    }

    let finished = 0;
    let streamError = "";
    await readNdjson(response, (event) => {
      if (event.type === "start") {
        showUploadProgress(0, event.total || files.length, files[0] ? files[0].name : "");
        return;
      }
      if (event.type === "processing") {
        showUploadProgress(event.done || 0, event.total || files.length, event.name || "");
        return;
      }
      if (event.type === "card") {
        if (event.card) upsertCatalogCard(event.card);
        finished = event.done || finished + 1;
        showUploadProgress(finished, event.total || files.length, event.name || event.originalName || "");
        return;
      }
      if (event.type === "done") {
        finished = event.done || finished;
        return;
      }
      if (event.type === "error") {
        streamError = translateServerMessage(event.error) || t("couldNotUpload");
      }
    });

    if (streamError) throw new Error(streamError);
    photoInput.value = "";
    hideUploadProgress();
    const n = finished || files.length;
    setStatus(uploadStatus, n === 1 ? t("cardSaved") : t("cardsSaved", { n }), "ok");
    await loadCatalog();
  } catch (err) {
    hideUploadProgress();
    setStatus(uploadStatus, err.message, "err");
    await loadCatalog();
  } finally {
    uploadButton.disabled = false;
    photoInput.disabled = false;
  }
});

applyStaticLanguage();
loadCatalog();
