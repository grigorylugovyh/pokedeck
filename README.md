# pokedeck

Personal Pokémon TCG collection catalog. The app runs locally on this computer. There are no accounts.

The interface can be switched to Russian, English, or Chinese. The selected language is remembered.

When you upload a photo, the app reads the card and fills fields from the CardDex catalog (`zh-cn`). Price is optional and does not block saving a card. You can look it up separately from the public PriceCharting page for the Chinese printing.

## Run

You need Node.js 18 or newer and Python 3 with RapidOCR and Pillow:

```bat
pip install rapidocr-onnxruntime pillow
npm start
```

You can also run `node server.js`.

Open [http://127.0.0.1:3851](http://127.0.0.1:3851) in the browser. The server listens on `127.0.0.1` and `::1` on port 3851.

If the server is already running, `npm start` says the collection is already running. Open that same address. You do not need to start the server again.

If RapidOCR is unavailable, photos are still saved and the fields can be filled in by hand.

## Where data is stored

After the first upload, the app creates a `data/` folder next to the project:

- `data/photos/` — original card photos
- `data/catalog-images/` — images from CardDex
- `data/collection.json` — collection records
- `data/cache/` — local cache of CardDex, CardCorpus, and machine-translation responses

These files stay on disk after a restart. The `data/` folder is not committed to git.

## What the app can do

- Upload one or more photos. You can choose up to 100 files at a time. JPEG, PNG, WebP, GIF, and HEIC are allowed, each file up to 25 MB, and the whole upload up to 500 MB
- If a photo is sideways or upside down, rotate it upright before catalog search and before the photo is stored. An already upright photo stays unchanged. If the orientation cannot be determined confidently, the photo is left as uploaded
- While photos are being added, the page shows how many are done out of the total and which card is being processed. A card appears in the catalog as soon as it is identified and saved
- If a newly identified card is already in the collection, increase its quantity instead of adding a second record. Match on the same catalog id, or the same set code and collector number when both are known. Do not merge an uncertain upload
- Identify the card automatically and save the English name, Chinese name, set code, number, and other CardDex fields
- Show the card name in the selected language when a translation exists. If CardDex has no translated set name, keep the original set name
- Save game parameters from CardCorpus: HP, type, stage, attacks, abilities, weakness, resistance, retreat cost, and evolution, when the source has them
- Show card text, attacks, abilities, trainer text, and evolves-from names in the selected language, and keep the original Chinese text underneath. Prefer matching CardDex English twin text for the same attack or ability; otherwise translate. Russian Pokémon names use the established Russian species names when those names are known
- Hide empty card fields
- Look up the current price of an identified card and show price, currency, source, and date only after a successful lookup
- Show the catalog image and keep the owner's uploaded photo
- If a match is uncertain, keep the card in the collection and let you confirm or correct it
- Fill cards that were already uploaded the same way, without deleting records
- Delete a card from the collection together with its saved photo, after confirmation
