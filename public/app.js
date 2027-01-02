const uploadForm = document.getElementById("upload-form");
const photoInput = document.getElementById("photo-input");
const uploadButton = document.getElementById("upload-button");
const uploadStatus = document.getElementById("upload-status");
const dropzone = document.getElementById("dropzone");
const cardGrid = document.getElementById("card-grid");
const emptyState = document.getElementById("empty-state");
const countEl = document.getElementById("count");
const pairCountEl = document.getElementById("pair-count");
const catalogStatus = document.getElementById("catalog-status");
const cardTemplate = document.getElementById("card-template");
const languageSelect = document.getElementById("language-select");
const toastStack = document.getElementById("toast-stack");
const uploadProgress = document.getElementById("upload-progress");
const uploadProgressBar = document.getElementById("upload-progress-bar");
const uploadProgressText = document.getElementById("upload-progress-text");
const menuButton = document.getElementById("menu-button");
const menuPanel = document.getElementById("menu-panel");
const menuUpload = document.getElementById("menu-upload");
const menuManual = document.getElementById("menu-manual");
const menuEvolution = document.getElementById("menu-evolution");
const menuArchive = document.getElementById("menu-archive");
const manualOverlay = document.getElementById("manual-overlay");
const manualClose = document.getElementById("manual-close");
const manualForm = document.getElementById("manual-form");
const manualSetCode = document.getElementById("manual-set-code");
const manualCollectorNumber = document.getElementById("manual-collector-number");
const manualButton = document.getElementById("manual-button");
const manualStatus = document.getElementById("manual-status");
const uploadOverlay = document.getElementById("upload-overlay");
const uploadClose = document.getElementById("upload-close");
const scannerStart = document.getElementById("scanner-start");
const scannerStop = document.getElementById("scanner-stop");
const scannerOverlay = document.getElementById("scanner-overlay");
const scannerWindow = document.querySelector(".scanner-window");
const scannerWindowHead = document.getElementById("scanner-window-head");
const cameraSelect = document.getElementById("camera-select");
const scannerStage = document.getElementById("scanner-stage");
const scannerVideo = document.getElementById("scanner-video");
const scannerFrame = document.getElementById("scanner-frame");
const scannerCapture = document.getElementById("scanner-capture");
const scannerStatus = document.getElementById("scanner-status");
const cardDetail = document.getElementById("card-detail");
const cardDetailWindow = cardDetail.querySelector(".card-detail-window");
const cardDetailImage = cardDetail.querySelector(".card-detail-image");
const cardDetailClose = cardDetail.querySelector(".card-detail-close");
let cardDetailId = "";

const LANGUAGE_KEY = "pokedeck-language";
const CAMERA_KEY = "pokedeck-camera";
const STRINGS = {
  en: {
    title: "Pokémon TCG Collection",
    eyebrow: "Personal collection",
    lead: "Scan a card with the camera or upload photos. The name, set, number, and catalog image are filled in automatically, and your photo is kept.",
    language: "Language",
    menu: "Menu",
    scannerTitle: "Scan with camera",
    scannerHelp: "Align the card in the frame. A sharp, complete card is captured automatically, or use the button or Space.",
    openCamera: "Open camera",
    closeCamera: "Close",
    camera: "Camera",
    cameraFallback: "Camera {n}",
    captureCard: "Capture card",
    openingCamera: "Opening camera…",
    cameraReady: "Camera is ready. Align the card in the frame and capture.",
    autoNeedCard: "Place a card in the frame.",
    autoNeedFocus: "Hold still until the card is sharp.",
    autoNeedFit: "Fit the whole card inside the frame.",
    autoHold: "Card captured. Remove it before the next scan.",
    cameraClosed: "Camera closed",
    noCamera: "No camera was found",
    cameraDenied: "Camera permission was denied",
    cameraUnavailable: "Could not open the camera",
    captureFailed: "Could not capture the photo",
    manualTitle: "Add card manually",
    manualHelp: "Enter the set code and number in set. The other card fields are filled from the CardDex catalog.",
    addCard: "Add card",
    needSetAndNumber: "Enter the set code and number in set",
    lookingUpCard: "Looking up the card in the catalog…",
    cardNotFound: "Could not find this card in the catalog",
    couldNotAdd: "Could not add the card",
    couldNotLookupCard: "Could not look up the card",
    openPreviousEvolution: "Previous: {name}",
    openNextEvolution: "Next: {name}",
    findEvolutionPairs: "Find evolution pairs",
    findingEvolutionPairs: "Looking for evolution pairs…",
    evolutionPairsFound: "Evolution pairs found: {n}",
    couldNotFindEvolutionPairs: "Could not find evolution pairs",
    archiveCatalog: "Archive catalog",
    archivingCatalog: "Creating catalog archive…",
    catalogArchived: "Catalog archive downloaded",
    couldNotArchive: "Could not create the catalog archive",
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
    collectorNumber: "Number in set",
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
    openCardImage: "Open card details",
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
    queueTitle: "Queue",
    uploadProgress: "{done} of {total} done · Processing {name}",
    queueWaiting: "{n} waiting",
    queueProgress: "{done} of {total} done · Processing {name} · {waiting} waiting",
    queuedShot: "Card added to the queue",
    toastQueued: "Card scanned and added to the queue",
    queuedPhotos: "{n} photos added to the queue",
    cardSaved: "Card saved",
    cardsSaved: "{n} cards saved",
    onePhoto: "1 photo selected",
    photosSelected: "{n} photos selected",
    oneCard: "1 card",
    cardsCount: "{n} cards",
    onePair: "1 pair",
    pairsCount: "{n} pairs",
    cardPhoto: "Card photo",
    namedCard: "{name} card",
    uploadedPhoto: "Uploaded card photo",
    couldNotSave: "Could not save",
    couldNotPrice: "Could not look up the price",
    couldNotConfirm: "Could not confirm the card",
    couldNotDelete: "Could not delete the card",
    networkError: "Network error. The app could not reach the server.",
    catalogRefused: "The catalog service is unavailable.",
    catalogDailyLimit: "The request limit has been exceeded.",
    couldNotOpen: "Could not open the catalog",
    couldNotUpload: "Could not upload the photos",
    couldNotAddCard: "Could not add the card",
  },
  ru: {
    title: "Коллекция Pokémon TCG",
    eyebrow: "Личная коллекция",
    lead: "Отсканируйте карту камерой или загрузите фото. Название, набор, номер и изображение из каталога заполняются автоматически, ваше фото сохраняется.",
    language: "Язык",
    menu: "Меню",
    scannerTitle: "Сканирование камерой",
    scannerHelp: "Совместите карту с рамкой. Резкая карта целиком снимается сама, либо кнопкой или пробелом.",
    openCamera: "Открыть камеру",
    closeCamera: "Закрыть",
    camera: "Камера",
    cameraFallback: "Камера {n}",
    captureCard: "Снять карту",
    openingCamera: "Открываем камеру…",
    cameraReady: "Камера готова. Совместите карту с рамкой и сделайте снимок.",
    autoNeedCard: "Положите карту в рамку.",
    autoNeedFocus: "Держите карту неподвижно, пока она не станет резкой.",
    autoNeedFit: "Карта должна целиком помещаться в рамку.",
    autoHold: "Карта снята. Уберите её перед следующим сканом.",
    cameraClosed: "Камера закрыта",
    noCamera: "Камера не найдена",
    cameraDenied: "Доступ к камере запрещён",
    cameraUnavailable: "Не удалось открыть камеру",
    captureFailed: "Не удалось сделать снимок",
    manualTitle: "Добавить карту вручную",
    manualHelp: "Укажите код набора и номер в наборе. Остальные поля карты заполнятся из каталога CardDex.",
    addCard: "Добавить карту",
    needSetAndNumber: "Укажите код набора и номер в наборе",
    lookingUpCard: "Ищем карту в каталоге…",
    cardNotFound: "Карта не найдена в каталоге",
    couldNotAdd: "Не удалось добавить карту",
    couldNotLookupCard: "Не удалось найти карту в каталоге",
    openPreviousEvolution: "Предыдущая: {name}",
    openNextEvolution: "Следующая: {name}",
    findEvolutionPairs: "Найти пары эволюции",
    findingEvolutionPairs: "Ищем пары эволюции…",
    evolutionPairsFound: "Найдено пар эволюции: {n}",
    couldNotFindEvolutionPairs: "Не удалось найти пары эволюции",
    archiveCatalog: "Архив каталога",
    archivingCatalog: "Собираем архив каталога…",
    catalogArchived: "Архив каталога скачан",
    couldNotArchive: "Не удалось собрать архив каталога",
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
    collectorNumber: "Номер в наборе",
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
    openCardImage: "Открыть карточку",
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
    queueTitle: "Очередь",
    uploadProgress: "Готово {done} из {total} · Обрабатывается {name}",
    queueWaiting: "В очереди: {n}",
    queueProgress: "Готово {done} из {total} · Обрабатывается {name} · в очереди {waiting}",
    queuedShot: "Карта добавлена в очередь",
    toastQueued: "Карта отсканирована и добавлена в очередь",
    queuedPhotos: "В очередь добавлено фото: {n}",
    cardSaved: "Карта сохранена",
    cardsSaved: "Сохранено карт: {n}",
    onePhoto: "Выбрано 1 фото",
    photosSelected: "Выбрано фото: {n}",
    oneCard: "1 карта",
    cardsCount: "{n} карт",
    onePair: "1 пара",
    pairsCount: "{n} пар",
    cardPhoto: "Фото карты",
    namedCard: "Карта {name}",
    uploadedPhoto: "Загруженное фото карты",
    couldNotSave: "Не удалось сохранить",
    couldNotPrice: "Не удалось узнать цену",
    couldNotConfirm: "Не удалось подтвердить карту",
    couldNotDelete: "Не удалось удалить карту",
    networkError: "Ошибка сети. Не удалось связаться с сервером.",
    catalogRefused: "Сервис каталога недоступен.",
    catalogDailyLimit: "Превышен лимит запросов.",
    couldNotOpen: "Не удалось открыть каталог",
    couldNotUpload: "Не удалось загрузить фото",
    couldNotAddCard: "Не удалось добавить карту",
  },
  zh: {
    title: "Pokémon TCG 收藏",
    eyebrow: "个人收藏",
    lead: "用摄像头扫描卡牌或上传照片。名称、系列、编号和目录图片会自动填写，你的照片会保留。",
    language: "语言",
    menu: "菜单",
    scannerTitle: "摄像头扫描",
    scannerHelp: "将卡牌对准取景框。清晰且完整的卡牌会自动拍摄，也可使用按钮或空格。",
    openCamera: "打开摄像头",
    closeCamera: "关闭",
    camera: "摄像头",
    cameraFallback: "摄像头 {n}",
    captureCard: "拍摄卡牌",
    openingCamera: "正在打开摄像头…",
    cameraReady: "摄像头已就绪。将卡牌对准取景框并拍摄。",
    autoNeedCard: "请将卡牌放入取景框。",
    autoNeedFocus: "请保持不动，直到卡牌清晰。",
    autoNeedFit: "请让整张卡牌都在取景框内。",
    autoHold: "卡牌已拍摄。请先移开，再扫描下一张。",
    cameraClosed: "摄像头已关闭",
    noCamera: "未找到摄像头",
    cameraDenied: "摄像头权限被拒绝",
    cameraUnavailable: "无法打开摄像头",
    captureFailed: "无法拍摄照片",
    manualTitle: "手动添加卡牌",
    manualHelp: "请填写系列代码和系列内编号。其余卡牌字段会从 CardDex 目录自动填写。",
    addCard: "添加卡牌",
    needSetAndNumber: "请填写系列代码和系列内编号",
    lookingUpCard: "正在目录中查找卡牌…",
    cardNotFound: "在目录中找不到这张卡牌",
    couldNotAdd: "无法添加卡牌",
    couldNotLookupCard: "无法查找卡牌",
    openPreviousEvolution: "上一阶段：{name}",
    openNextEvolution: "下一阶段：{name}",
    findEvolutionPairs: "查找进化组合",
    findingEvolutionPairs: "正在查找进化组合…",
    evolutionPairsFound: "找到进化组合：{n}",
    couldNotFindEvolutionPairs: "无法查找进化组合",
    archiveCatalog: "归档目录",
    archivingCatalog: "正在创建目录归档…",
    catalogArchived: "目录归档已下载",
    couldNotArchive: "无法创建目录归档",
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
    collectorNumber: "系列内编号",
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
    openCardImage: "打开卡牌详情",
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
    queueTitle: "队列",
    uploadProgress: "已完成 {done}/{total} · 正在处理 {name}",
    queueWaiting: "排队 {n}",
    queueProgress: "已完成 {done}/{total} · 正在处理 {name} · 排队 {waiting}",
    queuedShot: "卡牌已加入队列",
    toastQueued: "卡牌已扫描并加入队列",
    queuedPhotos: "已加入队列的照片：{n}",
    cardSaved: "卡牌已保存",
    cardsSaved: "已保存 {n} 张卡牌",
    onePhoto: "已选择 1 张照片",
    photosSelected: "已选择 {n} 张照片",
    oneCard: "1 张卡牌",
    cardsCount: "{n} 张卡牌",
    onePair: "1 组进化",
    pairsCount: "{n} 组进化",
    cardPhoto: "卡牌照片",
    namedCard: "{name} 卡牌",
    uploadedPhoto: "已上传的卡牌照片",
    couldNotSave: "无法保存",
    couldNotPrice: "无法查询价格",
    couldNotConfirm: "无法确认卡牌",
    couldNotDelete: "无法删除卡牌",
    networkError: "网络错误。无法连接到服务器。",
    catalogRefused: "目录服务不可用。",
    catalogDailyLimit: "已超出请求次数限制。",
    couldNotOpen: "无法打开目录",
    couldNotUpload: "无法上传照片",
    couldNotAddCard: "无法添加卡牌",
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
  "Could not create the catalog archive": "couldNotArchive",
  "Could not find evolution pairs": "couldNotFindEvolutionPairs",
  "Enter the set code and collector number": "needSetAndNumber",
  "Could not find this card in CardDex": "cardNotFound",
  "Could not find this card in the catalog": "cardNotFound",
  "Could not add the card": "couldNotAdd",
  "Could not look up the card": "couldNotLookupCard",
  "Card saved. The CardDex match is not confirmed.": "needsConfirmation",
  "Card saved. The catalog match is not confirmed.": "needsConfirmation",
  "The name was found in the catalog, but the number on the photo did not match.": "needsConfirmation",
  "The catalog name did not match the text on the photo.": "needsConfirmation",
  "Several matching cards were found. Confirm the right one.": "needsConfirmation",
  "The set code and number point to a different card than the name on the photo.": "needsConfirmation",
  "The card could not be identified uniquely in CardDex. Check the fields by hand.": "unmatched",
  "The card could not be identified uniquely. Check the fields by hand.": "unmatched",
  "The name or number could not be read from the photo.": "unmatched",
  "The entered name did not match the card for this set and number.": "needsConfirmation",
  "The catalog service refused the request": "catalogRefused",
  "The catalog service is unavailable": "catalogRefused",
  "The CardDex daily request limit is exhausted": "catalogDailyLimit",
  "The request limit has been exceeded": "catalogDailyLimit",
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
let cameraStream = null;
let cameraDevices = [];
let uploadBusy = false;
let scannerLive = false;
const photoQueue = [];
let queueRunning = false;
let queueDone = 0;
let queueTotal = 0;
let queueCurrentName = "";
let queueSaved = 0;
let queueError = "";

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

function pairsWord(n) {
  if (currentLanguage === "ru") {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return `${n} пара`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} пары`;
    return `${n} пар`;
  }
  return n === 1 ? t("onePair") : t("pairsCount", { n });
}

function savedPairCount(cards) {
  return (cards || []).reduce((total, card) => total + (Array.isArray(card.evolvesFromIds) ? card.evolvesFromIds.length : 0), 0);
}

function setStatus(el, message, kind) {
  el.textContent = message || "";
  el.classList.toggle("ok", kind === "ok");
  el.classList.toggle("err", kind === "err");
}

function hideUploadProgress() {
  uploadProgressState = null;
  uploadProgress.hidden = true;
  document.body.classList.remove("queue-active");
  uploadProgressBar.value = 0;
  uploadProgressText.textContent = "";
}

function showUploadProgress(done, total, name) {
  uploadProgressState = { done, total, name: name || "" };
  uploadProgress.hidden = false;
  document.body.classList.add("queue-active");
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
  if (pairCountEl) pairCountEl.textContent = pairsWord(savedPairCount(catalogCards));
}

function applyStaticLanguage() {
  document.documentElement.lang = currentLanguage === "zh" ? "zh-CN" : currentLanguage;
  document.title = t("title");
  languageSelect.value = currentLanguage;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
  languageSelect.setAttribute("aria-label", t("language"));
  cameraSelect.setAttribute("aria-label", t("camera"));
  fillCameraSelect();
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
    "setCode",
    "collectorNumber",
    "quantity",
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
    const value = field === "quantity" ? String(card.quantity || 1) : localizedField(card, field);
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
  if (chineseSet) chineseSet.hidden = !(card.setNameZh && card.setNameEn && card.setNameZh !== card.setNameEn);
  const priceButton = article.querySelector(".lookup-price");
  if (priceButton) priceButton.hidden = card.matchStatus !== "matched";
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
  if (!abilities || !attacks || !rules) return;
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

function pairedCardName(cardId) {
  const paired = catalogCards.find((item) => item.id === cardId);
  return paired ? displayName(paired) || paired.name || "" : "";
}

function pairLinkIcon(direction) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "2");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("d", direction === "previous" ? "M19 12H5M11 6l-6 6 6 6" : "M5 12h14M13 6l6 6-6 6");
  svg.append(path);
  return svg;
}

function createPairLink(cardId, direction, name) {
  const label = t(direction === "previous" ? "openPreviousEvolution" : "openNextEvolution", { name });
  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-button pair-link";
  button.dataset.cardId = cardId;
  button.setAttribute("aria-label", label);
  button.append(pairLinkIcon(direction));
  const hover = document.createElement("span");
  hover.className = "icon-label";
  hover.textContent = label;
  button.append(hover);
  return button;
}

function fillPairLinks(article, card) {
  const box = article.querySelector(".pair-links");
  if (!box) return;
  box.replaceChildren();
  const previousIds = Array.isArray(card.evolvesFromIds) ? card.evolvesFromIds : [];
  const nextIds = Array.isArray(card.evolvesToIds) ? card.evolvesToIds : [];
  for (const cardId of previousIds) {
    const name = pairedCardName(cardId);
    if (!name) continue;
    box.append(createPairLink(cardId, "previous", name));
  }
  for (const cardId of nextIds) {
    const name = pairedCardName(cardId);
    if (!name) continue;
    box.append(createPairLink(cardId, "next", name));
  }
  box.hidden = box.childElementCount === 0;
}

function fillCard(article, card) {
  article.dataset.id = card.id;
  const img = article.querySelector(".card-photo");
  img.src = card.displayImageUrl || card.photoUrl;
  const shownName = displayName(card);
  img.alt = shownName ? t("namedCard", { name: shownName }) : t("cardPhoto");
  article.querySelector('[name="name"]').value = shownName;
  article.querySelector('[name="setCode"]').value = card.setCode || "";
  article.querySelector('[name="collectorNumber"]').value = card.collectorNumber || "";
  article.querySelector('[name="quantity"]').value = String(card.quantity || 1);

  const unmatched = card.matchStatus === "unmatched";
  article.classList.toggle("unmatched-card", unmatched);
  article.querySelector(".card-name-field").hidden = unmatched;
  article.querySelector(".card-quantity-field").hidden = unmatched;
  article.querySelector('[name="setCode"]').required = unmatched;
  article.querySelector('[name="collectorNumber"]').required = unmatched;

  const matchStatus = article.querySelector(".match-status");
  const matchedLabelHidden = card.matchStatus === "matched";
  matchStatus.hidden = matchedLabelHidden;
  matchStatus.textContent = matchedLabelHidden ? "" : matchLabel(card);
  matchStatus.dataset.status = card.matchStatus || "";
  const priceButton = article.querySelector(".lookup-price");
  if (priceButton) priceButton.hidden = card.matchStatus !== "matched";
  fillPairLinks(article, card);
  if (cardDetailId === card.id) fillCardDetail(card);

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
  article.setAttribute("aria-label", t("openCardImage"));
  for (const button of article.querySelectorAll(".icon-button")) {
    const label = button.querySelector(".icon-label");
    if (label) button.setAttribute("aria-label", label.textContent || t(label.dataset.i18n));
  }
}

function createCardNode(card) {
  const node = cardTemplate.content.firstElementChild.cloneNode(true);
  fillCard(node, card);
  const form = node.querySelector(".card-fields");
  const status = node.querySelector(".card-status");

  node.addEventListener("click", (event) => {
    if (event.target.closest("input, button, label, textarea, select, a, .delete-confirm, .candidates")) return;
    const current = catalogCards.find((item) => item.id === node.dataset.id) || card;
    openCardDetail(current);
  });

  node.querySelector(".pair-links").addEventListener("click", (event) => {
    const button = event.target.closest(".pair-link");
    if (!button) return;
    const paired = catalogCards.find((item) => item.id === button.dataset.cardId);
    if (paired) openCardDetail(paired);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const unmatched = node.classList.contains("unmatched-card");
    const setCode = form.setCode.value.trim();
    const collectorNumber = form.collectorNumber.value.trim();
    if (unmatched && (!setCode || !collectorNumber)) {
      setStatus(status, t("needSetAndNumber"), "err");
      return;
    }
    setStatus(status, unmatched ? t("lookingUpCard") : t("saving"));
    try {
      const payload = unmatched
        ? { setCode, collectorNumber }
        : {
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
      if (data.card && data.card.id !== card.id) {
        await loadCatalog();
        enqueuePriceCheck(data.card);
      } else {
        fillCard(node, data.card);
        const index = catalogCards.findIndex((item) => item.id === data.card.id);
        if (index !== -1) catalogCards[index] = data.card;
        enqueuePriceCheck(data.card);
      }
      setStatus(status, "");
      showToast(t("saved"));
    } catch (err) {
      showRequestError(err, t("couldNotSave"), status);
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
      showRequestError(err, t("couldNotPrice"), status);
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
      if (!response.ok) throw new Error(data.error || t("couldNotConfirm"));
      if (data.card && data.card.id !== card.id) {
        await loadCatalog();
        enqueuePriceCheck(data.card);
      } else {
        fillCard(node, data.card);
        const index = catalogCards.findIndex((item) => item.id === data.card.id);
        if (index !== -1) catalogCards[index] = data.card;
        enqueuePriceCheck(data.card);
      }
      setStatus(status, t("matchConfirmed"), "ok");
    } catch (err) {
      button.disabled = false;
      showRequestError(err, t("couldNotConfirm"), status);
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
      showToast(t("deleted"));
    } catch (err) {
      confirmDelete.disabled = false;
      showRequestError(err, t("couldNotDelete"), status);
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

function updateCatalogCard(card) {
  if (!card || !card.id) return;
  const index = catalogCards.findIndex((item) => item.id === card.id);
  if (index === -1) {
    upsertCatalogCard(card);
    return;
  }
  catalogCards[index] = card;
  const node = [...cardGrid.querySelectorAll("article.card")].find((item) => item.dataset.id === card.id);
  if (node) fillCard(node, card);
}

function upsertCatalogCard(card) {
  if (!card || !card.id) return;
  const index = catalogCards.findIndex((item) => item.id === card.id);
  if (index === -1) {
    catalogCards.unshift(card);
    cardGrid.prepend(createCardNode(card));
  } else {
    catalogCards.splice(index, 1);
    catalogCards.unshift(card);
    const node = [...cardGrid.querySelectorAll("article.card")].find((item) => item.dataset.id === card.id);
    if (node) {
      fillCard(node, card);
      cardGrid.prepend(node);
    } else {
      renderCards(catalogCards);
    }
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
    showRequestError(err, t("couldNotOpen"), catalogStatus);
  }
}

function setUploadBusy(busy) {
  uploadBusy = busy;
  scannerCapture.disabled = !scannerLive;
  cameraSelect.disabled = !scannerLive || cameraDevices.length === 0;
}

function queueWaitingCount() {
  return photoQueue.length;
}

function queueProgressMessage() {
  return t("queueProgress", {
    done: queueDone,
    total: Math.max(queueTotal, 1),
    name: queueCurrentName,
    waiting: queueWaitingCount(),
  });
}

function updateQueueUi() {
  const active = queueRunning || photoQueue.length > 0;
  const message = active ? queueProgressMessage() : "";
  if (active) {
    showUploadProgress(queueDone, queueTotal, queueCurrentName);
    uploadProgressText.textContent = message;
  } else {
    hideUploadProgress();
  }
}

const priceQueue = [];
const priceQueuedIds = new Set();
let priceQueueRunning = false;

function needsPriceCheck(card) {
  return Boolean(
    card &&
      card.id &&
      card.matchStatus === "matched" &&
      card.setCode &&
      card.collectorNumber &&
      !card.price &&
      !card.priceChecked
  );
}

function enqueuePriceCheck(card) {
  if (!needsPriceCheck(card)) return;
  if (priceQueuedIds.has(card.id)) return;
  priceQueuedIds.add(card.id);
  priceQueue.push(card.id);
  processPriceQueue();
}

async function processPriceQueue() {
  if (priceQueueRunning) return;
  priceQueueRunning = true;
  while (priceQueue.length) {
    const id = priceQueue.shift();
    try {
      const response = await fetch(`/api/cards/${id}/price`, { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.card) {
        updateCatalogCard(data.card);
      }
    } catch (_err) {
      // Keep scanning and the photo queue moving if a price lookup fails.
    } finally {
      priceQueuedIds.delete(id);
    }
  }
  priceQueueRunning = false;
}

function isNetworkError(err) {
  if (!err) return false;
  if (err.name === "TypeError") return true;
  return /failed to fetch|networkerror|load failed|network request failed/i.test(String(err.message || ""));
}

function isCatalogError(err) {
  const message = String((err && err.message) || "");
  return (
    message === t("catalogRefused") ||
    message === t("catalogDailyLimit") ||
    message === "The catalog service refused the request" ||
    message === "The catalog service is unavailable" ||
    message === "The CardDex daily request limit is exhausted" ||
    message === "The request limit has been exceeded" ||
    /^CardDex returned \d+$/i.test(message)
  );
}

function requestErrorMessage(err, fallback) {
  if (isNetworkError(err)) return t("networkError");
  if (isCatalogError(err)) return translateServerMessage(err.message) || err.message;
  return (err && err.message) || fallback || "";
}

function showRequestError(err, fallback, statusEl) {
  const message = requestErrorMessage(err, fallback);
  if (statusEl) setStatus(statusEl, message, "err");
  if (isNetworkError(err) || isCatalogError(err)) showToast(message);
  return message;
}

function showToast(message) {
  if (!toastStack || !message) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  toastStack.append(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function enqueuePhotos(files) {
  if (!queueRunning && photoQueue.length === 0) {
    queueDone = 0;
    queueTotal = 0;
    queueSaved = 0;
    queueError = "";
  }
  for (const file of files) {
    photoQueue.push(file);
    queueTotal += 1;
    showToast(t("toastQueued"));
  }
  updateQueueUi();
  processQueue();
}

function stopCameraTracks() {
  if (cameraStream) {
    for (const track of cameraStream.getTracks()) track.stop();
    cameraStream = null;
  }
  scannerVideo.srcObject = null;
}

function readSavedCamera() {
  return localStorage.getItem(CAMERA_KEY) || "";
}

function saveCamera(deviceId) {
  if (deviceId) localStorage.setItem(CAMERA_KEY, deviceId);
}

function cameraLabel(device, index) {
  const label = String(device.label || "").trim();
  return label || t("cameraFallback", { n: index + 1 });
}

function fillCameraSelect() {
  const selected = cameraSelect.value || readSavedCamera();
  cameraSelect.replaceChildren();
  cameraDevices.forEach((device, index) => {
    const option = document.createElement("option");
    option.value = device.deviceId;
    option.textContent = cameraLabel(device, index);
    cameraSelect.append(option);
  });
  if (selected && cameraDevices.some((device) => device.deviceId === selected)) {
    cameraSelect.value = selected;
  }
  cameraSelect.disabled = !scannerLive || cameraDevices.length === 0;
}

async function listCameras() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    cameraDevices = [];
    fillCameraSelect();
    return cameraDevices;
  }
  const devices = await navigator.mediaDevices.enumerateDevices();
  cameraDevices = devices.filter((device) => device.kind === "videoinput" && device.deviceId);
  fillCameraSelect();
  return cameraDevices;
}

function cameraErrorMessage(err) {
  const name = err && err.name;
  if (name === "NotAllowedError" || name === "PermissionDeniedError") return t("cameraDenied");
  if (name === "NotFoundError" || name === "DevicesNotFoundError") return t("noCamera");
  return t("cameraUnavailable");
}

async function openCamera(deviceId) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw Object.assign(new Error(t("cameraUnavailable")), { name: "NotSupportedError" });
  }

  const tryOpen = async (id) => {
    const video = id
      ? { deviceId: { exact: id }, width: { ideal: 1920 }, height: { ideal: 1080 } }
      : { width: { ideal: 1920 }, height: { ideal: 1080 } };
    return navigator.mediaDevices.getUserMedia({ audio: false, video });
  };

  stopCameraTracks();
  let stream;
  try {
    stream = await tryOpen(deviceId);
  } catch (err) {
    if (!deviceId) throw err;
    stream = await tryOpen("");
  }

  cameraStream = stream;
  scannerVideo.srcObject = stream;
  await scannerVideo.play();
  scannerLive = true;
  layoutViewfinder();
  await listCameras();
  const activeId = stream.getVideoTracks()[0] && stream.getVideoTracks()[0].getSettings
    ? stream.getVideoTracks()[0].getSettings().deviceId
    : "";
  if (activeId && cameraDevices.some((device) => device.deviceId === activeId)) {
    cameraSelect.value = activeId;
    saveCamera(activeId);
  } else if (cameraSelect.value) {
    saveCamera(cameraSelect.value);
  }
  setUploadBusy(uploadBusy);
  setStatus(scannerStatus, t("cameraReady"), "ok");
  startAutoScan();
}

let scannerDrag = null;

function clampScannerWindow(left, top) {
  const width = scannerWindow.offsetWidth;
  const height = scannerWindow.offsetHeight;
  const maxLeft = Math.max(8, window.innerWidth - width - 8);
  const maxTop = Math.max(8, window.innerHeight - height - 8);
  return {
    left: Math.min(Math.max(8, left), maxLeft),
    top: Math.min(Math.max(8, top), maxTop),
  };
}

function placeScannerWindow() {
  const left = Math.max(16, window.innerWidth - scannerWindow.offsetWidth - 24);
  const top = 24;
  const pos = clampScannerWindow(left, top);
  scannerWindow.style.left = `${pos.left}px`;
  scannerWindow.style.top = `${pos.top}px`;
}

function showScannerWindow() {
  scannerOverlay.hidden = false;
  placeScannerWindow();
}

function hideScannerWindow() {
  scannerOverlay.hidden = true;
  scannerDrag = null;
}

function closeCamera() {
  stopAutoScan();
  stopCameraTracks();
  scannerLive = false;
  cameraSelect.disabled = true;
  scannerCapture.disabled = true;
  hideScannerWindow();
  scannerStart.disabled = false;
  setStatus(scannerStatus, "");
}

const VIEWFINDER_FILL = 0.96;

function layoutViewfinder() {
  if (!scannerFrame || scannerOverlay.hidden) return;
  const stageW = scannerStage.clientWidth;
  const stageH = scannerStage.clientHeight;
  if (!stageW || !stageH) return;

  const videoW = scannerVideo.videoWidth || stageW;
  const videoH = scannerVideo.videoHeight || stageH;
  const scale = Math.min(stageW / videoW, stageH / videoH);
  const shownW = videoW * scale;
  const shownH = videoH * scale;
  const offsetX = (stageW - shownW) / 2;
  const offsetY = (stageH - shownH) / 2;
  const cardRatio = 63 / 88;
  let frameH = shownH * VIEWFINDER_FILL;
  let frameW = frameH * cardRatio;
  if (frameW > shownW * VIEWFINDER_FILL) {
    frameW = shownW * VIEWFINDER_FILL;
    frameH = frameW / cardRatio;
  }

  scannerFrame.style.width = `${frameW}px`;
  scannerFrame.style.height = `${frameH}px`;
  scannerFrame.style.left = `${offsetX + (shownW - frameW) / 2}px`;
  scannerFrame.style.top = `${offsetY + (shownH - frameH) / 2}px`;
}

const AUTO_SAMPLE_MS = 140;
const AUTO_READY_NEEDED = 7;
const AUTO_CLEAR_NEEDED = 5;
let autoScanTimer = 0;
let autoReadyCount = 0;
let autoClearCount = 0;
let autoHoldUntilClear = false;
let autoCaptureBusy = false;
let autoCanvas = null;

function viewfinderVideoRect() {
  const videoW = scannerVideo.videoWidth;
  const videoH = scannerVideo.videoHeight;
  if (!videoW || !videoH) return null;
  const cardRatio = 63 / 88;
  let frameH = videoH * VIEWFINDER_FILL;
  let frameW = frameH * cardRatio;
  if (frameW > videoW * VIEWFINDER_FILL) {
    frameW = videoW * VIEWFINDER_FILL;
    frameH = frameW / cardRatio;
  }
  return {
    x: (videoW - frameW) / 2,
    y: (videoH - frameH) / 2,
    w: frameW,
    h: frameH,
    videoW,
    videoH,
  };
}

function sampleGray(data, width, x, y) {
  const i = (y * width + x) * 4;
  return data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
}

function regionStats(data, width, height, left, top, right, bottom) {
  const x0 = Math.max(1, Math.floor(left));
  const y0 = Math.max(1, Math.floor(top));
  const x1 = Math.min(width - 2, Math.ceil(right));
  const y1 = Math.min(height - 2, Math.ceil(bottom));
  let sum = 0;
  let sumSq = 0;
  let sharpSum = 0;
  let sharpSq = 0;
  let count = 0;
  let sharpCount = 0;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const value = sampleGray(data, width, x, y);
      sum += value;
      sumSq += value * value;
      count += 1;
      const lap =
        sampleGray(data, width, x, y - 1) +
        sampleGray(data, width, x, y + 1) +
        sampleGray(data, width, x - 1, y) +
        sampleGray(data, width, x + 1, y) -
        4 * value;
      sharpSum += lap;
      sharpSq += lap * lap;
      sharpCount += 1;
    }
  }
  if (!count) return { mean: 0, variance: 0, sharpness: 0 };
  const mean = sum / count;
  const sharpMean = sharpCount ? sharpSum / sharpCount : 0;
  return {
    mean,
    variance: sumSq / count - mean * mean,
    sharpness: sharpCount ? sharpSq / sharpCount - sharpMean * sharpMean : 0,
  };
}

function sideEdgeEnergy(data, width, height, left, top, right, bottom, side) {
  let sum = 0;
  let count = 0;
  if (side === "top" || side === "bottom") {
    const y = Math.max(1, Math.min(height - 2, Math.round(side === "top" ? top + 2 : bottom - 2)));
    for (let x = Math.floor(left) + 2; x <= Math.ceil(right) - 2; x += 1) {
      sum += Math.abs(sampleGray(data, width, x, y) - sampleGray(data, width, x, y + (side === "top" ? -2 : 2)));
      count += 1;
    }
  } else {
    const x = Math.max(1, Math.min(width - 2, Math.round(side === "left" ? left + 2 : right - 2)));
    for (let y = Math.floor(top) + 2; y <= Math.ceil(bottom) - 2; y += 1) {
      sum += Math.abs(sampleGray(data, width, x, y) - sampleGray(data, width, x + (side === "left" ? -2 : 2), y));
      count += 1;
    }
  }
  return count ? sum / count : 0;
}

function frameSkinRatio(data, width, left, top, right, bottom) {
  let skin = 0;
  let count = 0;
  for (let y = Math.floor(top); y <= Math.ceil(bottom); y += 1) {
    for (let x = Math.floor(left); x <= Math.ceil(right); x += 1) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15) skin += 1;
      count += 1;
    }
  }
  return count ? skin / count : 0;
}

function contentBounds(data, width, height, left, top, right, bottom, background) {
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let hits = 0;
  const x0 = Math.max(1, Math.floor(left));
  const y0 = Math.max(1, Math.floor(top));
  const x1 = Math.min(width - 2, Math.ceil(right));
  const y1 = Math.min(height - 2, Math.ceil(bottom));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const value = sampleGray(data, width, x, y);
      const contrast =
        Math.abs(value - sampleGray(data, width, x + 1, y)) +
        Math.abs(value - sampleGray(data, width, x, y + 1));
      if (Math.abs(value - background) < 18 && contrast < 16) continue;
      hits += 1;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (!hits) return null;
  return { minX, minY, maxX, maxY, hits, width: maxX - minX + 1, height: maxY - minY + 1 };
}

function verticalEdgeScore(data, width, x, y0, y1) {
  let sum = 0;
  let count = 0;
  for (let y = y0; y <= y1; y += 1) {
    sum += Math.abs(sampleGray(data, width, x + 1, y) - sampleGray(data, width, x - 1, y));
    count += 1;
  }
  return count ? sum / count : 0;
}

function horizontalEdgeScore(data, width, y, x0, x1) {
  let sum = 0;
  let count = 0;
  for (let x = x0; x <= x1; x += 1) {
    sum += Math.abs(sampleGray(data, width, x, y + 1) - sampleGray(data, width, x, y - 1));
    count += 1;
  }
  return count ? sum / count : 0;
}

function strongestEdge(scores) {
  return scores.reduce((best, item) => (item.score > best.score ? item : best), { score: 0, at: 0 });
}

function analyzeCardFrame() {
  const rect = viewfinderVideoRect();
  if (!rect) return { present: false, focused: false, complete: false, ready: false, reason: "autoNeedCard" };
  if (!autoCanvas) autoCanvas = document.createElement("canvas");
  const width = 240;
  const height = Math.max(1, Math.round((rect.videoH / rect.videoW) * width));
  autoCanvas.width = width;
  autoCanvas.height = height;
  const context = autoCanvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(scannerVideo, 0, 0, width, height);
  const image = context.getImageData(0, 0, width, height);
  const scaleX = width / rect.videoW;
  const scaleY = height / rect.videoH;
  const left = Math.round(rect.x * scaleX);
  const top = Math.round(rect.y * scaleY);
  const right = Math.round((rect.x + rect.w) * scaleX);
  const bottom = Math.round((rect.y + rect.h) * scaleY);
  const bandTop = top + Math.round((bottom - top) * 0.14);
  const bandBottom = top + Math.round((bottom - top) * 0.62);
  const midX = Math.round((left + right) / 2);
  const leftScores = [];
  const rightScores = [];
  for (let x = left + 2; x < midX; x += 1) {
    leftScores.push({ score: verticalEdgeScore(image.data, width, x, bandTop, bandBottom), at: x });
  }
  for (let x = midX; x < right - 2; x += 1) {
    rightScores.push({ score: verticalEdgeScore(image.data, width, x, bandTop, bandBottom), at: x });
  }
  const leftEdge = strongestEdge(leftScores);
  const rightEdge = strongestEdge(rightScores);
  const margin = Math.max(4, Math.round((right - left) * 0.12));
  const baselineScores = leftScores
    .concat(rightScores)
    .filter((item) => item.at <= left + margin || item.at >= right - margin)
    .map((item) => item.score)
    .sort((a, b) => a - b);
  const baseline = baselineScores.length ? baselineScores[Math.floor(baselineScores.length / 2)] : 0;
  const edgeNeed = Math.max(16, baseline * 2.4);
  const cardLeft = leftEdge.at;
  const cardRight = rightEdge.at;
  const topScores = [];
  const bottomScores = [];
  const midY = Math.round((top + bottom) / 2);
  if (cardRight - cardLeft > 12) {
    for (let y = top + 2; y < top + Math.round((bottom - top) * 0.4); y += 1) {
      topScores.push({ score: horizontalEdgeScore(image.data, width, y, cardLeft + 3, cardRight - 3), at: y });
    }
    for (let y = top + Math.round((bottom - top) * 0.55); y < bottom - 2; y += 1) {
      bottomScores.push({ score: horizontalEdgeScore(image.data, width, y, cardLeft + 3, cardRight - 3), at: y });
    }
  }
  const topEdge = strongestEdge(topScores);
  const bottomEdge = strongestEdge(bottomScores);
  const cardTop = topEdge.at;
  const cardBottom = bottomEdge.at;
  const cardW = cardRight - cardLeft;
  const cardH = cardBottom - cardTop;
  const aspect = cardH > 0 ? cardW / cardH : 0;
  const box = regionStats(image.data, width, height, cardLeft + 2, cardTop + 2, cardRight - 2, cardBottom - 2);
  const skinRatio = frameSkinRatio(image.data, width, left, top, right, bottom);
  const edgesFound =
    leftEdge.score >= edgeNeed &&
    rightEdge.score >= edgeNeed &&
    topEdge.score >= edgeNeed * 0.75 &&
    bottomEdge.score >= edgeNeed * 0.7;
  const cardLike = aspect >= 0.58 && aspect <= 0.86 && cardW >= 28 && cardH >= 40;
  const faceLike = skinRatio >= 0.48 && !cardLike;
  const present = edgesFound && cardLike && !faceLike;
  const focused = box.sharpness >= 28;
  const complete =
    present &&
    cardLeft >= left + 2 &&
    cardRight <= right - 2 &&
    cardTop >= top + 2 &&
    cardBottom <= bottom - 2;
  const ready = present && focused && complete;
  let reason = "cameraReady";
  if (!present) reason = "autoNeedCard";
  else if (!complete) reason = "autoNeedFit";
  else if (!focused) reason = "autoNeedFocus";
  return {
    present,
    focused,
    complete,
    ready,
    reason,
    sharpness: box.sharpness,
    aspect,
    skinRatio,
    edges: [leftEdge.score, rightEdge.score, topEdge.score, bottomEdge.score],
    box: [cardLeft, cardTop, cardRight, cardBottom],
  };
}

function stopAutoScan() {
  if (autoScanTimer) clearInterval(autoScanTimer);
  autoScanTimer = 0;
  autoReadyCount = 0;
  autoClearCount = 0;
  autoHoldUntilClear = false;
  autoCaptureBusy = false;
  if (scannerFrame) scannerFrame.classList.remove("ready");
}

function startAutoScan() {
  stopAutoScan();
  autoScanTimer = setInterval(tickAutoScan, AUTO_SAMPLE_MS);
}

async function tickAutoScan() {
  if (!scannerLive || autoCaptureBusy) return;
  const analysis = analyzeCardFrame();
  scannerFrame.classList.toggle("ready", analysis.ready && !autoHoldUntilClear);

  if (autoHoldUntilClear) {
    if (!analysis.present) {
      autoClearCount += 1;
      if (autoClearCount >= AUTO_CLEAR_NEEDED) {
        autoHoldUntilClear = false;
        autoClearCount = 0;
        autoReadyCount = 0;
      }
    } else {
      autoClearCount = 0;
    }
    setStatus(scannerStatus, t("autoHold"));
    return;
  }

  if (!analysis.ready) {
    autoReadyCount = 0;
    setStatus(scannerStatus, t(analysis.reason));
    return;
  }

  autoReadyCount += 1;
  setStatus(scannerStatus, t("cameraReady"), "ok");
  if (autoReadyCount < AUTO_READY_NEEDED) return;
  autoCaptureBusy = true;
  autoReadyCount = 0;
  try {
    await captureAndUpload();
    autoHoldUntilClear = true;
    autoClearCount = 0;
  } finally {
    autoCaptureBusy = false;
  }
}

function captureFrame() {
  const width = scannerVideo.videoWidth;
  const height = scannerVideo.videoHeight;
  if (!width || !height) return Promise.reject(new Error(t("captureFailed")));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.drawImage(scannerVideo, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(t("captureFailed")));
          return;
        }
        resolve(new File([blob], `scan-${Date.now()}.jpg`, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.92
    );
  });
}

async function uploadOnePhoto(file) {
  const body = new FormData();
  body.append("photos", file);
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
    if (event.type === "card") {
      if (event.card) {
        upsertCatalogCard(event.card);
        enqueuePriceCheck(event.card);
      }
      finished = event.done || finished + 1;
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
  return finished || 1;
}

async function processQueue() {
  if (queueRunning) return;
  queueRunning = true;
  setUploadBusy(true);
  while (photoQueue.length) {
    const file = photoQueue.shift();
    queueCurrentName = file.name || "";
    updateQueueUi();
    try {
      queueSaved += await uploadOnePhoto(file);
    } catch (err) {
      queueError = requestErrorMessage(err, t("couldNotUpload"));
      if (isNetworkError(err)) showToast(queueError);
    }
    queueDone += 1;
    updateQueueUi();
  }
  queueRunning = false;
  setUploadBusy(false);
  if (photoQueue.length) {
    processQueue();
    return;
  }
  hideUploadProgress();
  await loadCatalog();
  if (queueError) {
    setStatus(uploadStatus, queueError, "err");
  } else if (queueSaved) {
    const message = queueSaved === 1 ? t("cardSaved") : t("cardsSaved", { n: queueSaved });
    setStatus(uploadStatus, message, "ok");
    if (scannerLive) setStatus(scannerStatus, t("cameraReady"), "ok");
  }
  queueDone = 0;
  queueTotal = 0;
  queueCurrentName = "";
}

languageSelect.addEventListener("change", () => {
  currentLanguage = languageSelect.value;
  localStorage.setItem(LANGUAGE_KEY, currentLanguage);
  applyStaticLanguage();
  renderCards(catalogCards);
  if (queueRunning || photoQueue.length) updateQueueUi();
  else if (scannerLive) setStatus(scannerStatus, t("cameraReady"), "ok");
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

function fillCardDetail(card) {
  if (!card) return;
  const shownName = displayName(card);
  cardDetail.dataset.id = card.id;
  cardDetailImage.src = card.displayImageUrl || card.photoUrl || "";
  cardDetailImage.alt = shownName ? t("namedCard", { name: shownName }) : t("cardPhoto");
  cardDetail.querySelector(".card-detail-name").textContent = shownName || t("cardPhoto");
  const chineseName = cardDetail.querySelector(".chinese-name");
  if (card.nameZh) {
    chineseName.hidden = false;
    chineseName.className = "chinese-name zh-original";
    chineseName.textContent = card.nameZh;
  } else {
    chineseName.hidden = true;
    chineseName.textContent = "";
  }
  const matchStatus = cardDetail.querySelector(".match-status");
  const matchedLabelHidden = card.matchStatus === "matched";
  matchStatus.hidden = matchedLabelHidden;
  matchStatus.textContent = matchedLabelHidden ? "" : matchLabel(card);
  matchStatus.dataset.status = card.matchStatus || "";
  fillMeta(cardDetail, card);
  for (const el of cardDetail.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
}

function openCardDetail(card) {
  if (!card) return;
  cardDetailId = card.id;
  fillCardDetail(card);
  cardDetail.hidden = false;
}

function closeCardDetail() {
  cardDetail.hidden = true;
  cardDetailId = "";
  cardDetailImage.removeAttribute("src");
  cardDetailImage.alt = "";
}

cardDetailClose.addEventListener("click", () => {
  closeCardDetail();
});

cardDetail.addEventListener("click", (event) => {
  if (event.target === cardDetail) closeCardDetail();
});

function setMenuOpen(open) {
  menuPanel.hidden = !open;
  menuButton.setAttribute("aria-expanded", open ? "true" : "false");
}

function openUploadWindow() {
  setMenuOpen(false);
  closeManualWindow();
  uploadOverlay.hidden = false;
  setStatus(uploadStatus, "");
}

function closeUploadWindow() {
  uploadOverlay.hidden = true;
}

function openManualWindow() {
  setMenuOpen(false);
  closeUploadWindow();
  manualOverlay.hidden = false;
  setStatus(manualStatus, "");
  manualSetCode.focus();
}

function closeManualWindow() {
  manualOverlay.hidden = true;
}

uploadForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!photoInput.files.length) {
    setStatus(uploadStatus, t("choosePhotosFirst"), "err");
    return;
  }

  const files = [...photoInput.files];
  if (files.length > 100) {
    setStatus(uploadStatus, t("couldNotUpload"), "err");
    return;
  }
  enqueuePhotos(files);
  photoInput.value = "";
  setStatus(uploadStatus, files.length === 1 ? t("queuedShot") : t("queuedPhotos", { n: files.length }), "ok");
  closeUploadWindow();
});

menuButton.addEventListener("click", (event) => {
  event.stopPropagation();
  setMenuOpen(menuPanel.hidden);
});

menuUpload.addEventListener("click", () => {
  openUploadWindow();
});

menuManual.addEventListener("click", () => {
  openManualWindow();
});

manualClose.addEventListener("click", () => {
  closeManualWindow();
});

manualForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const setCode = manualSetCode.value.trim();
  const collectorNumber = manualCollectorNumber.value.trim();
  if (!setCode || !collectorNumber) {
    setStatus(manualStatus, t("needSetAndNumber"), "err");
    return;
  }

  manualButton.disabled = true;
  setStatus(manualStatus, t("lookingUpCard"));
  try {
    const response = await fetch("/api/cards/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setCode, collectorNumber }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(translateServerMessage(data.error) || t("couldNotAdd"));
    if (data.card) {
      upsertCatalogCard(data.card);
      enqueuePriceCheck(data.card);
      await loadCatalog();
    }
    manualForm.reset();
    closeManualWindow();
  } catch (err) {
    showRequestError(err, t("couldNotAdd"), manualStatus);
  } finally {
    manualButton.disabled = false;
  }
});

menuEvolution.addEventListener("click", async () => {
  setMenuOpen(false);
  setStatus(catalogStatus, t("findingEvolutionPairs"));
  menuEvolution.disabled = true;
  try {
    const response = await fetch("/api/evolution-pairs", { method: "POST" });
    const data = await response.json();
    if (!response.ok) throw new Error(translateServerMessage(data.error) || t("couldNotFindEvolutionPairs"));
    const pairCount = Number(data.pairCount) || 0;
    setStatus(catalogStatus, "");
    showToast(t("evolutionPairsFound", { n: pairCount }));
    await loadCatalog();
  } catch (err) {
    showRequestError(err, t("couldNotFindEvolutionPairs"), catalogStatus);
  } finally {
    menuEvolution.disabled = false;
  }
});

menuArchive.addEventListener("click", async () => {
  setMenuOpen(false);
  setStatus(catalogStatus, t("archivingCatalog"));
  menuArchive.disabled = true;
  try {
    const response = await fetch("/api/archive");
    if (!response.ok) {
      let message = t("couldNotArchive");
      try {
        const payload = await response.json();
        if (payload && payload.error) message = translateServerMessage(payload.error);
      } catch (_err) {
        // Keep the default archive error if the response is not JSON.
      }
      throw new Error(message);
    }
    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") || "";
    const match = /filename="([^"]+)"/.exec(disposition);
    const filename = match ? match[1] : "pokedeck-catalog.zip";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus(catalogStatus, "");
    showToast(t("catalogArchived"));
  } catch (err) {
    showRequestError(err, t("couldNotArchive"), catalogStatus);
  } finally {
    menuArchive.disabled = false;
  }
});

uploadClose.addEventListener("click", () => {
  closeUploadWindow();
});

document.addEventListener("click", (event) => {
  if (!menuPanel.hidden && !event.target.closest(".app-menu")) setMenuOpen(false);
});

scannerStart.addEventListener("click", async () => {
  setMenuOpen(false);
  closeManualWindow();
  showScannerWindow();
  setStatus(scannerStatus, t("openingCamera"));
  scannerStart.disabled = true;
  try {
    await openCamera(readSavedCamera());
  } catch (err) {
    stopAutoScan();
    stopCameraTracks();
    scannerLive = false;
    cameraSelect.disabled = true;
    scannerCapture.disabled = true;
    setStatus(scannerStatus, cameraErrorMessage(err), "err");
  }
});

scannerStop.addEventListener("click", () => {
  closeCamera();
});

scannerWindowHead.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || event.target.closest("button")) return;
  const rect = scannerWindow.getBoundingClientRect();
  scannerDrag = {
    pointerId: event.pointerId,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
  };
  scannerWindowHead.setPointerCapture(event.pointerId);
});

scannerWindowHead.addEventListener("pointermove", (event) => {
  if (!scannerDrag || event.pointerId !== scannerDrag.pointerId) return;
  const pos = clampScannerWindow(event.clientX - scannerDrag.offsetX, event.clientY - scannerDrag.offsetY);
  scannerWindow.style.left = `${pos.left}px`;
  scannerWindow.style.top = `${pos.top}px`;
});

function endScannerDrag(event) {
  if (!scannerDrag || event.pointerId !== scannerDrag.pointerId) return;
  scannerDrag = null;
}

scannerWindowHead.addEventListener("pointerup", endScannerDrag);
scannerWindowHead.addEventListener("pointercancel", endScannerDrag);

cameraSelect.addEventListener("change", async () => {
  if (!scannerLive) return;
  const deviceId = cameraSelect.value;
  saveCamera(deviceId);
  setStatus(scannerStatus, t("openingCamera"));
  try {
    await openCamera(deviceId);
  } catch (err) {
    stopAutoScan();
    stopCameraTracks();
    scannerLive = false;
    cameraSelect.disabled = true;
    scannerCapture.disabled = true;
    setStatus(scannerStatus, cameraErrorMessage(err), "err");
  }
});

async function captureAndUpload() {
  if (!scannerLive) return;
  try {
    const file = await captureFrame();
    enqueuePhotos([file]);
    autoHoldUntilClear = true;
    autoClearCount = 0;
    autoReadyCount = 0;
    setStatus(scannerStatus, t("queuedShot"), "ok");
  } catch (err) {
    setStatus(scannerStatus, err.message || t("captureFailed"), "err");
  }
}

function isSpaceKey(event) {
  return event.code === "Space" || event.key === " " || event.key === "Spacebar";
}

function spaceTargetUsesKey(target) {
  if (!target || target === document.body || target === document.documentElement) return false;
  if (target.isContentEditable) return true;
  const tag = String(target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select" || tag === "button" || tag === "a") return true;
  const role = String(target.getAttribute("role") || "").toLowerCase();
  return role === "button" || role === "textbox" || role === "combobox" || role === "listbox" || role === "menuitem";
}

scannerCapture.addEventListener("click", () => {
  captureAndUpload();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !cardDetail.hidden) {
    event.preventDefault();
    closeCardDetail();
    return;
  }
  if (event.key === "Escape" && !menuPanel.hidden) {
    event.preventDefault();
    setMenuOpen(false);
    return;
  }
  if (event.key === "Escape" && !uploadOverlay.hidden) {
    event.preventDefault();
    closeUploadWindow();
    return;
  }
  if (event.key === "Escape" && !manualOverlay.hidden) {
    event.preventDefault();
    closeManualWindow();
    return;
  }
  if (event.key === "Escape" && !scannerOverlay.hidden) {
    event.preventDefault();
    closeCamera();
    return;
  }
  if (!isSpaceKey(event) || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (!scannerLive) return;
  if (spaceTargetUsesKey(event.target)) return;
  event.preventDefault();
  captureAndUpload();
});

if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
  navigator.mediaDevices.addEventListener("devicechange", () => {
    if (scannerLive) listCameras().catch(() => {});
  });
}

window.addEventListener("pagehide", () => {
  stopCameraTracks();
});

scannerVideo.addEventListener("loadedmetadata", layoutViewfinder);
window.addEventListener("resize", () => {
  layoutViewfinder();
  if (!scannerOverlay.hidden) {
    const rect = scannerWindow.getBoundingClientRect();
    const pos = clampScannerWindow(rect.left, rect.top);
    scannerWindow.style.left = `${pos.left}px`;
    scannerWindow.style.top = `${pos.top}px`;
  }
});

applyStaticLanguage();
loadCatalog();
cameraSelect.disabled = true;
scannerCapture.disabled = true;
