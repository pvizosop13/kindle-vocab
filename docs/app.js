/* kindle-vocab web app: everything runs in this browser; nothing is uploaded anywhere. */
(function () {
  "use strict";
  var LS_KEY = "kindle-vocab-app-v1";
  var INTERVALS = [0, 1, 3, 7, 16, 35], DAY = 86400000;

  var I18N = {
    es: {
      app: "Vocabulario Kindle", entries_n: "{n} entradas", entries_1: "1 entrada",
      t_dict: "Diccionario", t_rev: "Repasar", t_add: "Añadir", t_set: "Ajustes",
      search: "Buscar palabra o significado", all: "Todos",
      synonym: "Sinónimo", in_book: "En el libro: «{t}»", to_check: "Por revisar", lookup: "Ver en un diccionario",
      no_match: "Ninguna entrada coincide.", page: "p.",
      kind_word: "palabra", kind_phrase: "locución", kind_latin: "latinismo",
      edit: "Editar", del: "Borrar", save: "Guardar", cancel: "Cancelar",
      f_head: "Palabra (forma de diccionario)", f_pos: "Categoría", f_def: "Definición", f_syn: "Sinónimo", f_ex: "Ejemplo",
      del_confirm: "¿Borrar «{t}»? No volverá a añadirse al importar de nuevo.",
      pending_n: "{n} sin definición", pending_go: "Añadir definiciones",
      pending_lbl: "Sin definición todavía",
      w_title: "Bienvenido",
      w_1: "Mientras lees en el Kindle (o en su app), <b>subraya</b> cada palabra o expresión que quieras aprender.",
      w_2: "Entra en <b>Añadir</b> y sube tu archivo <i>My Clippings.txt</i> o las exportaciones de la app.",
      w_3: "Copia el texto que te prepara esta página, pégalo en cualquier chatbot y pega aquí su respuesta.",
      w_4: "Estudia en <b>Repasar</b>: tarjetas con repetición espaciada.",
      w_start: "Empezar", w_example: "Ver un ejemplo (Don Quijote)",
      ex_loaded: "Ejemplo cargado. Puedes borrarlo en Ajustes.",
      rev_done: "Sesión terminada", rev_n: "Has repasado {n} palabras.", rev_none: "Nada pendiente hoy",
      rev_ok: "Todas las tarjetas están al día.", rev_next1: "La siguiente toca en 1 día.", rev_next: "La siguiente toca en {n} días.",
      mastered: "{n} de {m} dominadas", show: "Mostrar significado", again: "Otra vez", good: "Bien", easy: "Fácil",
      done_of: "{a} de {b} hechas", queue: "{n} en cola", rev_empty: "Aún no hay palabras con definición. Ve a Añadir.",
      a_h1: "1. Tus subrayados", a_files: "Elegir archivos", a_files_h: "My Clippings.txt, o exportaciones HTML/texto de la app de Kindle. Puedes elegir varios.",
      a_paste: "…o pega aquí los subrayados (uno por línea)", a_read: "Leer subrayados",
      a_none: "Elige un archivo o pega texto primero.",
      a_res: "{f}: {k}, {n} subrayados leídos.", k_clippings: "My Clippings.txt", k_html: "exportación HTML", k_text: "texto", k_paste: "texto pegado",
      a_sum: "Nuevas: {a} · citas ignoradas: {q} · ya conocidas: {d} · descartadas antes: {i}",
      a_newest: "Subrayado más reciente del archivo: {d}. Si es anterior a tu última lectura, el Kindle no está guardando los nuevos (mira el Léeme).",
      a_h2: "2. Definiciones", a_pend: "Palabras sin definición: {n}", a_pend0: "No hay palabras pendientes.",
      a_copy: "Copiar petición {i} de {n} ({c} palabras)", a_copied: "Copiado. Pégalo en un chatbot.",
      a_how: "Pega el texto copiado en el chatbot que prefieras. Luego copia su respuesta completa y pégala aquí abajo.",
      a_bots: "Abrir un chatbot:", a_reply: "Respuesta del chatbot", a_merge: "Añadir definiciones",
      a_reply_none: "Pega primero la respuesta.", a_bad: "No encuentro datos válidos en ese texto. Copia la respuesta entera del chatbot.",
      a_merged: "Definiciones añadidas: {a} · claves desconocidas: {u} · inutilizables: {b}",
      a_copy_fail: "No se pudo copiar automáticamente: el texto está abajo, selecciónalo y cópialo.",
      s_h_lang: "Idioma", s_defs: "Idioma de los libros y las definiciones", s_ui: "Idioma de la aplicación", s_other: "Otro (nombre en inglés)",
      s_h_back: "Copia de seguridad", s_back_t: "Guarda una copia de vez en cuando: los datos viven solo en este navegador.",
      s_save: "Guardar copia (archivo)", s_copyback: "Copiar copia al portapapeles", s_restore: "Restaurar o fusionar copia",
      s_h_anki: "Anki", s_anki: "Descargar archivo para Anki", s_anki_h: "En Anki: Archivo → Importar y marca «Permitir HTML en los campos».",
      s_h_adv: "Avanzado", s_max1: "Máximo de palabras por entrada", s_max2: "Máximo para marcar «¿es una expresión?»",
      s_h_danger: "Borrar todo", s_wipe: "Borrar todos mis datos", s_wipe_c: "¿Borrar todo el diccionario y el progreso de este navegador?",
      s_restored: "Copia incorporada: {n} entradas nuevas.", s_restore_bad: "Ese archivo no parece una copia de seguridad ni un dictionary.json.",
      s_saved: "Archivo preparado.", s_persist: "En iPhone, añade la página a la pantalla de inicio: así Safari no borra los datos si pasan semanas sin abrirla.",
      s_about: "Los datos no salen de tu dispositivo. Código abierto, sin relación con Amazon."
    },
    en: {
      app: "Kindle Vocabulary", entries_n: "{n} entries", entries_1: "1 entry",
      t_dict: "Dictionary", t_rev: "Review", t_add: "Add", t_set: "Settings",
      search: "Search a word or meaning", all: "All",
      synonym: "Synonym", in_book: "In the book: “{t}”", to_check: "To check", lookup: "Look up in a dictionary",
      no_match: "No entry matches.", page: "p.",
      kind_word: "word", kind_phrase: "phrase", kind_latin: "Latin",
      edit: "Edit", del: "Delete", save: "Save", cancel: "Cancel",
      f_head: "Word (dictionary form)", f_pos: "Category", f_def: "Definition", f_syn: "Synonym", f_ex: "Example",
      del_confirm: "Delete “{t}”? It will not come back when you import again.",
      pending_n: "{n} without definition", pending_go: "Add definitions",
      pending_lbl: "No definition yet",
      w_title: "Welcome",
      w_1: "While you read on the Kindle (or its app), <b>highlight</b> every word or expression you want to learn.",
      w_2: "Open <b>Add</b> and upload your <i>My Clippings.txt</i> or the exports from the app.",
      w_3: "Copy the text this page prepares, paste it into any chatbot, and paste its reply back here.",
      w_4: "Study in <b>Review</b>: spaced-repetition flashcards.",
      w_start: "Get started", w_example: "See an example (Moby-Dick)",
      ex_loaded: "Example loaded. You can delete it in Settings.",
      rev_done: "Session finished", rev_n: "You reviewed {n} words.", rev_none: "Nothing due today",
      rev_ok: "All cards are up to date.", rev_next1: "The next one is due in 1 day.", rev_next: "The next one is due in {n} days.",
      mastered: "{n} of {m} mastered", show: "Show meaning", again: "Again", good: "Good", easy: "Easy",
      done_of: "{a} of {b} done", queue: "{n} in queue", rev_empty: "No words with a definition yet. Go to Add.",
      a_h1: "1. Your highlights", a_files: "Choose files", a_files_h: "My Clippings.txt, or HTML/text exports from the Kindle app. You can pick several.",
      a_paste: "…or paste the highlights here (one per line)", a_read: "Read highlights",
      a_none: "Choose a file or paste text first.",
      a_res: "{f}: {k}, {n} highlights read.", k_clippings: "My Clippings.txt", k_html: "HTML export", k_text: "text", k_paste: "pasted text",
      a_sum: "New: {a} · quotes ignored: {q} · already known: {d} · discarded before: {i}",
      a_newest: "Newest highlight in the file: {d}. If it is older than your latest reading, the Kindle is not saving new ones (see the README).",
      a_h2: "2. Definitions", a_pend: "Words without definition: {n}", a_pend0: "Nothing is pending.",
      a_copy: "Copy prompt {i} of {n} ({c} words)", a_copied: "Copied. Paste it into a chatbot.",
      a_how: "Paste the copied text into the chatbot you prefer. Then copy its whole reply and paste it below.",
      a_bots: "Open a chatbot:", a_reply: "Chatbot reply", a_merge: "Add definitions",
      a_reply_none: "Paste the reply first.", a_bad: "I cannot find valid data in that text. Copy the chatbot's whole reply.",
      a_merged: "Definitions added: {a} · unknown keys: {u} · unusable: {b}",
      a_copy_fail: "Could not copy automatically: the text is below, select it and copy it.",
      s_h_lang: "Language", s_defs: "Language of the books and definitions", s_ui: "App language", s_other: "Other (name in English)",
      s_h_back: "Backup", s_back_t: "Save a copy now and then: data lives only in this browser.",
      s_save: "Save backup (file)", s_copyback: "Copy backup to clipboard", s_restore: "Restore or merge a backup",
      s_h_anki: "Anki", s_anki: "Download file for Anki", s_anki_h: "In Anki: File → Import and tick “Allow HTML in fields”.",
      s_h_adv: "Advanced", s_max1: "Max words per entry", s_max2: "Max words to flag “is it an expression?”",
      s_h_danger: "Delete everything", s_wipe: "Delete all my data", s_wipe_c: "Delete the whole dictionary and progress in this browser?",
      s_restored: "Backup merged: {n} new entries.", s_restore_bad: "That file does not look like a backup or a dictionary.json.",
      s_saved: "File ready.", s_persist: "On iPhone, add the page to your Home Screen: that stops Safari erasing the data if weeks pass without opening it.",
      s_about: "Your data never leaves your device. Open source, not affiliated with Amazon."
    }
  };

  var CHATBOTS = [["Claude", "https://claude.ai/new"], ["ChatGPT", "https://chatgpt.com/"], ["Gemini", "https://gemini.google.com/app"]];

  /* ---------- state ---------- */
  var S = load();
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(LS_KEY));
      if (s && s.entries) {
        var base = KV.newState(s.config && s.config.lang || "es");
        s.config = Object.assign(base.config, s.config || {});
        s.srs = s.srs || {}; s.ignored = s.ignored || [];
        return s;
      }
    } catch (e) { /* first run */ }
    var n = KV.newState((navigator.language || "es").slice(0, 2) === "es" ? "es" : "en");
    n.ui = n.config.lang === "es" ? "es" : "en";
    return n;
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ }
  }
  if (!S.ui) S.ui = (S.config.lang === "es") ? "es" : "en";
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }

  function t(k, v) {
    var s = (I18N[S.ui] || I18N.en)[k]; if (s == null) s = k;
    if (v) Object.keys(v).forEach(function (x) { s = s.replace("{" + x + "}", v[x]); });
    return s;
  }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function html(tag, cls, markup) { var n = el(tag, cls); n.innerHTML = markup; return n; }   // markup only from our own strings
  function fold(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function defined() { return S.entries.filter(function (e) { return e.definition; }); }
  function source(e) { return (e.book || "") + (e.page ? " · " + t("page") + " " + e.page : ""); }
  function say(msg) { document.getElementById("live").textContent = msg; }
  function btn(label, cls, fn) { var b = el("button", "btn " + (cls || ""), label); b.type = "button"; b.addEventListener("click", fn); return b; }
  function flagRe() { return new RegExp(S.config.reviewFlags.map(function (f) { return f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"), "g"); }

  /* ---------- shell ---------- */
  var TABS = [["dictionary", "t_dict", "☰"], ["review", "t_rev", "↻"], ["add", "t_add", "＋"], ["settings", "t_set", "⚙"]];
  var tab = "dictionary", main = document.getElementById("main");

  function dueNow(e) { var s = S.srs[e.key]; return !s || s.due <= Date.now(); }
  function chrome() {
    document.documentElement.lang = S.ui; document.title = t("app");
    document.getElementById("title").textContent = t("app");
    var n = S.entries.length;
    document.getElementById("total").textContent = n === 1 ? t("entries_1") : t("entries_n", { n: n });
    var nav = document.getElementById("nav"); nav.textContent = "";
    TABS.forEach(function (x) {
      var b = el("button", "tab"); b.type = "button"; b.setAttribute("role", "link");
      b.setAttribute("aria-selected", String(tab === x[0]));
      if (tab === x[0]) b.setAttribute("aria-current", "page");
      b.appendChild(el("span", "ic", x[2])); b.appendChild(el("span", null, t(x[1])));
      if (x[0] === "review") { var d = defined().filter(dueNow).length; if (d) { var g = el("span", "badge", String(d)); g.setAttribute("aria-hidden", "true"); b.appendChild(g); } }
      b.addEventListener("click", function () { location.hash = x[0]; });
      nav.appendChild(b);
    });
  }
  function render() {
    chrome(); main.textContent = "";
    ({ dictionary: viewDict, review: viewReview, add: viewAdd, settings: viewSettings })[tab]();
  }
  function route() {
    var h = location.hash.replace("#", "");
    var next = TABS.some(function (x) { return x[0] === h; }) ? h : "dictionary";
    if (next !== tab) window.scrollTo(0, 0);
    tab = next; render();
  }
  window.addEventListener("hashchange", route);

  /* ---------- dictionary ---------- */
  var dq = { q: "", book: "", editing: null, open: null };

  function viewDict() {
    if (!S.entries.length) return welcome();
    var inp = el("input"); inp.type = "search"; inp.placeholder = t("search"); inp.setAttribute("aria-label", t("search"));
    inp.autocomplete = "off"; inp.setAttribute("autocapitalize", "off"); inp.spellcheck = false; inp.value = dq.q;
    inp.style.marginTop = "14px";
    main.appendChild(inp);
    var books = []; S.entries.forEach(function (e) { if (e.book && books.indexOf(e.book) < 0) books.push(e.book); });
    var chips = el("div", "chips"); main.appendChild(chips);
    var pend = KV.pending(S);
    var banner = null;
    if (pend.length) {
      banner = el("div", "box"); banner.appendChild(el("p", null, t("pending_n", { n: pend.length })));
      var go = btn(t("pending_go"), "small", function () { location.hash = "add"; }); banner.appendChild(go);
      main.appendChild(banner);
    }
    var list = el("div"); main.appendChild(list);
    function drawChips() {
      chips.textContent = ""; if (books.length < 2) return;
      [""].concat(books).forEach(function (b) {
        var c = el("button", "chip", b || t("all")); c.type = "button"; c.setAttribute("aria-pressed", String(dq.book === b));
        c.addEventListener("click", function () { dq.book = b; drawChips(); drawList(); }); chips.appendChild(c);
      });
    }
    function drawList() {
      list.textContent = "";
      var needle = fold(dq.q.trim());
      var shown = S.entries.filter(function (e) {
        if (dq.book && e.book !== dq.book) return false;
        return !needle || fold([e.term, e.headword, e.definition, e.synonym].join(" ")).indexOf(needle) >= 0;
      }).sort(function (a, b) { return (a.headword || a.term).localeCompare(b.headword || b.term, S.config.lang); });
      if (!shown.length) { list.appendChild(el("p", "empty", t("no_match"))); return; }
      var cur = "";
      shown.forEach(function (e) {
        var L = fold(e.headword || e.term).charAt(0).toUpperCase();
        if (L !== cur) { cur = L; list.appendChild(el("div", "letter", L)); }
        list.appendChild(dq.editing === e.key ? editNode(e) : entryNode(e));
      });
    }
    inp.addEventListener("input", function () { dq.q = inp.value; drawList(); });
    drawChips(); drawList();
  }

  function entryNode(e) {
    var a = el("article", "entry" + (e.definition ? "" : " pend"));
    var hw = el("div", "hw"); hw.appendChild(el("h3", null, e.headword || e.term));
    hw.appendChild(el("span", "pos", (e.pos ? e.pos + " · " : "") + t("kind_" + e.kind)));
    a.appendChild(hw);
    if (fold(e.term) !== fold(e.headword)) a.appendChild(el("div", "seen", t("in_book", { t: e.term })));
    if (!e.definition) a.appendChild(el("p", "note", t("pending_lbl")));
    else {
      a.appendChild(el("p", "def", e.definition));
      if (e.synonym) { var s = el("p", "syn"); s.appendChild(el("b", null, t("synonym") + ": ")); s.appendChild(document.createTextNode(e.synonym)); a.appendChild(s); }
      if (e.example) a.appendChild(el("p", "ex", e.example));
      var re = flagRe(), note = (e.note || "");
      var needs = re.test(note); re.lastIndex = 0;
      note = note.replace(re, "").replace(/^[\s.:,;-]+/, "").trim();
      if (note) a.appendChild(el("p", "note", note));
      if (needs) a.appendChild(el("span", "flag", t("to_check")));
    }
    a.appendChild(el("div", "src", source(e)));
    var acts = el("div", "acts");
    var open = dq.open === e.key;
    var more = el("button", "chip", "⋯"); more.type = "button"; more.setAttribute("aria-expanded", String(open));
    more.setAttribute("aria-label", t("edit") + " / " + t("del"));
    more.addEventListener("click", function () { dq.open = open ? null : e.key; render(); });
    acts.appendChild(more);
    if (S.config.lookupUrl) {
      var l = el("a", null, t("lookup") + " ↗"); l.style.fontSize = ".85rem";
      l.href = S.config.lookupUrl.replace("{}", encodeURIComponent((e.headword || e.term).split(",")[0].trim()));
      l.target = "_blank"; l.rel = "noopener"; acts.appendChild(l);
    }
    a.appendChild(acts);
    if (open) {
      var r = el("div", "row");
      r.appendChild(btn(t("edit"), "alt small", function () { dq.editing = e.key; dq.open = null; render(); }));
      r.appendChild(btn(t("del"), "danger small", function () {
        if (!confirm(t("del_confirm", { t: e.term }))) return;
        S.entries = S.entries.filter(function (x) { return x.key !== e.key; });
        if (S.ignored.indexOf(e.key) < 0) S.ignored.push(e.key);
        delete S.srs[e.key]; dq.open = null; save(); render();
      }));
      r.style.marginTop = "0"; a.appendChild(r);
    }
    return a;
  }

  function editNode(e) {
    var a = el("article", "entry"), fields = {};
    [["headword", "f_head", "text"], ["pos", "f_pos", "text"], ["definition", "f_def", "area"], ["synonym", "f_syn", "text"], ["example", "f_ex", "area"]].forEach(function (f) {
      var lab = el("label", "f", t(f[1])); var inp = el(f[2] === "area" ? "textarea" : "input");
      if (f[2] !== "area") inp.type = "text"; else inp.style.minHeight = "70px";
      inp.value = e[f[0]] || ""; fields[f[0]] = inp; lab.appendChild(inp); a.appendChild(lab);
    });
    var r = el("div", "row");
    r.appendChild(btn(t("save"), "", function () {
      Object.keys(fields).forEach(function (k) { e[k] = fields[k].value.trim(); });
      if (e.definition) e.status = KV.hasFlag(e.note, S.config) ? "review" : "ok";
      dq.editing = null; save(); render();
    }));
    r.appendChild(btn(t("cancel"), "alt", function () { dq.editing = null; render(); }));
    a.appendChild(r); return a;
  }

  function welcome() {
    var b = el("div", "box"); b.appendChild(el("h2", "sec", t("w_title"))); b.firstChild.style.marginTop = "0";
    var ol = el("ol", "steps"); ["w_1", "w_2", "w_3", "w_4"].forEach(function (k) { ol.appendChild(html("li", null, t(k))); });
    b.appendChild(ol);
    b.appendChild(btn(t("w_start"), "", function () { location.hash = "add"; }));
    b.appendChild(btn(t("w_example"), "alt", loadExample));
    main.appendChild(b);
  }

  function loadExample() {
    var lang = S.config.lang === "es" ? "es" : "en";
    Promise.all([fetch("examples/" + lang + ".txt").then(function (r) { return r.text(); }),
                 fetch("examples/" + lang + ".json").then(function (r) { return r.text(); })]).then(function (x) {
      if (S.config.lang !== lang) S.config = KV.defaultConfig(lang);
      var rh = KV.readHighlights("My Clippings.txt", x[0]);
      KV.importHighlights(S, rh.highlights);
      KV.mergeReply(S, x[1]); save(); location.hash = "dictionary"; render(); say(t("ex_loaded"));
    }).catch(function () { alert("Could not load the example (offline?)"); });
  }

  /* ---------- review ---------- */
  var rv = { queue: [], revealed: false, total: 0, done: 0, started: false };
  function startSession() {
    rv.queue = defined().filter(dueNow).sort(function (a, b) {
      return (S.srs[a.key] ? S.srs[a.key].due : 0) - (S.srs[b.key] ? S.srs[b.key].due : 0);
    }).slice(0, 20);
    rv.total = rv.queue.length; rv.done = 0; rv.revealed = false; rv.started = true;
  }
  function grade(kind) {
    var e = rv.queue.shift(), s = S.srs[e.key] || { box: 0, due: 0 };
    if (kind === "again") { s.box = 0; s.due = Date.now() + 60000; rv.queue.push(e); }
    else { s.box = Math.min(INTERVALS.length - 1, s.box + (kind === "easy" ? 2 : 1)); s.due = Date.now() + INTERVALS[s.box] * DAY; rv.done++; }
    S.srs[e.key] = s; save(); rv.revealed = false; render();
  }
  function viewReview() {
    var all = defined();
    if (!all.length) { main.appendChild(el("p", "empty", t("rev_empty"))); return; }
    if (!rv.started) startSession();
    if (!rv.queue.length) {
      var d = el("div", "box ok");
      if (rv.total) { d.appendChild(el("h2", "sec", t("rev_done"))); d.firstChild.style.marginTop = "0"; d.appendChild(el("p", null, t("rev_n", { n: rv.total }))); }
      else { d.appendChild(el("h2", "sec", t("rev_none"))); d.firstChild.style.marginTop = "0"; d.appendChild(el("p", null, t("rev_ok"))); }
      var next = Infinity; all.forEach(function (e) { if (S.srs[e.key]) next = Math.min(next, S.srs[e.key].due); });
      if (next !== Infinity && next > Date.now()) {
        var days = Math.max(1, Math.round((next - Date.now()) / DAY));
        d.appendChild(el("p", null, days === 1 ? t("rev_next1") : t("rev_next", { n: days })));
      }
      var m = all.filter(function (e) { return S.srs[e.key] && S.srs[e.key].box >= 4; }).length;
      d.appendChild(el("p", "src", t("mastered", { n: m, m: all.length })));
      main.appendChild(d); rv.started = false; rv.total = 0; return;
    }
    var e = rv.queue[0], card = el("div", "card");
    card.appendChild(el("div", "from", source(e))); card.appendChild(el("p", "term", e.term));
    if (rv.revealed) {
      var sub = [e.pos, fold(e.headword) !== fold(e.term) ? e.headword : ""].filter(Boolean).join(" · ");
      if (sub) card.appendChild(el("div", "pos", sub));
      card.appendChild(el("p", "def", e.definition));
      if (e.synonym) card.appendChild(el("p", "syn", t("synonym") + ": " + e.synonym));
      if (e.example) card.appendChild(el("p", "ex", e.example));
    }
    main.appendChild(card);
    if (!rv.revealed) main.appendChild(btn(t("show"), "", function () { rv.revealed = true; render(); }));
    else {
      var g = el("div", "grade");
      [["again", "alt"], ["good", ""], ["easy", "alt"]].forEach(function (p) { g.appendChild(btn(t(p[0]), p[1], function () { grade(p[0]); })); });
      main.appendChild(g);
    }
    var pr = el("div", "progress"); pr.appendChild(el("span", null, t("done_of", { a: rv.done, b: rv.total })));
    pr.appendChild(el("span", null, t("queue", { n: rv.queue.length }))); main.appendChild(pr);
  }

  /* ---------- add ---------- */
  var add = { msg1: null, msg2: null, replyText: "", pasteText: "", lastPrompt: "" };

  function msgBox(m) {
    if (!m) return null;
    var b = el("div", "box" + (m.bad ? " bad" : " ok"));
    m.lines.forEach(function (l) { b.appendChild(el("p", null, l)); }); b.setAttribute("role", "status"); return b;
  }
  function readAsText(file) {
    if (file.text) return file.text();
    return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsText(file); });
  }
  function runImport(items) {                       // items: [{name, raw, label}]
    var lines = [], total = { a: 0, q: 0, d: 0, i: 0 }, newest = "";
    items.forEach(function (it) {
      var rh = KV.readHighlights(it.name, it.raw), r = KV.importHighlights(S, rh.highlights);
      lines.push(t("a_res", { f: it.label || it.name, k: t("k_" + (it.label ? "paste" : rh.kind)), n: rh.highlights.length }));
      total.a += r.added; total.q += r.quotes; total.d += r.dup; total.i += r.ignored;
      if (rh.kind === "clippings") rh.highlights.forEach(function (h) { if (h.added > newest) newest = h.added; });
    });
    lines.push(t("a_sum", total));
    if (newest) lines.push(t("a_newest", { d: newest.replace("T", " ") }));
    save(); add.msg1 = { lines: lines }; render(); say(lines[lines.length - 1]);
  }

  function viewAdd() {
    main.appendChild(el("h2", "sec", t("a_h1")));
    main.firstChild.style.marginTop = "18px";
    var lab = el("label", "btn alt file"); lab.textContent = t("a_files");
    var fi = el("input"); fi.type = "file"; fi.multiple = true; lab.appendChild(fi); lab.style.textAlign = "center";
    main.appendChild(lab); main.appendChild(el("p", "hint", t("a_files_h")));
    fi.addEventListener("change", function () {
      var files = Array.prototype.slice.call(fi.files); if (!files.length) return;
      Promise.all(files.map(function (f) { return readAsText(f).then(function (raw) { return { name: f.name, raw: raw }; }); })).then(runImport);
    });
    var pl = el("label", "f", t("a_paste")); var ta = el("textarea"); ta.value = add.pasteText; ta.spellcheck = false;
    ta.addEventListener("input", function () { add.pasteText = ta.value; });
    pl.appendChild(ta); main.appendChild(pl);
    main.appendChild(btn(t("a_read"), "", function () {
      if (!add.pasteText.trim()) { add.msg1 = { bad: true, lines: [t("a_none")] }; return render(); }
      var txt = add.pasteText; add.pasteText = ""; runImport([{ name: "Pasted", raw: txt, label: t("k_paste") }]);
    }));
    var m1 = msgBox(add.msg1); if (m1) main.appendChild(m1);

    main.appendChild(el("h2", "sec", t("a_h2")));
    var pend = KV.pending(S);
    if (!pend.length) main.appendChild(el("p", "muted", t("a_pend0")));
    else {
      main.appendChild(el("p", null, t("a_pend", { n: pend.length })));
      main.appendChild(el("p", "hint", t("a_how")));
      var prompts = KV.buildPrompts(S, 40);
      prompts.forEach(function (p, i) {
        main.appendChild(btn(t("a_copy", { i: i + 1, n: prompts.length, c: p.count }), i ? "alt" : "", function () { copyPrompt(p.text); }));
      });
      if (add.lastPrompt) {
        var back = el("div", "box"); back.appendChild(el("p", null, t("a_copy_fail")));
        var pt = el("textarea"); pt.readOnly = true; pt.value = add.lastPrompt; back.appendChild(pt); main.appendChild(back);
      }
      var bots = el("p", "hint"); bots.appendChild(document.createTextNode(t("a_bots") + " "));
      CHATBOTS.forEach(function (c, i) {
        var a = el("a", null, c[0]); a.href = c[1]; a.target = "_blank"; a.rel = "noopener";
        if (i) bots.appendChild(document.createTextNode(" · ")); bots.appendChild(a);
      });
      main.appendChild(bots);
    }
    var rl = el("label", "f", t("a_reply")); var rt = el("textarea"); rt.value = add.replyText; rt.spellcheck = false;
    rt.addEventListener("input", function () { add.replyText = rt.value; });
    rl.appendChild(rt); main.appendChild(rl);
    main.appendChild(btn(t("a_merge"), "", function () {
      if (!add.replyText.trim()) { add.msg2 = { bad: true, lines: [t("a_reply_none")] }; return render(); }
      var r;
      try { r = KV.mergeReply(S, add.replyText); } catch (e) { add.msg2 = { bad: true, lines: [t("a_bad")] }; return render(); }
      if (!r.added) { add.msg2 = { bad: true, lines: [t("a_merged", { a: r.added, u: r.unknown, b: r.bad }), t("a_bad")] }; return render(); }
      add.replyText = ""; add.msg2 = { lines: [t("a_merged", { a: r.added, u: r.unknown, b: r.bad })] }; save(); render(); say(add.msg2.lines[0]);
    }));
    var m2 = msgBox(add.msg2); if (m2) main.appendChild(m2);
  }

  function copyPrompt(text) {
    function fallback() { add.lastPrompt = text; render(); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { add.lastPrompt = ""; add.msg2 = { lines: [t("a_copied")] }; render(); say(t("a_copied")); }, fallback);
    } else fallback();
  }

  /* ---------- settings ---------- */
  function download(name, mime, text) {
    var blob = new Blob([text], { type: mime });
    var file = null; try { file = new File([blob], name, { type: mime }); } catch (e) { /* old browser */ }
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
      navigator.share({ files: [file], title: name }).catch(function () {}); return;
    }
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function backupText() {
    return JSON.stringify({ format: "kindle-vocab-backup", version: 1, config: S.config, ui: S.ui, entries: S.entries, srs: S.srs, ignored: S.ignored }, null, 1);
  }
  function restore(text) {
    var data = KV.extractJson(text), entries = Array.isArray(data) ? data : data.entries;
    if (!Array.isArray(entries)) throw new Error("bad");
    var have = {}; S.entries.forEach(function (e) { have[e.key] = e; });
    var added = 0;
    entries.forEach(function (e) {
      if (!e || !e.key || !e.term) return;
      var cur = have[e.key];
      if (!cur) { var c = Object.assign({ definition: "", pos: "", synonym: "", example: "", note: "", headword: e.term, kind: "word", status: "pending" }, e); S.entries.push(c); have[e.key] = c; added++; }
      else if (!cur.definition && e.definition) Object.assign(cur, e);
    });
    if (!Array.isArray(data) && data.srs) Object.keys(data.srs).forEach(function (k) { if (!S.srs[k]) S.srs[k] = data.srs[k]; });
    if (!Array.isArray(data) && data.ignored) data.ignored.forEach(function (k) { if (S.ignored.indexOf(k) < 0) S.ignored.push(k); });
    if (!Array.isArray(data) && data.config && !S.entries.length) S.config = Object.assign(S.config, data.config);
    return added;
  }

  function sel(label, options, value, onchange) {
    var l = el("label", "f", label), s = el("select");
    options.forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; if (o[0] === value) op.selected = true; s.appendChild(op); });
    s.addEventListener("change", function () { onchange(s.value); }); l.appendChild(s); return l;
  }

  var setMsg = null;
  function viewSettings() {
    main.appendChild(el("h2", "sec", t("s_h_lang"))); main.firstChild.style.marginTop = "18px";
    var langs = Object.keys(KV.LANGS).map(function (c) { return [c, KV.LANGS[c][0] + " (" + c + ")"]; });
    var cur = KV.LANGS[S.config.lang] ? S.config.lang : "other";
    main.appendChild(sel(t("s_defs"), langs.concat([["other", t("s_other")]]), cur, function (v) {
      if (v === "other") { var n = prompt(t("s_other"), ""); if (!n) return render(); S.config = Object.assign(S.config, KV.defaultConfig(n.trim().toLowerCase().slice(0, 12)), { languageName: n.trim() }); }
      else S.config = Object.assign(S.config, KV.defaultConfig(v));
      save(); render();
    }));
    main.appendChild(sel(t("s_ui"), [["es", "Español"], ["en", "English"]], S.ui, function (v) { S.ui = v; save(); render(); }));

    main.appendChild(el("h2", "sec", t("s_h_back")));
    main.appendChild(el("p", "hint", t("s_back_t")));
    main.appendChild(el("p", "hint", t("s_persist")));
    main.appendChild(btn(t("s_save"), "", function () { download("kindle-vocab-backup.json", "application/json", backupText()); }));
    main.appendChild(btn(t("s_copyback"), "alt", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(backupText()).then(function () { say(t("a_copied")); setMsg = { lines: [t("a_copied")] }; render(); });
    }));
    var rl = el("label", "btn alt file"); rl.textContent = t("s_restore"); rl.style.textAlign = "center";
    var ri = el("input"); ri.type = "file"; rl.appendChild(ri); main.appendChild(rl);
    ri.addEventListener("change", function () {
      if (!ri.files[0]) return;
      readAsText(ri.files[0]).then(function (txt) {
        try { var n = restore(txt); save(); setMsg = { lines: [t("s_restored", { n: n })] }; }
        catch (e) { setMsg = { bad: true, lines: [t("s_restore_bad")] }; }
        render();
      });
    });
    var mb = msgBox(setMsg); if (mb) { main.appendChild(mb); setMsg = null; }

    main.appendChild(el("h2", "sec", t("s_h_anki")));
    main.appendChild(btn(t("s_anki"), "alt", function () {
      var labels = {}; ["kind_word", "kind_phrase", "kind_latin", "synonym"].forEach(function (k) { labels[k] = t(k); });
      download("anki.tsv", "text/tab-separated-values", KV.ankiTsv(S, labels));
    }));
    main.appendChild(el("p", "hint", t("s_anki_h")));

    var det = el("details"); det.appendChild(el("summary", null, t("s_h_adv")));
    [["maxWordsEntry", "s_max1"], ["maxWordsReview", "s_max2"]].forEach(function (f) {
      var l = el("label", "f", t(f[1])), i = el("input"); i.type = "number"; i.min = 1; i.max = 12; i.value = S.config[f[0]];
      i.addEventListener("change", function () { var v = parseInt(i.value, 10); if (v > 0) { S.config[f[0]] = v; save(); } }); l.appendChild(i); det.appendChild(l);
    });
    main.appendChild(det);

    main.appendChild(el("h2", "sec", t("s_h_danger")));
    main.appendChild(btn(t("s_wipe"), "danger", function () {
      if (!confirm(t("s_wipe_c"))) return;
      var keep = { lang: S.config.lang, ui: S.ui }; S = KV.newState(keep.lang); S.ui = keep.ui; save(); rv.started = false; render();
    }));
    main.appendChild(el("p", "hint", t("s_about")));
  }

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(function () {});
  window.__kv = { get state() { return S; } };
  route();
})();
