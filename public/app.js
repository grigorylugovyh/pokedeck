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

function updateCount(n) {
  countEl.textContent = n === 1 ? "1 card" : `${n} cards`;
}

function matchLabel(card) {
  if (card.matchStatus === "matched") return "Identified from the CardDex catalog";
  if (card.matchStatus === "needs_confirmation") return card.matchNote || "Confirm the catalog match";
  if (card.matchStatus === "pending") return "Identifying card…";
  if (card.matchStatus === "unmatched") return card.matchNote || "Enter the card details by hand";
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
    const translated = field === "evolvesFrom" ? String(card.evolvesFromEn || "").trim() : "";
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

function appendTranslated(parent, english, chinese, className) {
  const original = String(chinese || "").trim();
  const translated = String(english || "").trim();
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
  let showedEnglish = false;

  abilities.replaceChildren();
  abilities.hidden = abilityRows.length === 0;
  if (abilityRows.length) {
    const title = document.createElement("p");
    title.className = "game-title";
    title.textContent = "Abilities";
    abilities.append(title);
    for (const ability of abilityRows) {
      const label = ability.labelEn || ability.label || "";
      const name = ability.nameEn || ability.name || "";
      const line = document.createElement("p");
      line.textContent = [label, name].filter(Boolean).join(": ");
      abilities.append(line);
      const chineseHead = [ability.label, ability.name].filter(Boolean).join(": ");
      if ((ability.labelEn || ability.nameEn) && chineseHead && line.textContent !== chineseHead) {
        const zh = document.createElement("p");
        zh.className = "zh-original";
        zh.textContent = chineseHead;
        abilities.append(zh);
        showedEnglish = true;
      }
      if (ability.text) {
        appendTranslated(abilities, ability.textEn, ability.text, "game-detail");
        if (ability.textEn) showedEnglish = true;
      }
    }
  }

  attacks.replaceChildren();
  attacks.hidden = attackRows.length === 0;
  if (attackRows.length) {
    const title = document.createElement("p");
    title.className = "game-title";
    title.textContent = "Attacks";
    attacks.append(title);
    for (const attack of attackRows) {
      const cost = Array.isArray(attack.cost) && attack.cost.length ? attack.cost.join(" + ") : "";
      const displayName = attack.nameEn || attack.name || "";
      const line = document.createElement("p");
      line.textContent = [displayName, cost, attack.damage].filter(Boolean).join(" · ");
      attacks.append(line);
      if (attack.nameEn && attack.name && attack.nameEn !== attack.name) {
        const zh = document.createElement("p");
        zh.className = "zh-original";
        zh.textContent = attack.name;
        attacks.append(zh);
        showedEnglish = true;
      }
      if (attack.text) {
        appendTranslated(attacks, attack.textEn, attack.text, "game-detail");
        if (attack.textEn) showedEnglish = true;
      }
    }
  }

  rules.replaceChildren();
  rules.hidden = !card.rulesText;
  if (card.rulesText) {
    const title = document.createElement("p");
    title.className = "game-title";
    title.textContent = "Card text";
    rules.append(title);
    appendTranslated(rules, card.rulesTextEn, card.rulesText, "game-detail");
    if (card.rulesTextEn) showedEnglish = true;
  }

  if (card.translationMachine && (showedEnglish || card.evolvesFromEn)) {
    const note = document.createElement("p");
    note.className = "zh-original";
    note.textContent = "Machine translation";
    if (!rules.hidden) rules.append(note);
    else if (!attacks.hidden) attacks.append(note);
    else if (!abilities.hidden) abilities.append(note);
  }
}

function fillCard(article, card) {
  article.dataset.id = card.id;
  const img = article.querySelector(".card-photo");
  img.src = card.displayImageUrl || card.photoUrl;
  img.alt = card.name ? `${card.name} card` : "Card photo";

  const ownerWrap = article.querySelector(".owner-photo-wrap");
  const ownerImg = article.querySelector(".owner-photo");
  ownerImg.src = card.photoUrl;
  ownerImg.alt = "Uploaded card photo";
  ownerWrap.hidden = !card.catalogImageUrl;

  article.querySelector('[name="name"]').value = card.name || "";
  const chineseName = article.querySelector(".chinese-name");
  if (card.nameZh && card.nameZh !== card.name) {
    chineseName.hidden = false;
    chineseName.textContent = `Chinese name: ${card.nameZh}`;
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
    title.textContent = "Possible matches";
    box.append(title);
    for (const candidate of candidates) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "candidate";
      button.dataset.catalogId = candidate.id;
      const label = [candidate.nameEn || candidate.name, candidate.setCode, candidate.collectorNumber].filter(Boolean).join(" · ");
      button.textContent = `Confirm: ${label}`;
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
      setStatus(status, "Saving…");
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
        if (!response.ok) throw new Error(data.error || "Could not save");
        fillCard(node, data.card);
        setStatus(status, "Saved", "ok");
      } catch (err) {
        setStatus(status, err.message, "err");
      }
    });

    node.querySelector(".lookup-price").addEventListener("click", async () => {
      const button = node.querySelector(".lookup-price");
      button.disabled = true;
      setStatus(status, "Looking up price…");
      try {
        const response = await fetch(`/api/cards/${card.id}/price`, { method: "POST" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not look up the price");
        if (!data.found) {
          setStatus(status, data.message || "No price found", "err");
          return;
        }
        fillCard(node, data.card);
        setStatus(status, "Price saved", "ok");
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
      setStatus(status, "Confirming…");
      try {
        const response = await fetch(`/api/cards/${card.id}/confirm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ catalogId: button.dataset.catalogId }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not confirm the card");
        if (data.card && data.card.id !== card.id) {
          await loadCatalog();
        } else {
          fillCard(node, data.card);
        }
        setStatus(status, "Match confirmed", "ok");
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
      setStatus(status, "Deleting…");
      try {
        const response = await fetch(`/api/cards/${card.id}`, { method: "DELETE" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not delete the card");
        await loadCatalog();
        setStatus(catalogStatus, "Card deleted", "ok");
      } catch (err) {
        confirmDelete.disabled = false;
        setStatus(status, err.message, "err");
      }
    });

    cardGrid.append(node);
  }
}

async function loadCatalog() {
  setStatus(catalogStatus, "Loading catalog…");
  try {
    const response = await fetch("/api/cards");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not open the catalog");
    const cards = data.cards || [];
    renderCards(cards);
    const pending = cards.some((card) => !card.matchStatus || card.matchStatus === "pending");
    if (pending) {
      setStatus(catalogStatus, "Filling cards from the catalog…");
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
  setStatus(uploadStatus, n === 1 ? "1 photo selected" : `${n} photos selected`);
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
    setStatus(uploadStatus, "Choose photos first", "err");
    return;
  }

  const body = new FormData();
  for (const file of photoInput.files) {
    body.append("photos", file);
  }

  uploadButton.disabled = true;
  setStatus(uploadStatus, "Saving and identifying the card…");
  try {
    const response = await fetch("/api/cards", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not upload the photos");
    photoInput.value = "";
    const n = (data.cards || []).length;
    setStatus(uploadStatus, n === 1 ? "Card saved" : `${n} cards saved`, "ok");
    await loadCatalog();
  } catch (err) {
    setStatus(uploadStatus, err.message, "err");
  } finally {
    uploadButton.disabled = false;
  }
});

loadCatalog();
