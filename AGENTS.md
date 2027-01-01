# Agent guidance

Personal local Pokémon TCG collection catalog. Do not change app behavior unless the owner asks.

## Layout

- `server.js` — HTTP server, upload, collection records, photo storage
- `catalog.js` — CardDex lookup, CardCorpus parameters, translations, prices
- `ocr-worker.py` — RapidOCR worker and photo orientation
- `public/` — catalog page, styles, and browser script
- `data/` — local collection data, not for git

`npm start` runs `node server.js`.

## Rules

- Use Node built-ins only. Do not add npm packages.
- Do not commit `data/`, owner photos, catalog images, or cache files.
- Bind `127.0.0.1` and `::1` on port 3851. The catalog address is `http://127.0.0.1:3851`.
- CardDex (`zh-cn`) is the main card source. Do not invent set names or card text.
- Hide empty card fields. Keep the original card text visible.
- If a newly identified card is already in the collection, increase its quantity instead of adding a second record. Do not merge an uncertain upload. Do not change owner quantities unless asked.
- If an uploaded photo is sideways or upside down, rotate it upright before catalog search and before the photo is stored. Leave an already upright photo unchanged. If orientation is not clear, do not guess.
- One upload can add up to 100 photos.
- The interface languages are Russian, English, and Chinese. Keep the original Chinese text visible.
- Price lookup is optional and must not block saving a card.
- Do not use the deleted PowerShell helpers `compare-images.ps1` and `ocr.ps1`. Identification uses `ocr-worker.py`.
- Do not merge a pull request unless the owner asks.
- Do not commit collection data. Commit only when asked.
