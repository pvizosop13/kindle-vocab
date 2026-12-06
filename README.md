# kindle-vocab

Turn the words you highlight on your Kindle into a **personal dictionary you can study on your phone**: a searchable list plus spaced-repetition flashcards. **It runs in the browser: nothing to install, no coding, no accounts.**

🇪🇸 [Léeme en español](README.es.md)

![Dictionary, review and add screens](docs/screenshots/screens.png)

**▶ Open the app: `https://pvizosop13.github.io/kindle-vocab/`** *(do you want your own copy?; see [Publish your own copy](#publish-your-own-copy))*

- Reads Kindle's `My Clippings.txt` **and** the HTML/text exports of the Kindle app.
- Keeps single words, idioms and Latin phrases (up to 4 words by default); ignores long quotations, notes and bookmarks.
- Definitions come from **any chatbot you like**: the app prepares the text to paste and collects the reply. No API keys, no accounts.
- **Your data never leaves your phone**: it is stored in your device's browser. No server, no tracking.
- Works offline once opened, and installs to the home screen like an app.
- Any language you can write definitions in (the app itself is in English and Spanish).

## Before you start: highlight the words

The tool only knows what you **highlight**. While you read, on the Kindle or in the Kindle app, **highlight every word or expression you want to learn**: press and hold the word, adjust the selection, choose *Highlight*.

- Highlight only the word or expression (1 to 4 words). Longer passages are treated as quotations and ignored on purpose.
- Notes and bookmarks are ignored; only highlights count.
- Highlight the word as it appears in the text (plural, feminine, conjugated...). The chatbot supplies the dictionary form later.

## Using it on your phone, step by step

1. Open the app (by copying and pasting the link) in **Safari** (iPhone) or **Chrome** (Android) → *Share* → **Add to Home Screen**. On iPhone this matters: it stops Safari erasing the data if weeks pass without opening it.
2. **Add** tab → *Choose files* and pick your highlights (see [Getting your highlights](#getting-your-highlights)). You will see how many new words there are.
3. Under *Definitions* tap **Copy prompt**, paste it into a chatbot (links to Claude, ChatGPT and Gemini are there), copy its **whole** reply and paste it into *Chatbot reply* → **Add definitions**.
4. **Dictionary**: look words up any time. **Review**: spaced-repetition cards (boxes of 0/1/3/7/16/35 days).
5. To add new words, repeat 2 and 3. Words already known or deleted are not duplicated.

Each entry has **⋯** to edit or delete (deleted words do not return when you import again) and a dictionary link in case the chatbot is wrong; doubtful ones carry a *To check* badge.

## Getting your highlights

### Option A: `My Clippings.txt` from the Kindle
Connect the Kindle to a computer by USB; the file is in the `documents` folder. Move it to your phone (AirDrop, email, cloud) and pick it in *Add*. The app shows the date of the newest highlight in the file, which tells you whether the Kindle is still writing to it.

### Option B: export from the Kindle app
For books you sent with *Send to Kindle* (they also appear in the phone app; books copied by USB usually do not):

1. Open the book in the Kindle app and go to its **Annotations**.
2. Use **Share / Export**, citation style **None**, format **HTML** (a text file also works).
3. Save the file to *Files* and pick it in *Add* (several at once is fine).

> **Verified format.** The importer was tested with a real HTML export from the Kindle app (in Spanish, 258 highlights): [`examples/es/kindle-app-export-REAL-El_arbol_de_la_ciencia.html`](examples/es/kindle-app-export-REAL-El_arbol_de_la_ciencia.html). Each highlight is a `noteHeading` ("Subrayar(Amarillo) - Chapter > Página 6 · Posición 27") plus a `noteText` (the word); notes are skipped. The title comes from the book's file name. Other app languages or export variants may differ: if something does not import well, open an issue with a few anonymised lines. The menu names come from reports about Android and may differ on iOS.

### If `My Clippings.txt` stops updating
Some users report that, after a Kindle firmware update (a Reddit thread names 5.19.6), highlights are saved inside each book but no longer appended to `My Clippings.txt`. This is user-reported; I could not confirm it with Amazon. If the *newest highlight* date the app shows is older than your latest reading, use Option B, or copy the highlights from `read.amazon.com/notebook` and paste them into the text box in *Add* (one per line).

## Backup and Anki

In **Settings**: *Save backup* (a `.json` file; do it now and then) and *Restore or merge*. Also *Download file for Anki* (in Anki: File → Import, tick “Allow HTML in fields”). You gain a finer scheduler and statistics; you lose that edits do not flow back into this app.

## Publish your own copy

The app is the `docs/` folder (static files). To get your own address:

1. Create a public GitHub repository and upload this project (never upload your own `My Clippings.txt`).
2. *Settings → Pages → Deploy from a branch → `main` / `/docs`*.
3. A minute later you have `https://pvizosop13.github.io/kindle-vocab/`.

Your dictionary is **not** published: it lives in each person's browser. Only the code and the examples are public. (Netlify, Cloudflare Pages or opening `docs/index.html` locally also work.)

## Languages

In *Settings* you pick the language of the books and definitions (es, en, fr, de, it, pt or other) and of the app (es, en). To translate the interface, add a block to `I18N` in `docs/app.js`. Kindle writes `My Clippings.txt` in the device language: Spanish and English are tested; French, German, Italian and Portuguese markers are included but unverified (see `HIGHLIGHT_RE` in `docs/kv-core.js`). Chinese and Japanese are not supported by the word-count rules.

## Limits and honesty

- Entries are matched by the exact highlighted form: "ufana" and "ufano" are two entries.
- Definitions are written by a language model unless you edit them. Check what matters.
- Data lives in one device and browser; it does not sync. Make backups.
- Not affiliated with Amazon. Kindle is a trademark of Amazon.

## Files

```
docs/               THE APP (index.html, app.js, kv-core.js, sw.js, manifest, icons, examples)
kindle_vocab.py     command-line version (optional)
web/, i18n/         template and translations of the command-line version
examples/           public-domain examples (Don Quijote, Moby-Dick)
tests/              python3 -m unittest discover -s tests   (browser tests need Playwright)
```

## Advanced: command line (optional)

If you prefer a terminal, `kindle_vocab.py` (Python 3.9+, no dependencies) does the same with local files, and `build` also generates a read-only page in `site/`.

```bash
python3 kindle_vocab.py init --lang en
python3 kindle_vocab.py import "My Clippings.txt" export1.html   # creates data/dictionary.json
python3 kindle_vocab.py prompt                                   # data/prompt-01.txt for the chatbot
python3 kindle_vocab.py merge reply.json
python3 kindle_vocab.py anki                                     # data/anki.tsv
python3 kindle_vocab.py build                                    # site/
```

`data/dictionary.json` can be loaded into the app with *Settings → Restore or merge a backup*. Try it on the bundled data: `python3 kindle_vocab.py --data /tmp/demo import "examples/en/My Clippings.txt"`.

## Licence

MIT, see [LICENSE](LICENSE). Contributions welcome, especially real (anonymised) samples of Kindle-app exports and `My Clippings.txt` files in other languages.
