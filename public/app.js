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

let pollTimer = 0;

function setStatus(el, message, kind) {
  el.textContent = message || "";
  el.classList.toggle("ok", kind === "ok");
  el.classList.toggle("err", kind === "err");
}

function cardsWord(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "карта";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "карты";
  return "карт";
}

function updateCount(n) {
  countEl.textContent = `${n} ${cardsWord(n)}`;
}

function matchLabel(card) {
  if (card.matchStatus === "matched") return "Определена по каталогу CardDex";
  if (card.matchStatus === "needs_confirmation") return card.matchNote || "Нужно подтвердить совпадение";
  if (card.matchStatus === "pending") return "Определяем карту…";
  if (card.matchStatus === "unmatched") return card.matchNote || "Карту нужно указать вручную";
  return card.matchNote || "";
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
    const raw = card[field] == null ? "" : String(card[field]).trim();
    const translated = field === "evolvesFrom" ? String(card.evolvesFromRu || "").trim() : "";
    const value = translated || raw;
    el.replaceChildren();
    if (value) {
      const main = document.createElement("span");
      main.textContent = value;
      el.append(main);
      if (translated && raw && translated !== raw) {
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

function appendTranslated(parent, russian, chinese, className) {
  const original = String(chinese || "").trim();
  const translated = String(russian || "").trim();
  const mainText = translated || original;
  if (!mainText) return;
  const line = document.createElement("p");
  if (className) line.className = className;
  line.textContent = mainText;
  parent.append(line);
  if (translated && original && translated !== original) {
    const zh = document.createElement("p");
    zh.className = "zh-original";
    zh.textContent = original;
    parent.append(zh);
  }
}

function fillGameText(article, card) {
  const abilities = article.querySelector('[data-game="abilities"]');
  const attacks = article.querySelector('[data-game="attacks"]');
  const rules = article.querySelector('[data-game="rules"]');
  const abilityRows = Array.isArray(card.abilities) ? card.abilities : [];
  const attackRows = Array.isArray(card.attacks) ? card.attacks : [];
  let showedTranslation = false;

  abilities.replaceChildren();
  abilities.hidden = abilityRows.length === 0;
  if (abilityRows.length) {
    const title = document.createElement("p");
    title.className = "game-title";
    title.textContent = "Способности";
    abilities.append(title);
    for (const ability of abilityRows) {
      const label = ability.labelRu || ability.label || "";
      const name = ability.nameRu || ability.name || "";
      const line = document.createElement("p");
      line.textContent = [label, name].filter(Boolean).join(": ");
      abilities.append(line);
      const chineseHead = [ability.label, ability.name].filter(Boolean).join(": ");
      if ((ability.labelRu || ability.nameRu) && chineseHead && line.textContent !== chineseHead) {
        const zh = document.createElement("p");
        zh.className = "zh-original";
        zh.textContent = chineseHead;
        abilities.append(zh);
        showedTranslation = true;
      }
      if (ability.text) {
        appendTranslated(abilities, ability.textRu, ability.text, "game-detail");
        if (ability.textRu) showedTranslation = true;
      }
    }
  }

  attacks.replaceChildren();
  attacks.hidden = attackRows.length === 0;
  if (attackRows.length) {
    const title = document.createElement("p");
    title.className = "game-title";
    title.textContent = "Атаки";
    attacks.append(title);
    for (const attack of attackRows) {
      const cost = Array.isArray(attack.cost) && attack.cost.length ? attack.cost.join(" + ") : "";
      const displayName = attack.nameRu || attack.name || "";
      const line = document.createElement("p");
      line.textContent = [displayName, cost, attack.damage].filter(Boolean).join(" · ");
      attacks.append(line);
      if (attack.nameRu && attack.name && attack.nameRu !== attack.name) {
        const zh = document.createElement("p");
        zh.className = "zh-original";
        zh.textContent = attack.name;
        attacks.append(zh);
        showedTranslation = true;
      }
      if (attack.text) {
        appendTranslated(attacks, attack.textRu, attack.text, "game-detail");
        if (attack.textRu) showedTranslation = true;
      }
    }
  }

  rules.replaceChildren();
  rules.hidden = !card.rulesText;
  if (card.rulesText) {
    const title = document.createElement("p");
    title.className = "game-title";
    title.textContent = "Текст карты";
    rules.append(title);
    appendTranslated(rules, card.rulesTextRu, card.rulesText, "game-detail");
    if (card.rulesTextRu) showedTranslation = true;
  }

  if (showedTranslation || card.evolvesFromRu) {
    const note = document.createElement("p");
    note.className = "zh-original";
    note.textContent = "Машинный перевод";
    if (!rules.hidden) rules.append(note);
    else if (!attacks.hidden) attacks.append(note);
    else if (!abilities.hidden) abilities.append(note);
  }
}

function fillCard(article, card) {
  article.dataset.id = card.id;
  const img = article.querySelector(".card-photo");
  img.src = card.displayImageUrl || card.photoUrl;
  img.alt = card.name ? `Карта ${card.name}` : "Фото карты";

  const ownerWrap = article.querySelector(".owner-photo-wrap");
  const ownerImg = article.querySelector(".owner-photo");
  ownerImg.src = card.photoUrl;
  ownerImg.alt = "Загруженное фото карты";
  ownerWrap.hidden = !card.catalogImageUrl;

  article.querySelector('[name="name"]').value = card.name || "";
  const chineseName = article.querySelector(".chinese-name");
  if (card.nameZh && card.nameZh !== card.name) {
    chineseName.hidden = false;
    chineseName.textContent = `Китайское название: ${card.nameZh}`;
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
    title.textContent = "Возможные совпадения";
    box.append(title);
    for (const candidate of candidates) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "candidate";
      button.dataset.catalogId = candidate.id;
      const label = [candidate.nameEn || candidate.name, candidate.setCode, candidate.collectorNumber].filter(Boolean).join(" · ");
      button.textContent = `Подтвердить: ${label}`;
      box.append(button);
    }
  }
}

function renderCards(cards) {
  cardGrid.replaceChildren();
  emptyState.hidden = cards.length > 0;
  updateCount(cards.length);

  for (const card of cards) {
    const node = cardTemplate.content.firstElementChild.cloneNode(true);
    fillCard(node, card);
    const form = node.querySelector(".card-fields");
    const status = node.querySelector(".card-status");

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setStatus(status, "Сохранение…");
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
        if (!response.ok) throw new Error(data.error || "Не удалось сохранить");
        fillCard(node, data.card);
        setStatus(status, "Сохранено", "ok");
      } catch (err) {
        setStatus(status, err.message, "err");
      }
    });

    node.querySelector(".lookup-price").addEventListener("click", async () => {
      const button = node.querySelector(".lookup-price");
      button.disabled = true;
      setStatus(status, "Ищем цену…");
      try {
        const response = await fetch(`/api/cards/${card.id}/price`, { method: "POST" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Не удалось узнать цену");
        if (!data.found) {
          setStatus(status, data.message || "Цена не найдена", "err");
          return;
        }
        fillCard(node, data.card);
        setStatus(status, "Цена сохранена", "ok");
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
      setStatus(status, "Подтверждение…");
      try {
        const response = await fetch(`/api/cards/${card.id}/confirm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ catalogId: button.dataset.catalogId }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Не удалось подтвердить карту");
        if (data.card && data.card.id !== card.id) {
          await loadCatalog();
        } else {
          fillCard(node, data.card);
        }
        setStatus(status, "Совпадение подтверждено", "ok");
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
      setStatus(status, "Удаление…");
      try {
        const response = await fetch(`/api/cards/${card.id}`, { method: "DELETE" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Не удалось удалить карту");
        await loadCatalog();
        setStatus(catalogStatus, "Карта удалена", "ok");
      } catch (err) {
        confirmDelete.disabled = false;
        setStatus(status, err.message, "err");
      }
    });

    cardGrid.append(node);
  }
}

async function loadCatalog() {
  setStatus(catalogStatus, "Загрузка каталога…");
  try {
    const response = await fetch("/api/cards");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Не удалось открыть каталог");
    const cards = data.cards || [];
    renderCards(cards);
    const pending = cards.some((card) => !card.matchStatus || card.matchStatus === "pending");
    if (pending) {
      setStatus(catalogStatus, "Заполняем карточки по каталогу…");
      clearTimeout(pollTimer);
      pollTimer = setTimeout(loadCatalog, 1500);
    } else {
      setStatus(catalogStatus, "");
    }
  } catch (err) {
    setStatus(catalogStatus, err.message, "err");
  }
}

photoInput.addEventListener("change", () => {
  const n = photoInput.files.length;
  if (n === 0) {
    setStatus(uploadStatus, "");
    return;
  }
  setStatus(uploadStatus, n === 1 ? "Выбрано 1 фото" : `Выбрано фото: ${n}`);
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
    setStatus(uploadStatus, "Сначала выберите фото", "err");
    return;
  }

  const body = new FormData();
  for (const file of photoInput.files) {
    body.append("photos", file);
  }

  uploadButton.disabled = true;
  setStatus(uploadStatus, "Сохранение и определение карты…");
  try {
    const response = await fetch("/api/cards", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Не удалось загрузить фото");
    photoInput.value = "";
    const n = (data.cards || []).length;
    setStatus(uploadStatus, n === 1 ? "Карта сохранена" : `Сохранено карт: ${n}`, "ok");
    await loadCatalog();
  } catch (err) {
    setStatus(uploadStatus, err.message, "err");
  } finally {
    uploadButton.disabled = false;
  }
});

loadCatalog();
