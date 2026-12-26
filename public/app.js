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

function fillCard(article, card) {
  article.dataset.id = card.id;
  const img = article.querySelector(".card-photo");
  img.src = card.photoUrl;
  img.alt = card.name ? `Фото карты ${card.name}` : "Фото карты";
  article.querySelector('[name="name"]').value = card.name || "";
  article.querySelector('[name="setCode"]').value = card.setCode || "";
  article.querySelector('[name="collectorNumber"]').value = card.collectorNumber || "";
  article.querySelector('[name="quantity"]').value = String(card.quantity || 1);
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
    renderCards(data.cards || []);
    setStatus(catalogStatus, "");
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
  setStatus(uploadStatus, "Сохранение фото…");
  try {
    const response = await fetch("/api/cards", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Не удалось загрузить фото");
    photoInput.value = "";
    const n = (data.cards || []).length;
    setStatus(uploadStatus, n === 1 ? "Фото сохранено" : `Сохранено фото: ${n}`, "ok");
    await loadCatalog();
  } catch (err) {
    setStatus(uploadStatus, err.message, "err");
  } finally {
    uploadButton.disabled = false;
  }
});

loadCatalog();
