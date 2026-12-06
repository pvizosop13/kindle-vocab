#!/usr/bin/env python3
"""kindle-vocab: turn the words you highlight on your Kindle into a personal
dictionary you can study on your phone.

Typical flow (see README.md):

    python kindle_vocab.py init --lang es                 # once, creates data/config.json
    python kindle_vocab.py import "My Clippings.txt"      # and/or Kindle-app HTML exports
    python kindle_vocab.py prompt                         # writes data/prompt-01.txt
    #   ... paste the prompt into any chatbot, save its JSON reply to a file ...
    python kindle_vocab.py merge reply.json               # adds the definitions
    python kindle_vocab.py build                          # writes site/ (open it on your phone)
    python kindle_vocab.py anki                           # optional: data/anki.tsv for Anki

Only the Python standard library is needed (Python 3.9+).
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import shutil
import sys
import unicodedata
from datetime import date, datetime
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"

# --------------------------------------------------------------------------
# Languages
# --------------------------------------------------------------------------
# code: (language name for the prompt, reference dictionary, lookup link)
LANGS = {
    "es": ("Spanish", "the Diccionario de la lengua española (DLE) of the RAE", "https://dle.rae.es/{}"),
    "en": ("English", "a standard English dictionary such as Oxford or Merriam-Webster", "https://en.wiktionary.org/wiki/{}"),
    "fr": ("French", "Le Petit Robert or Larousse", "https://fr.wiktionary.org/wiki/{}"),
    "de": ("German", "the Duden", "https://de.wiktionary.org/wiki/{}"),
    "it": ("Italian", "the Treccani or Zingarelli dictionary", "https://it.wiktionary.org/wiki/{}"),
    "pt": ("Portuguese", "the Priberam or Houaiss dictionary", "https://pt.wiktionary.org/wiki/{}"),
}
UI_LANGS = ("es", "en")  # languages the web page itself is translated into (see i18n/)


def default_config(lang: str = "es") -> dict:
    name, ref, url = LANGS.get(
        lang, (lang, "a standard dictionary of that language", f"https://{lang}.wiktionary.org/wiki/{{}}")
    )
    return {
        "lang": lang,
        "ui": lang if lang in UI_LANGS else "en",
        "language_name": name,
        "reference": ref,
        "lookup_url": url,
        "max_words_entry": 4,    # up to this many words: stored automatically
        "max_words_review": 6,   # up to this many: stored but flagged "check if it is an expression"
        "review_flags": ["REVIEW", "REVISAR"],
    }


def load_config(data_dir: Path) -> dict:
    path = data_dir / "config.json"
    if path.exists():
        user = json.loads(path.read_text(encoding="utf-8"))
        cfg = default_config(user.get("lang", "es"))
        cfg.update(user)
        return cfg
    return default_config("es")


# --------------------------------------------------------------------------
# Reading highlights
# --------------------------------------------------------------------------
# "Your Highlight" in the languages we know. Kindle writes these in the device language.
# Spanish and English are the ones this was tested on; the rest are best-effort:
# add yours here if your clippings use another wording.
HIGHLIGHT_RE = re.compile(
    r"(Tu resaltado|Your Highlight|Votre surlignement|Ihre Markierung|"
    r"La tua evidenziazione|Seu destaque|Seu realce)",
    re.I,
)
PAGE_RE = re.compile(r"(?:p[áa]gina|page|seite|pagina|p\.)\s*[:#]?\s*(\d+)", re.I)
LOC_RE = re.compile(
    r"(?:posici[óo]n|ubicaci[óo]n|location|emplacement|position|posizione|posi[çc][ãa]o)\s*[:#]?\s*([\d-]+)", re.I
)

MONTHS = {}
for _i, _m in enumerate(["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
                         "septiembre", "octubre", "noviembre", "diciembre"], 1):
    MONTHS[_m] = _i
for _i, _m in enumerate(["january", "february", "march", "april", "may", "june", "july", "august",
                         "september", "october", "november", "december"], 1):
    MONTHS[_m] = _i


def parse_date(s: str) -> str:
    """Best-effort ISO date from the 'Added on ...' part. Spanish and English only; else ''."""
    m = re.search(r"(\d{1,2}) de (\w+) de (\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})", s)  # Spanish
    if m:
        d, mon, y, hh, mm, ss = m.groups()
    else:
        m = re.search(r"(\d{1,2}) (\w+) (\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})", s)      # 13 July 2026 16:05:49
        if m:
            d, mon, y, hh, mm, ss = m.groups()
        else:
            m = re.search(r"(\w+) (\d{1,2}), (\d{4}),? (\d{1,2}):(\d{2}):(\d{2}) ?(AM|PM)?", s)  # US
            if not m:
                return ""
            mon, d, y, hh, mm, ss, ap = m.groups()
            hh = int(hh) % 12 + (12 if ap == "PM" else 0) if ap else int(hh)
    month = MONTHS.get(mon.lower())
    if not month:
        return ""
    return f"{y}-{month:02d}-{int(d):02d}T{int(hh):02d}:{mm}:{ss}"


def split_title(title_line: str):
    """'Book -- Author -- 2008 -- ...' (library-style) or 'Book (Author)' (Kindle-style)."""
    if " -- " in title_line:
        parts = [p.strip() for p in title_line.split(" -- ")]
        return parts[0], (parts[1] if len(parts) > 1 else "")
    m = re.match(r"^(.*?)\s*\(([^()]*)\)\s*$", title_line.strip())
    if m:
        return m.group(1).strip(), m.group(2).strip()
    return title_line.strip(), ""


def parse_clippings(raw: str):
    """Yield highlights from a Kindle 'My Clippings.txt'. Also returns the newest entry seen."""
    raw = raw.lstrip("﻿").replace("\r", "")
    for block in re.split(r"^={5,}[ \t]*$", raw, flags=re.M):
        lines = block.strip("\n").split("\n")
        while lines and not lines[0].strip():
            lines.pop(0)
        if len(lines) < 2:
            continue
        title_line, meta = lines[0], lines[1]
        if not HIGHLIGHT_RE.search(meta):          # skips bookmarks and notes
            continue
        text = " ".join(l.strip() for l in lines[2:] if l.strip())
        if not text:
            continue
        book, author = split_title(title_line)
        pm, lm = PAGE_RE.search(meta), LOC_RE.search(meta)
        yield {
            "book": book, "author": author,
            "page": int(pm.group(1)) if pm else None,
            "position": lm.group(1) if lm else "",
            "added": parse_date(meta),
            "text": text,
        }


# --- HTML exports from the Kindle app --------------------------------------
# The export format is not documented. This reader first looks for the class names
# used by Kindle's notebook exports (bookTitle, authors, noteHeading, noteText) and,
# if it finds none, falls back to treating every text line as one highlight.
_BLOCK = {"p", "div", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "section", "article", "ul", "ol", "table"}
_VOID = {"br", "img", "hr", "meta", "link", "input", "wbr"}
_TARGETS = ("booktitle", "authors", "sectionheading", "noteheading", "notetext")
_SKIP_HEAD = re.compile(r"^\s*(note|nota|notiz|annotation|bookmark|marcador|signet|lesezeichen)\b", re.I)


class _ExportParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.events, self.plain = [], []
        self._cap, self._depth, self._buf, self._skip = None, 0, [], 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self._skip += 1
            return
        if self._skip:
            return
        if tag == "br":
            (self._buf if self._cap else self.plain).append(" " if self._cap else "\n")
        if self._cap:
            if tag not in _VOID:
                self._depth += 1
            return
        cls = " ".join(v or "" for k, v in attrs if k == "class").lower().replace("-", "").replace("_", "")
        for t in _TARGETS:
            if t in cls:
                self._cap, self._depth, self._buf = t, 1, []
                return
        if tag in _BLOCK:
            self.plain.append("\n")

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self._skip = max(0, self._skip - 1)
            return
        if self._skip:
            return
        if self._cap:
            self._depth -= 1
            if self._depth == 0:
                text = re.sub(r"\s+", " ", "".join(self._buf)).strip()
                self.events.append((self._cap, text))
                self.plain.append("\n" + text + "\n")
                self._cap = None
        elif tag in _BLOCK:
            self.plain.append("\n")

    def handle_data(self, data):
        if self._skip:
            return
        (self._buf if self._cap else self.plain).append(data)


_HEADER_LINE = re.compile(
    r"^(\d+\s+)?(highlights?|notes?|bookmarks?|resaltados?|notas?|marcadores?|subrayados?)\b"
    r"|\|\s*(page|p[áa]gina|location|ubicaci[óo]n|posici[óo]n)"
    r"|^\s*(page|p[áa]gina|location|ubicaci[óo]n)\s*[\d:]",
    re.I,
)


def parse_text_export(raw: str, title: str):
    """Fallback: one highlight per non-empty line, skipping obvious headers."""
    for line in raw.replace("\r", "").split("\n"):
        line = line.strip()
        if not line or _HEADER_LINE.search(line) or line == title or re.fullmatch(r"[-—–=_* ]+", line):
            continue
        yield {"book": title, "author": "", "page": None, "position": "", "added": "", "text": line}


def parse_html_export(raw: str, title: str):
    p = _ExportParser()
    p.feed(raw)
    p.close()
    if not any(kind == "notetext" for kind, _ in p.events):
        yield from parse_text_export("".join(p.plain), title)
        return
    book, author, heading = title, "", ""
    for kind, text in p.events:
        if kind == "booktitle" and text:
            book = text.replace("_", " ")
        elif kind == "authors":
            author = text
        elif kind == "noteheading":
            heading = text
        elif kind == "notetext":
            skip = bool(_SKIP_HEAD.match(heading))
            pm, lm = PAGE_RE.search(heading), LOC_RE.search(heading)
            if text and not skip:
                yield {"book": book, "author": author,
                       "page": int(pm.group(1)) if pm else None,
                       "position": lm.group(1) if lm else "", "added": "", "text": text}
            heading = ""


def read_highlights(path: Path):
    """Detect the file type and return (kind, list of highlights)."""
    raw = path.read_text(encoding="utf-8-sig", errors="replace")
    if "==========" in raw and HIGHLIGHT_RE.search(raw):
        return "clippings", list(parse_clippings(raw))
    title = path.stem
    if path.suffix.lower() in (".html", ".htm") or re.search(r"<\s*(html|body|div|p)\b", raw[:2000], re.I):
        return "html", list(parse_html_export(raw, title))
    return "text", list(parse_text_export(raw, title))


# --------------------------------------------------------------------------
# Classifying and storing
# --------------------------------------------------------------------------
STRIP = " \t\r\n«»\"'“”‘’‹›.,;:!?¡¿()[]{}—–-…*_"


def norm_key(text: str) -> str:
    text = unicodedata.normalize("NFC", text).strip(STRIP).lower()
    return re.sub(r"\s+", " ", text)


def classify(text: str, cfg: dict):
    """Return ('word'|'phrase'|'review'|'quote'|'skip', cleaned text)."""
    clean = text.strip(STRIP)
    n = len(clean.split())
    if n == 0:
        return "skip", clean
    if n == 1:
        return "word", clean
    if re.search(r"[.!?¿¡]\s+\S", clean) and n > 2:     # several sentences: a quotation
        return "quote", clean
    if n <= cfg["max_words_entry"]:
        return "phrase", clean
    if n <= cfg["max_words_review"]:
        return "review", clean
    return "quote", clean


KIND_ALIASES = {
    "palabra": "word", "word": "word",
    "locución": "phrase", "locucion": "phrase", "expresión": "phrase", "expresion": "phrase",
    "phrase": "phrase", "expression": "phrase", "idiom": "phrase",
    "latinismo": "latin", "latin": "latin",
}


def load_json(path: Path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def save_json(path: Path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def has_flag(note: str, cfg: dict) -> bool:
    return any(f in (note or "") for f in cfg["review_flags"])


def apply_definitions(entries, defs, cfg):
    for e in entries:
        d = defs.get(e["key"])
        if d:
            for f in ("headword", "definition", "note", "pos", "synonym", "example"):
                if d.get(f) is not None:
                    e[f] = str(d[f])
            e["kind"] = KIND_ALIASES.get(str(d.get("kind", e["kind"])).lower(), e["kind"])
            e["status"] = "review" if has_flag(e["note"], cfg) else "ok"
        e["kind"] = KIND_ALIASES.get(e["kind"], e["kind"])


# --------------------------------------------------------------------------
# Commands
# --------------------------------------------------------------------------
def cmd_init(args):
    data = Path(args.data)
    cfg = default_config(args.lang)
    path = data / "config.json"
    if path.exists() and not args.force:
        print(f"{path} already exists (use --force to overwrite).")
        return
    save_json(path, cfg)
    print(f"Created {path}  (definitions in {cfg['language_name']}, page in '{cfg['ui']}').")
    if args.lang not in LANGS:
        print("Tip: edit 'reference' and 'lookup_url' in that file for your language.")


def cmd_import(args):
    data = Path(args.data)
    cfg = load_config(data)
    store, defs = data / "dictionary.json", data / "definitions.json"
    entries = load_json(store, [])
    known = {e["key"] for e in entries}
    totals = {"new": 0, "quotes": 0, "dup": 0, "review": 0}
    for f in args.files:
        path = Path(f)
        if not path.is_file():
            print(f"! {f}: file not found")
            continue
        kind, highlights = read_highlights(path)
        new = 0
        for h in highlights:
            cls, clean = classify(h["text"], cfg)
            if cls == "skip":
                continue
            if cls == "quote":
                totals["quotes"] += 1
                continue
            key = norm_key(clean)
            if key in known:
                totals["dup"] += 1
                continue
            entry = {
                "key": key, "term": clean, "headword": clean,
                "kind": "phrase" if cls in ("phrase", "review") else "word",
                "definition": "", "pos": "", "synonym": "", "example": "", "note": "",
                "book": h["book"], "author": h["author"], "page": h["page"], "added": h["added"],
                "status": "review" if cls == "review" else "pending",
            }
            entries.append(entry)
            known.add(key)
            new += 1
            if cls == "review":
                totals["review"] += 1
            print(f"  + {clean}  [{h['book']}" + (f", p. {h['page']}" if h["page"] else "") + "]"
                  + ("  (is it an expression? check)" if cls == "review" else ""))
        totals["new"] += new
        label = {"clippings": "My Clippings.txt", "html": "HTML export", "text": "text file"}[kind]
        print(f"{path.name}: {label}, {len(highlights)} highlights read, {new} new")
        dated = [h["added"] for h in highlights if h["added"]]
        if kind == "clippings" and dated:
            print(f"  newest highlight in this file: {max(dated)}"
                  "   (if this is older than your latest reading, the Kindle is not writing new ones; see README)")
    apply_definitions(entries, load_json(defs, {}), cfg)
    entries.sort(key=lambda e: e["headword"].lower())
    save_json(store, entries)
    pending = [e for e in entries if not e["definition"] or e["status"] == "review"]
    save_json(data / "pending.json", pending)
    print(f"\nNew: {totals['new']} | quotes ignored: {totals['quotes']} | already known: {totals['dup']} | "
          f"without definition: {sum(1 for e in entries if not e['definition'])} | total: {len(entries)}")
    if totals["new"]:
        print("Next: python kindle_vocab.py prompt")


PROMPT = """You are an expert lexicographer working with {reference}.

A reader highlighted the words and expressions below on their Kindle because they did not know them or wanted to check their meaning. Write a dictionary entry for each one, in {language}.

For every item return an object with these fields:
- "headword": dictionary form (singular / masculine / infinitive). For expressions and Latin phrases keep the whole expression.
- "kind": "word", "phrase" (idioms, set expressions) or "latin" (Latin phrases).
- "pos": grammatical category, abbreviated as in the dictionary.
- "definition": short and precise, at most 25 words, without repeating the headword.
- "synonym": one synonym, or "" if there is none.
- "example": a NEW natural example sentence (do not quote the book).
- "note": usually "". Write "REVIEW" (you may add a short usage note) if you are not sure the term exists or what it means. Do not invent definitions.

Some items may have been highlighted in an inflected form (plural, feminine, conjugated). Define the dictionary form, but keep the "key" exactly as given.

Reply with ONLY one JSON object, no markdown fences and no commentary. Its keys are the "key" values below and each value is the object described above.

Items (book is only a hint about the context):
{items}
"""


def cmd_prompt(args):
    data = Path(args.data)
    cfg = load_config(data)
    entries = load_json(data / "dictionary.json", [])
    todo = [e for e in entries if not e["definition"]]
    if not todo:
        print("Nothing to define. (Import new highlights first.)")
        return
    size = args.batch
    for n, i in enumerate(range(0, len(todo), size), 1):
        chunk = todo[i:i + size]
        items = "\n".join(json.dumps({"key": e["key"], "term": e["term"], "book": e["book"]}, ensure_ascii=False)
                          for e in chunk)
        text = PROMPT.format(reference=cfg["reference"], language=cfg["language_name"], items=items)
        out = data / f"prompt-{n:02d}.txt"
        out.write_text(text, encoding="utf-8")
        print(f"{out}  ({len(chunk)} items)")
    print("\nPaste each prompt into a chatbot, save its JSON reply to a file, then run:\n"
          "  python kindle_vocab.py merge reply.json")


def extract_json(text: str):
    text = text.strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.I)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # The chatbot may have added a sentence or fences around the JSON: try the
        # outermost {...} or [...], whichever starts first.
        spans = sorted((text.find(o), o, c) for o, c in (("{", "}"), ("[", "]")) if text.find(o) >= 0)
        for a, _, close in spans:
            b = text.rfind(close)
            if b > a:
                try:
                    return json.loads(text[a:b + 1])
                except json.JSONDecodeError:
                    continue
        raise ValueError("no JSON found")


def cmd_merge(args):
    data = Path(args.data)
    cfg = load_config(data)
    defs_path = data / "definitions.json"
    defs = load_json(defs_path, {})
    entries = load_json(data / "dictionary.json", [])
    keys = {e["key"] for e in entries}
    added = unknown = bad = 0
    for f in args.files:
        raw = sys.stdin.read() if f == "-" else Path(f).read_text(encoding="utf-8-sig")
        try:
            reply = extract_json(raw)
        except (json.JSONDecodeError, ValueError):
            print(f"! {f}: could not find a JSON object in it")
            bad += 1
            continue
        if isinstance(reply, list):                      # accept [{"key": ..., ...}] too
            reply = {r.get("key"): r for r in reply if isinstance(r, dict)}
        for key, d in reply.items():
            if not isinstance(d, dict) or not d.get("definition"):
                bad += 1
                continue
            if key not in keys:
                print(f"  ? '{key}' is not in your dictionary (ignored)")
                unknown += 1
                continue
            defs[key] = d
            added += 1
    save_json(defs_path, defs)
    apply_definitions(entries, defs, cfg)
    save_json(data / "dictionary.json", entries)
    save_json(data / "pending.json", [e for e in entries if not e["definition"] or e["status"] == "review"])
    review = sum(1 for e in entries if e["status"] == "review")
    print(f"Definitions added: {added} | unknown keys: {unknown} | unusable: {bad} | "
          f"still without definition: {sum(1 for e in entries if not e['definition'])} | to review: {review}")
    if added:
        print("Next: python kindle_vocab.py build")


def _json_for_html(obj) -> str:
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/").replace("<!--", "<\\!--")


def cmd_build(args):
    data = Path(args.data)
    cfg = load_config(data)
    entries = load_json(data / "dictionary.json", [])
    defs = load_json(data / "definitions.json", {})
    apply_definitions(entries, defs, cfg)
    entries = [e for e in entries if e["definition"]]
    i18n = load_json(ROOT / "i18n" / f"{cfg['ui']}.json", {})
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    built = date.today().isoformat()
    page_cfg = {"lang": cfg["lang"], "ui": cfg["ui"], "lookup_url": cfg["lookup_url"],
                "review_flags": cfg["review_flags"], "built": built}
    html = (WEB / "template.html").read_text(encoding="utf-8")
    for token, value in (("{{DATA}}", _json_for_html(entries)), ("{{I18N}}", _json_for_html(i18n)),
                         ("{{CONFIG}}", _json_for_html(page_cfg)), ("{{LANG}}", cfg["ui"]),
                         ("{{TITLE}}", i18n.get("app_title", "Kindle vocabulary"))):
        html = html.replace(token, value)
    (out / "index.html").write_text(html, encoding="utf-8")
    manifest = load_json(WEB / "manifest.webmanifest", {})
    manifest["name"] = manifest["short_name"] = i18n.get("app_title", manifest.get("name", "Kindle vocabulary"))
    save_json(out / "manifest.webmanifest", manifest)
    sw = (WEB / "sw.js").read_text(encoding="utf-8").replace("{{VERSION}}", datetime.now().strftime("%Y%m%d%H%M%S"))
    (out / "sw.js").write_text(sw, encoding="utf-8")
    for icon in WEB.glob("*.png"):
        shutil.copy(icon, out / icon.name)
    print(f"{out / 'index.html'} generated with {len(entries)} entries ({len(html) // 1024} KB)")
    print("Open it in a browser, or publish the folder (see README) and add it to your phone's home screen.")


def cmd_anki(args):
    data = Path(args.data)
    cfg = load_config(data)
    i18n = load_json(ROOT / "i18n" / f"{cfg['ui']}.json", {})
    entries = load_json(data / "dictionary.json", [])
    apply_definitions(entries, load_json(data / "definitions.json", {}), cfg)
    ok = [e for e in entries if e["definition"]]
    out = data / "anki.tsv"
    with out.open("w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh, delimiter="\t", quoting=csv.QUOTE_MINIMAL)
        for e in ok:
            label = e.get("pos") or i18n.get(f"kind_{e['kind']}", e["kind"])
            back = f"<b>{e['headword']}</b> ({label})<br>{e['definition']}"
            if e.get("synonym"):
                back += f"<br>{i18n.get('synonym', 'Synonym')}: {e['synonym']}"
            if e.get("example"):
                back += f"<br><i>{e['example']}</i>"
            note = e.get("note", "")
            for flag in cfg["review_flags"]:
                note = note.replace(flag, "")
            if note.strip(" .:"):
                back += f"<br><i>{note.strip()}</i>"
            back += f"<br><small>{e['book']}" + (f", p. {e['page']}" if e.get("page") else "") + "</small>"
            w.writerow([e["term"], back, re.sub(r"\W+", "_", e["book"])])
    print(f"{len(ok)} cards -> {out}\nIn Anki: File > Import, tick 'Allow HTML in fields' (fields: front, back, tags).")


def cmd_status(args):
    data = Path(args.data)
    cfg = load_config(data)
    entries = load_json(data / "dictionary.json", [])
    apply_definitions(entries, load_json(data / "definitions.json", {}), cfg)
    print(f"entries: {len(entries)} | defined: {sum(1 for e in entries if e['definition'])} | "
          f"without definition: {sum(1 for e in entries if not e['definition'])} | "
          f"to review: {sum(1 for e in entries if e['status'] == 'review')}")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", default="data", help="folder for your personal data (default: ./data)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("init", help="create data/config.json for a language")
    p.add_argument("--lang", default="es", help="language of the book words and definitions (es, en, fr, de, it, pt, or any code)")
    p.add_argument("--force", action="store_true")
    p.set_defaults(fn=cmd_init)
    p = sub.add_parser("import", help="read My Clippings.txt and/or Kindle-app exports (.html/.txt)")
    p.add_argument("files", nargs="+")
    p.set_defaults(fn=cmd_import)
    p = sub.add_parser("prompt", help="write ready-to-paste prompts for a chatbot")
    p.add_argument("--batch", type=int, default=40, help="items per prompt (default 40)")
    p.set_defaults(fn=cmd_prompt)
    p = sub.add_parser("merge", help="add the chatbot's JSON reply to your definitions ('-' reads stdin)")
    p.add_argument("files", nargs="+")
    p.set_defaults(fn=cmd_merge)
    p = sub.add_parser("build", help="generate the web page (folder 'site' by default)")
    p.add_argument("--out", default="site")
    p.set_defaults(fn=cmd_build)
    p = sub.add_parser("anki", help="write data/anki.tsv for Anki")
    p.set_defaults(fn=cmd_anki)
    p = sub.add_parser("status", help="show counts")
    p.set_defaults(fn=cmd_status)
    args = ap.parse_args(argv)
    args.fn(args)


if __name__ == "__main__":
    main()
