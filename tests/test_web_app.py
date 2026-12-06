"""Browser test of the web app (skipped if Playwright is not installed).
Run with:  python -m unittest discover -s tests -v"""
import json
import subprocess
import sys
import time
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import kindle_vocab as kv  # noqa: E402

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None

PORT = 8765


@unittest.skipIf(sync_playwright is None, "playwright not installed")
class WebApp(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", str(ROOT / "docs")],
                                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(0.8)
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.srv.terminate()

    def page(self):
        ctx = self.browser.new_context(**self.pw.devices["iPhone 13"])
        p = ctx.new_page()
        self.errors = []
        p.on("pageerror", lambda e: self.errors.append(str(e)))
        p.goto(f"http://localhost:{PORT}/")
        return p

    def test_core_matches_python(self):
        """The JS reader finds the same words as the Python one."""
        p = self.page()
        for lang, d in (("es", "es"), ("en", "en")):
            raw = (ROOT / "examples" / d / "My Clippings.txt").read_text(encoding="utf-8")
            js = p.evaluate("""([raw, lang]) => { const s = KV.newState(lang);
                const r = KV.readHighlights('My Clippings.txt', raw); KV.importHighlights(s, r.highlights);
                return {n: r.highlights.length, keys: s.entries.map(e => e.key).sort(), dates: r.highlights.map(h => h.added)}; }""",
                        [raw, lang])
            _, hs = kv.read_highlights(ROOT / "examples" / d / "My Clippings.txt")
            cfg = kv.default_config(lang)
            py = sorted({kv.norm_key(kv.classify(h["text"], cfg)[1]) for h in hs if kv.classify(h["text"], cfg)[0] in ("word", "phrase", "review")})
            self.assertEqual(js["n"], len(hs))
            self.assertEqual(js["keys"], py)
            self.assertEqual(js["dates"], [h["added"] for h in hs])
        self.assertEqual(self.errors, [])

    def test_html_export_and_prompt_and_merge(self):
        p = self.page()
        raw = (ROOT / "examples" / "es" / "kindle-app-export-SYNTHETIC.html").read_text(encoding="utf-8")
        out = p.evaluate("""(raw) => { const s = KV.newState('es'); const r = KV.readHighlights('x.html', raw);
            KV.importHighlights(s, r.highlights);
            const pr = KV.buildPrompts(s, 2);
            const m = KV.mergeReply(s, 'Claro:\\n```json\\n{"sayo": {"headword":"sayo","definition":"Prenda.","kind":"palabra"}}\\n```');
            return {kind: r.kind, texts: r.highlights.map(h => h.text), prompts: pr.length, m, e: s.entries[0]}; }""", raw)
        self.assertEqual(out["kind"], "html")
        self.assertEqual(out["texts"], ["sayo", "velarte", "hidalgo"])
        self.assertEqual(out["prompts"], 2)
        self.assertEqual(out["m"]["added"], 1)
        self.assertEqual(out["e"]["status"], "ok")

    def test_real_export_same_in_js_and_python(self):
        p = self.page()
        f = ROOT / "examples" / "es" / "kindle-app-export-REAL-El_arbol_de_la_ciencia.html"
        raw = f.read_text(encoding="utf-8")
        js = p.evaluate("""(raw) => { const s = KV.newState('es'); const r = KV.readHighlights('x.html', raw);
            KV.importHighlights(s, r.highlights); return {n: r.highlights.length, keys: s.entries.map(e => e.key).sort(), book: r.highlights[0].book, pos: r.highlights[0].position}; }""", raw)
        _, hs = kv.read_highlights(f)
        cfg = kv.default_config("es")
        py = sorted({kv.norm_key(kv.classify(h["text"], cfg)[1]) for h in hs if kv.classify(h["text"], cfg)[0] != "quote" and kv.classify(h["text"], cfg)[0] != "skip"})
        self.assertEqual(js["n"], 258)
        self.assertEqual(js["keys"], py)
        self.assertEqual(js["book"], hs[0]["book"])
        self.assertEqual(js["pos"], "27")

    def test_full_flow_on_phone(self):
        p = self.page()
        # welcome -> example
        p.get_by_text("Ver un ejemplo").click() if "Ver un ejemplo" in p.content() else p.get_by_text("See an example").click()
        p.wait_for_selector("article.entry")
        self.assertGreaterEqual(p.locator("article.entry").count(), 4)
        # no horizontal overflow at 390px
        self.assertLessEqual(p.evaluate("document.documentElement.scrollWidth"), 390)
        # search
        first = p.locator("article.entry h3").first.inner_text()
        p.fill("input[type=search]", first[:4])
        self.assertGreaterEqual(p.locator("article.entry").count(), 1)
        # review: reveal and grade
        p.evaluate("location.hash='review'")
        p.wait_for_selector(".card")
        p.locator("button.btn").first.click()
        p.locator(".grade button").nth(1).click()
        # add tab: paste highlights with a new word, then definitions flow
        p.evaluate("location.hash='add'")
        p.fill("textarea >> nth=0", "zozobra\ndar abasto")
        p.get_by_role("button", name="Leer subrayados").click() if p.evaluate("window.__kv.state.ui") == "es" else p.get_by_role("button", name="Read highlights").click()
        p.wait_for_selector(".box.ok")
        pend = p.evaluate("KV.pending(window.__kv.state).length")
        self.assertEqual(pend, 2)
        p.fill("textarea >> nth=-1", json.dumps({"zozobra": {"headword": "zozobra", "definition": "Inquietud.", "kind": "word", "pos": "f."}}))
        p.locator("button.btn", has_text="definiciones" if p.evaluate("window.__kv.state.ui") == "es" else "definitions").last.click()
        p.wait_for_selector(".box.ok")
        self.assertEqual(p.evaluate("KV.pending(window.__kv.state).length"), 1)
        # persistence across reload
        p.reload()
        self.assertEqual(p.evaluate("window.__kv.state.entries.some(e => e.key==='zozobra' && e.definition)"), True)
        # delete -> ignored, re-import does not bring it back
        out = p.evaluate("""() => { const s = window.__kv.state; s.ignored.push('palabrota');
            return KV.importHighlights(s, [{book:'b',text:'palabrota'}]).ignored; }""")
        self.assertEqual(out, 1)
        self.assertEqual(self.errors, [])


if __name__ == "__main__":
    unittest.main()
