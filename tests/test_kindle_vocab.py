"""Run with:  python -m unittest discover -s tests -v"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import kindle_vocab as kv  # noqa: E402

ES = ROOT / "examples" / "es"
EN = ROOT / "examples" / "en"
CFG = kv.default_config("es")


class Parsing(unittest.TestCase):
    def test_spanish_clippings_skip_bookmarks_and_notes(self):
        kind, hs = kv.read_highlights(ES / "My Clippings.txt")
        self.assertEqual(kind, "clippings")
        texts = [h["text"] for h in hs]
        self.assertEqual(len(hs), 10)                       # 12 blocks - 1 bookmark - 1 note
        self.assertIn("hidalgo", texts)
        self.assertEqual(hs[0]["book"], "Don Quijote de la Mancha")
        self.assertEqual(hs[0]["author"], "Miguel de Cervantes Saavedra")
        self.assertEqual(hs[0]["page"], 1)
        self.assertEqual(hs[0]["position"], "14-14")
        self.assertEqual(hs[0]["added"], "2026-02-02T21:03:11")

    def test_english_clippings_and_us_dates(self):
        kind, hs = kv.read_highlights(EN / "My Clippings.txt")
        self.assertEqual(kind, "clippings")
        self.assertEqual(len(hs), 5)
        self.assertEqual(hs[0]["added"], "2026-02-08T21:14:02")      # 9:14:02 PM
        self.assertEqual(hs[0]["book"], "Moby-Dick; or, The Whale")

    def test_dates(self):
        self.assertEqual(kv.parse_date("Added on Monday, 13 July 2026 16:05:49"), "2026-07-13T16:05:49")
        self.assertEqual(kv.parse_date("Añadido el viernes, 1 de mayo de 2026 14:23:57"), "2026-05-01T14:23:57")
        self.assertEqual(kv.parse_date("Added on Sunday, February 8, 2026 12:05:00 AM"), "2026-02-08T00:05:00")
        self.assertEqual(kv.parse_date("something unknown"), "")

    def test_html_export_with_notebook_classes(self):
        kind, hs = kv.read_highlights(ES / "kindle-app-export-SYNTHETIC.html")
        self.assertEqual(kind, "html")
        self.assertEqual([h["text"] for h in hs], ["sayo", "velarte", "hidalgo"])   # the note is skipped
        self.assertEqual(hs[0]["book"], "Don Quijote de la Mancha")
        self.assertEqual(hs[0]["page"], 1)

    def test_real_kindle_app_export(self):
        kind, hs = kv.read_highlights(ES / "kindle-app-export-REAL-El_arbol_de_la_ciencia.html")
        self.assertEqual(kind, "html")
        self.assertEqual(len(hs), 258)
        self.assertEqual(hs[0]["text"], "cognoscible")
        self.assertEqual((hs[0]["page"], hs[0]["position"]), (6, "27"))
        self.assertEqual(hs[0]["book"], "El arbol de la ciencia Pio Baroja")
        self.assertEqual(hs[0]["author"], "Pío Baroja")

    def test_html_without_known_classes_falls_back_to_lines(self):
        raw = "<html><body><h1>My book</h1><p>Highlight (yellow) | Page: 3</p><p>spleen</p><p>drizzly</p></body></html>"
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "export.html"
            p.write_text(raw, encoding="utf-8")
            kind, hs = kv.read_highlights(p)
        self.assertEqual(kind, "html")
        self.assertIn("spleen", [h["text"] for h in hs])
        self.assertNotIn("Highlight (yellow) | Page: 3", [h["text"] for h in hs])

    def test_plain_text_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "Libro.txt"
            p.write_text("Highlight (yellow) | Page: 2\nadarga\n\n— — —\nrocín\n", encoding="utf-8")
            kind, hs = kv.read_highlights(p)
        self.assertEqual(kind, "text")
        self.assertEqual([h["text"] for h in hs], ["adarga", "rocín"])
        self.assertEqual(hs[0]["book"], "Libro")


class Classifying(unittest.TestCase):
    def test_classes(self):
        c = lambda s: kv.classify(s, CFG)[0]
        self.assertEqual(c("«rocín"), "word")
        self.assertEqual(c("salpicón,"), "word")
        self.assertEqual(c("dar abasto"), "phrase")
        self.assertEqual(c("labor omnia vincit"), "phrase")
        self.assertEqual(c("uno dos tres cuatro cinco"), "review")
        self.assertEqual(c("Una frase larga con muchas más palabras de las que caben en una entrada."), "quote")
        self.assertEqual(c("Hola. Esto es otra oración."), "quote")
        self.assertEqual(c("  ...  "), "skip")

    def test_keys_ignore_punctuation_and_case(self):
        self.assertEqual(kv.norm_key("«Rocín,"), "rocín")


class Pipeline(unittest.TestCase):
    def run_cli(self, data, *argv):
        kv.main(["--data", str(data), *map(str, argv)])

    def test_end_to_end_spanish(self):
        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp) / "data"
            site = Path(tmp) / "site"
            self.run_cli(data, "init", "--lang", "es")
            self.run_cli(data, "import", ES / "My Clippings.txt", ES / "kindle-app-export-SYNTHETIC.html")
            entries = json.loads((data / "dictionary.json").read_text(encoding="utf-8"))
            keys = {e["key"] for e in entries}
            self.assertEqual(len(entries), 11)                  # 9 from the txt (deduped) + sayo, velarte
            self.assertIn("duelos y quebrantos", keys)
            self.assertNotIn("una olla de algo", " ".join(keys))   # the quotation is ignored
            self.assertEqual(sum(1 for e in entries if e["key"] == "hidalgo"), 1)

            self.run_cli(data, "prompt")
            prompt = (data / "prompt-01.txt").read_text(encoding="utf-8")
            self.assertIn("Spanish", prompt)
            self.assertIn('"key": "rocín"', prompt)

            self.run_cli(data, "merge", ES / "definitions.json")
            entries = json.loads((data / "dictionary.json").read_text(encoding="utf-8"))
            self.assertTrue(all(e["definition"] for e in entries))
            self.assertEqual(sorted(e["key"] for e in entries if e["status"] == "review"),
                             ["duelos y quebrantos", "lanza en astillero"])
            # importing again adds nothing and keeps the definitions
            self.run_cli(data, "import", ES / "My Clippings.txt")
            self.assertEqual(len(json.loads((data / "dictionary.json").read_text(encoding="utf-8"))), 11)

            self.run_cli(data, "build", "--out", site)
            html = (site / "index.html").read_text(encoding="utf-8")
            self.assertIn("Vocabulario Kindle", html)
            self.assertIn("velarte", html)
            for name in ("manifest.webmanifest", "sw.js", "icon-192.png", "icon-512.png", "apple-touch-icon.png"):
                self.assertTrue((site / name).exists(), name)
            self.assertNotIn("{{", html)

            self.run_cli(data, "anki")
            rows = (data / "anki.tsv").read_text(encoding="utf-8").strip().split("\n")
            self.assertEqual(len(rows), 11)

    def test_english_ui(self):
        with tempfile.TemporaryDirectory() as tmp:
            data, site = Path(tmp) / "data", Path(tmp) / "site"
            self.run_cli(data, "init", "--lang", "en")
            self.run_cli(data, "import", EN / "My Clippings.txt")
            self.run_cli(data, "merge", EN / "definitions.json")
            self.run_cli(data, "build", "--out", site)
            html = (site / "index.html").read_text(encoding="utf-8")
            self.assertIn("Kindle Vocabulary", html)
            self.assertIn("en.wiktionary.org", html)

    def test_merge_accepts_fenced_json_and_lists(self):
        reply = '```json\n[{"key": "hidalgo", "headword": "hidalgo", "definition": "Noble."}]\n```'
        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp) / "data"
            self.run_cli(data, "import", ES / "My Clippings.txt")
            r = Path(tmp) / "reply.txt"
            r.write_text("Here you go!\n" + reply, encoding="utf-8")
            self.run_cli(data, "merge", r)
            defs = json.loads((data / "definitions.json").read_text(encoding="utf-8"))
            self.assertEqual(defs["hidalgo"]["definition"], "Noble.")


class AppExamples(unittest.TestCase):
    def test_app_examples_match_examples_folder(self):
        for lang in ("es", "en"):
            self.assertEqual((ROOT / "docs" / "examples" / f"{lang}.txt").read_bytes(), (ROOT / "examples" / lang / "My Clippings.txt").read_bytes())
            self.assertEqual((ROOT / "docs" / "examples" / f"{lang}.json").read_bytes(), (ROOT / "examples" / lang / "definitions.json").read_bytes())


if __name__ == "__main__":
    unittest.main()
