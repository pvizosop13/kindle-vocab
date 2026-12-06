/* kindle-vocab core: reading Kindle highlights, classifying them, building chatbot prompts,
   merging replies, Anki export. No DOM needed except DOMParser for HTML exports.
   Mirrors kindle_vocab.py (the optional command-line version). */
(function (root) {
  "use strict";

  var LANGS = {
    es: ["Spanish", "the Diccionario de la lengua española (DLE) of the RAE", "https://dle.rae.es/{}"],
    en: ["English", "a standard English dictionary such as Oxford or Merriam-Webster", "https://en.wiktionary.org/wiki/{}"],
    fr: ["French", "Le Petit Robert or Larousse", "https://fr.wiktionary.org/wiki/{}"],
    de: ["German", "the Duden", "https://de.wiktionary.org/wiki/{}"],
    it: ["Italian", "the Treccani or Zingarelli dictionary", "https://it.wiktionary.org/wiki/{}"],
    pt: ["Portuguese", "the Priberam or Houaiss dictionary", "https://pt.wiktionary.org/wiki/{}"]
  };

  function defaultConfig(lang) {
    var l = LANGS[lang] || [lang, "a standard dictionary of that language", "https://" + lang + ".wiktionary.org/wiki/{}"];
    return {
      lang: lang, languageName: l[0], reference: l[1], lookupUrl: l[2],
      maxWordsEntry: 4, maxWordsReview: 6, reviewFlags: ["REVIEW", "REVISAR"]
    };
  }

  /* ---------- reading highlights ---------- */
  var HIGHLIGHT_RE = /(Tu resaltado|Your Highlight|Votre surlignement|Ihre Markierung|La tua evidenziazione|Seu destaque|Seu realce)/i;
  var PAGE_RE = /(?:p[áa]gina|page|seite|pagina|p\.)\s*[:#]?\s*(\d+)/i;
  var LOC_RE = /(?:posici[óo]n|ubicaci[óo]n|location|emplacement|position|posizione|posi[çc][ãa]o)\s*[:#]?\s*([\d-]+)/i;
  var MONTHS = {};
  ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
    .forEach(function (m, i) { MONTHS[m] = i + 1; });
  ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]
    .forEach(function (m, i) { MONTHS[m] = i + 1; });

  function pad(n) { n = String(n); return n.length < 2 ? "0" + n : n; }

  function parseDate(s) {
    var m, d, mon, y, hh, mm, ss, ap;
    if ((m = /(\d{1,2}) de ([A-Za-zÀ-ÿ]+) de (\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/.exec(s))) {
      d = m[1]; mon = m[2]; y = m[3]; hh = m[4]; mm = m[5]; ss = m[6];
    } else if ((m = /(\d{1,2}) ([A-Za-zÀ-ÿ]+) (\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/.exec(s))) {
      d = m[1]; mon = m[2]; y = m[3]; hh = m[4]; mm = m[5]; ss = m[6];
    } else if ((m = /([A-Za-zÀ-ÿ]+) (\d{1,2}), (\d{4}),? (\d{1,2}):(\d{2}):(\d{2}) ?(AM|PM)?/.exec(s))) {
      mon = m[1]; d = m[2]; y = m[3]; hh = m[4]; mm = m[5]; ss = m[6]; ap = m[7];
      if (ap) hh = (parseInt(hh, 10) % 12) + (ap === "PM" ? 12 : 0);
    } else return "";
    var month = MONTHS[mon.toLowerCase()];
    if (!month) return "";
    return y + "-" + pad(month) + "-" + pad(d) + "T" + pad(hh) + ":" + mm + ":" + ss;
  }

  function splitTitle(line) {
    var m;
    if (line.indexOf(" -- ") >= 0) {
      var parts = line.split(" -- ").map(function (p) { return p.trim(); });
      return [parts[0], parts[1] || ""];
    }
    if ((m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(line.trim()))) return [m[1].trim(), m[2].trim()];
    return [line.trim(), ""];
  }

  function parseClippings(raw) {
    raw = raw.replace(/^﻿/, "").replace(/\r/g, "");
    var out = [];
    raw.split(/^={5,}[ \t]*$/m).forEach(function (block) {
      var lines = block.replace(/^\n+|\n+$/g, "").split("\n");
      while (lines.length && !lines[0].trim()) lines.shift();
      if (lines.length < 2) return;
      var meta = lines[1];
      if (!HIGHLIGHT_RE.test(meta)) return;
      var text = lines.slice(2).map(function (l) { return l.trim(); }).filter(Boolean).join(" ");
      if (!text) return;
      var t = splitTitle(lines[0]), pm = PAGE_RE.exec(meta), lm = LOC_RE.exec(meta);
      out.push({ book: t[0], author: t[1], page: pm ? parseInt(pm[1], 10) : null,
                 position: lm ? lm[1] : "", added: parseDate(meta), text: text });
    });
    return out;
  }

  var HEADER_LINE = /^(\d+\s+)?(highlights?|notes?|bookmarks?|resaltados?|notas?|marcadores?|subrayados?)\b|\|\s*(page|p[áa]gina|location|ubicaci[óo]n|posici[óo]n)|^\s*(page|p[áa]gina|location|ubicaci[óo]n)\s*[\d:]/i;
  var SKIP_HEAD = /^\s*(note|nota|notiz|annotation|bookmark|marcador|signet|lesezeichen)\b/i;

  function parseTextExport(raw, title) {
    var out = [];
    raw.replace(/\r/g, "").split("\n").forEach(function (line) {
      line = line.trim();
      if (!line || HEADER_LINE.test(line) || line === title || /^[-—–=_* ]+$/.test(line)) return;
      out.push({ book: title, author: "", page: null, position: "", added: "", text: line });
    });
    return out;
  }

  function squash(s) { return s.replace(/\s+/g, " ").trim(); }

  function parseHtmlExport(raw, title) {
    raw = raw.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "").replace(/<br\s*\/?>/gi, " ");
    var doc = new DOMParser().parseFromString(raw, "text/html");
    var targets = ["booktitle", "authors", "sectionheading", "noteheading", "notetext"];
    var events = [], captured = [];
    var all = doc.body ? doc.body.querySelectorAll("*") : [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (captured.some(function (c) { return c.contains(el); })) continue;
      var cls = (el.getAttribute("class") || "").toLowerCase().replace(/[-_]/g, "");
      for (var k = 0; k < targets.length; k++) {
        if (cls.indexOf(targets[k]) >= 0) { captured.push(el); events.push([targets[k], squash(el.textContent)]); break; }
      }
    }
    if (!events.some(function (e) { return e[0] === "notetext"; })) {
      var plain = raw.replace(/<\/(p|div|li|tr|h[1-6]|section|article|ul|ol|table)>/gi, "$&\n");
      var d2 = new DOMParser().parseFromString(plain, "text/html");
      return parseTextExport(d2.body ? d2.body.textContent : "", title);
    }
    var out = [], book = title, author = "", heading = "";
    events.forEach(function (ev) {
      var kind = ev[0], text = ev[1];
      if (kind === "booktitle" && text) book = text.replace(/_/g, " ");
      else if (kind === "authors") author = text;
      else if (kind === "noteheading") heading = text;
      else if (kind === "notetext") {
        var skip = SKIP_HEAD.test(heading), pm = PAGE_RE.exec(heading), lm = LOC_RE.exec(heading);
        if (text && !skip) out.push({ book: book, author: author, page: pm ? parseInt(pm[1], 10) : null,
                                      position: lm ? lm[1] : "", added: "", text: text });
        heading = "";
      }
    });
    return out;
  }

  /* name: file name (used as book title for exports without one); raw: file contents */
  function readHighlights(name, raw) {
    if (raw.indexOf("==========") >= 0 && HIGHLIGHT_RE.test(raw)) return { kind: "clippings", highlights: parseClippings(raw) };
    var title = name.replace(/\.[^.]*$/, "");
    if (/\.html?$/i.test(name) || /<\s*(html|body|div|p)\b/i.test(raw.slice(0, 2000)))
      return { kind: "html", highlights: parseHtmlExport(raw, title) };
    return { kind: "text", highlights: parseTextExport(raw, title) };
  }

  /* ---------- classifying ---------- */
  var STRIP = " \t\r\n«»\"'“”‘’‹›.,;:!?¡¿()[]{}—–-…*_";
  function strip(s) {
    var a = 0, b = s.length;
    while (a < b && STRIP.indexOf(s.charAt(a)) >= 0) a++;
    while (b > a && STRIP.indexOf(s.charAt(b - 1)) >= 0) b--;
    return s.slice(a, b);
  }
  function normKey(text) { return strip(text.normalize("NFC")).toLowerCase().replace(/\s+/g, " "); }

  function classify(text, cfg) {
    var clean = strip(text), n = clean ? clean.split(/\s+/).length : 0;
    if (n === 0) return ["skip", clean];
    if (n === 1) return ["word", clean];
    if (/[.!?¿¡]\s+\S/.test(clean) && n > 2) return ["quote", clean];
    if (n <= cfg.maxWordsEntry) return ["phrase", clean];
    if (n <= cfg.maxWordsReview) return ["review", clean];
    return ["quote", clean];
  }

  var KIND_ALIASES = {
    "palabra": "word", "word": "word", "locución": "phrase", "locucion": "phrase", "expresión": "phrase",
    "expresion": "phrase", "phrase": "phrase", "expression": "phrase", "idiom": "phrase", "latinismo": "latin", "latin": "latin"
  };

  function hasFlag(note, cfg) { return cfg.reviewFlags.some(function (f) { return (note || "").indexOf(f) >= 0; }); }

  /* ---------- state ---------- */
  function newState(lang) { return { version: 1, config: defaultConfig(lang || "es"), entries: [], srs: {}, ignored: [] }; }

  function importHighlights(state, highlights) {
    var known = {}, ignored = {}, r = { added: 0, quotes: 0, dup: 0, ignored: 0, review: 0, words: [] };
    state.entries.forEach(function (e) { known[e.key] = 1; });
    state.ignored.forEach(function (k) { ignored[k] = 1; });
    highlights.forEach(function (h) {
      var c = classify(h.text, state.config);
      if (c[0] === "skip") return;
      if (c[0] === "quote") { r.quotes++; return; }
      var key = normKey(c[1]);
      if (known[key]) { r.dup++; return; }
      if (ignored[key]) { r.ignored++; return; }
      state.entries.push({
        key: key, term: c[1], headword: c[1], kind: (c[0] === "phrase" || c[0] === "review") ? "phrase" : "word",
        definition: "", pos: "", synonym: "", example: "", note: "",
        book: h.book, author: h.author, page: h.page, added: h.added,
        status: c[0] === "review" ? "review" : "pending"
      });
      known[key] = 1; r.added++; r.words.push(c[1]);
      if (c[0] === "review") r.review++;
    });
    return r;
  }

  /* ---------- prompt and chatbot reply ---------- */
  var PROMPT = "You are an expert lexicographer working with {reference}.\n\n" +
    "A reader highlighted the words and expressions below on their Kindle because they did not know them or wanted to check their meaning. Write a dictionary entry for each one, in {language}.\n\n" +
    "For every item return an object with these fields:\n" +
    "- \"headword\": dictionary form (singular / masculine / infinitive). For expressions and Latin phrases keep the whole expression.\n" +
    "- \"kind\": \"word\", \"phrase\" (idioms, set expressions) or \"latin\" (Latin phrases).\n" +
    "- \"pos\": grammatical category, abbreviated as in the dictionary.\n" +
    "- \"definition\": short and precise, at most 25 words, without repeating the headword.\n" +
    "- \"synonym\": one synonym, or \"\" if there is none.\n" +
    "- \"example\": a NEW natural example sentence (do not quote the book).\n" +
    "- \"note\": usually \"\". Write \"REVIEW\" (you may add a short usage note) if you are not sure the term exists or what it means. Do not invent definitions.\n\n" +
    "Some items may have been highlighted in an inflected form (plural, feminine, conjugated). Define the dictionary form, but keep the \"key\" exactly as given.\n\n" +
    "Reply with ONLY one JSON object, no markdown fences and no commentary. Its keys are the \"key\" values below and each value is the object described above.\n\n" +
    "Items (book is only a hint about the context):\n{items}\n";

  function pending(state) { return state.entries.filter(function (e) { return !e.definition; }); }

  function buildPrompts(state, size) {
    size = size || 40;
    var todo = pending(state), out = [];
    for (var i = 0; i < todo.length; i += size) {
      var items = todo.slice(i, i + size).map(function (e) { return JSON.stringify({ key: e.key, term: e.term, book: e.book }); }).join("\n");
      out.push({ count: Math.min(size, todo.length - i),
                 text: PROMPT.replace("{reference}", state.config.reference).replace("{language}", state.config.languageName)
                   .replace("{items}", function () { return items; }) });
    }
    return out;
  }

  function extractJson(text) {
    text = text.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "");
    try { return JSON.parse(text); } catch (e) { /* fall through */ }
    var spans = [["{", "}"], ["[", "]"]].map(function (p) { return [text.indexOf(p[0]), p[1]]; })
      .filter(function (s) { return s[0] >= 0; }).sort(function (a, b) { return a[0] - b[0]; });
    for (var i = 0; i < spans.length; i++) {
      var b = text.lastIndexOf(spans[i][1]);
      if (b > spans[i][0]) { try { return JSON.parse(text.slice(spans[i][0], b + 1)); } catch (e) { /* next */ } }
    }
    throw new Error("no JSON found");
  }

  function applyDefinition(e, d, cfg) {
    ["headword", "definition", "note", "pos", "synonym", "example"].forEach(function (f) {
      if (d[f] != null) e[f] = String(d[f]);
    });
    var k = String(d.kind || e.kind).toLowerCase();
    e.kind = KIND_ALIASES[k] || e.kind;
    e.status = hasFlag(e.note, cfg) ? "review" : "ok";
  }

  function mergeReply(state, text) {
    var reply = extractJson(text), r = { added: 0, unknown: 0, bad: 0 }, byKey = {};
    state.entries.forEach(function (e) { byKey[e.key] = e; });
    if (Array.isArray(reply)) {
      var o = {};
      reply.forEach(function (x) { if (x && typeof x === "object" && x.key) o[x.key] = x; });
      reply = o;
    }
    Object.keys(reply).forEach(function (key) {
      var d = reply[key];
      if (!d || typeof d !== "object" || !d.definition) { r.bad++; return; }
      var e = byKey[key] || byKey[normKey(key)];
      if (!e) { r.unknown++; return; }
      applyDefinition(e, d, state.config);
      r.added++;
    });
    return r;
  }

  /* ---------- Anki ---------- */
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function tsvField(s) { return /[\t\n"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }

  function ankiTsv(state, labels) {
    labels = labels || {};
    var cfg = state.config;
    return state.entries.filter(function (e) { return e.definition; }).map(function (e) {
      var back = "<b>" + esc(e.headword) + "</b> (" + esc(e.pos || labels["kind_" + e.kind] || e.kind) + ")<br>" + esc(e.definition);
      if (e.synonym) back += "<br>" + esc(labels.synonym || "Synonym") + ": " + esc(e.synonym);
      if (e.example) back += "<br><i>" + esc(e.example) + "</i>";
      var note = e.note || "";
      cfg.reviewFlags.forEach(function (f) { note = note.split(f).join(""); });
      note = note.replace(/^[\s.:]+|[\s.:]+$/g, "");
      if (note) back += "<br><i>" + esc(note) + "</i>";
      back += "<small><br>" + esc(e.book || "") + (e.page ? ", p. " + e.page : "") + "</small>";
      return [e.term, back, (e.book || "").replace(/\W+/g, "_")].map(tsvField).join("\t");
    }).join("\n") + "\n";
  }

  var KV = {
    LANGS: LANGS, defaultConfig: defaultConfig, parseDate: parseDate, parseClippings: parseClippings,
    parseHtmlExport: parseHtmlExport, parseTextExport: parseTextExport, readHighlights: readHighlights,
    normKey: normKey, classify: classify, newState: newState, importHighlights: importHighlights,
    pending: pending, buildPrompts: buildPrompts, extractJson: extractJson, mergeReply: mergeReply,
    applyDefinition: applyDefinition, ankiTsv: ankiTsv, hasFlag: hasFlag
  };
  if (typeof module !== "undefined" && module.exports) module.exports = KV;
  root.KV = KV;
})(typeof window !== "undefined" ? window : globalThis);
