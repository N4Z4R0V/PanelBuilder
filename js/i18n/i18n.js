'use strict';
/* =====================================================================
   WIELOJĘZYCZNOŚĆ (i18n)
   Językiem źródłowym jest polski – teksty w kodzie pozostają po polsku, a pakiet językowy mapuje
   polski tekst → tłumaczenie. Interfejs jest tłumaczony „w locie” (węzły tekstowe oraz atrybuty
   title / placeholder / aria-label / alt), więc nowy język nie wymaga zmian w kodzie aplikacji.

   Pakiet językowy (plik js/i18n/xx.js lub plik .json wczytywany z menu języka):
     PB.i18n.register('de', 'Deutsch', {
       dict:  { 'Polski tekst': 'Übersetzung', … },
       rules: [ ['^Zaznaczono (\\d+) el\\.$', 'Ausgewählt: {1}'] ]      // teksty z liczbami / nazwami
     });
   W regułach: {1} = fragment dosłownie, {t1} = fragment przetłumaczony słownikiem.
   Zawartość płótna (#board) i pola edycji nigdy nie są tłumaczone – to treść użytkownika.
   ===================================================================== */
(function () {
  const PB = window.PB = window.PB || {};
  const LKEY = 'panelbuilder_lang', PKEY = 'panelbuilder_langpacks';
  const I = PB.i18n = { defaultLang: 'en', lang: 'pl', langs: { pl: { name: 'Polski', dict: {}, rx: [], custom: false } }, seen: new Set(), listeners: [] };
  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  const hasLetter = s => /\p{L}/u.test(s);

  I.register = function (code, name, pack, custom) {
    code = String(code || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 12);
    if (!code || code === 'pl') return null;
    pack = pack || {};
    const dict = Object.create(null);
    Object.keys(pack.dict || {}).forEach(k => { if (typeof pack.dict[k] === 'string') dict[norm(k)] = pack.dict[k]; });
    Object.keys(dict).forEach(k => { if (/ \(px\)$/.test(k) && typeof dict[k] === 'string') { const s = k.replace(/ \(px\)$/, ''); if (!(s in dict)) dict[s] = dict[k].replace(/ \(px\)$/, ''); } });   // etykiety pól liczbowych w inspektorze są bez jednostki (px w podpowiedzi)
    const rx = [];
    (pack.rules || []).forEach(r => { try { if (Array.isArray(r) && typeof r[1] === 'string') rx.push([new RegExp(r[0]), r[1]]); } catch (e) {} });
    if (pack.locale && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(pack.locale)) I.locales[code] = pack.locale;   // opcjonalnie: język i format panelu dla tego języka (np. "de-DE")
    const ex = I.langs[code];
    if (ex && !ex.custom && !custom) {   // dopisanie kolejnej części do wbudowanego pakietu (np. szablony)
      // to samo słowo w szablonie i w programie może znaczyć co innego („Dostępność” w CV): napis programu zostaje, a wersję z szablonu bierze tylko I.tpl
      ex.tdict = ex.tdict || {}; Object.keys(dict).forEach(k => { if (k in ex.dict && ex.dict[k] !== dict[k]) ex.tdict[k] = dict[k]; else ex.dict[k] = dict[k]; }); ex.rx.push(...rx); ex.rules = ex.rules.concat(pack.rules || []);
    } else I.langs[code] = { name: String(name || code).slice(0, 40), dict, rx, custom: !!custom, rules: pack.rules || [] };
    return code;
  };

  /* tłumaczenie jednego tekstu; nieznany tekst zostaje bez zmian */
  I.t = function (s) {
    if (I.lang === 'pl' || typeof s !== 'string' || !s) return s;
    const p = I.langs[I.lang]; if (!p) return s;
    const k = norm(s); if (!k) return s;
    let r = p.dict[k];
    if (r === undefined) {
      for (let i = 0; i < p.rx.length; i++) {
        const m = p.rx[i][0].exec(k);
        if (m) { r = p.rx[i][1].replace(/\{(t?)(\d)\}/g, (_, t, n) => m[+n] === undefined ? '' : t ? I.t(m[+n]) : m[+n]); break; }
      }
    }
    if (r === undefined) return s;
    const a = s.search(/\S/), b = s.length - (s.length - s.replace(/\s+$/, '').length);
    return s.slice(0, a) + r + s.slice(b);
  };

  /* ---------- tłumaczenie DOM ---------- */
  const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  const textRec = new WeakMap(), attrRec = new WeakMap();
  const SKIP = 'script,style,textarea,svg,[data-no-i18n],#board';   // teksty (w tym zawartość textarea)
  const SKIP_A = 'script,style,[data-no-i18n],#board';               // atrybuty
  const skipped = el => !el || (el.closest && el.closest(SKIP));
  function trText(n) {
    const p = n.parentNode; if (!p || skipped(p.nodeType === 1 ? p : p.parentElement)) return;
    let r = textRec.get(n);
    if (r && n.data === r.s) {
      const v = I.lang === 'pl' ? r.o : I.t(r.o);
      if (v !== r.s) { n.data = v; r.s = v; }
      return;
    }
    const o = n.data;
    if (!hasLetter(o)) { if (r) textRec.delete(n); return; }
    I.seen.add(norm(o));
    const v = I.lang === 'pl' ? o : I.t(o);
    textRec.set(n, { o, s: v });
    if (v !== o) n.data = v;
  }
  function trAttr(el, name) {
    if (!el.hasAttribute || !el.hasAttribute(name) || (el.closest && el.closest(SKIP_A))) return;
    let m = attrRec.get(el); if (!m) attrRec.set(el, m = {});
    const cur = el.getAttribute(name), r = m[name];
    if (r && cur === r.s) {
      const v = I.lang === 'pl' ? r.o : I.t(r.o);
      if (v !== r.s) { el.setAttribute(name, v); r.s = v; }
      return;
    }
    if (!hasLetter(cur)) { delete m[name]; return; }
    I.seen.add(norm(cur));
    const v = I.lang === 'pl' ? cur : I.t(cur);
    m[name] = { o: cur, s: v };
    if (v !== cur) el.setAttribute(name, v);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { trText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (root.closest && root.closest(SKIP_A)) return; ATTRS.forEach(a => trAttr(root, a)); if (skipped(root)) return; }
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.nodeType === 1 && n.matches(SKIP_A) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    let n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) trText(n); else ATTRS.forEach(a => trAttr(n, a));   // trText sam pomija textarea / svg
    }
  }
  let titleOrig = null;
  function applyAll() {
    if (titleOrig === null) titleOrig = document.title;
    document.title = I.lang === 'pl' ? titleOrig : I.t(titleOrig);
    document.documentElement.lang = I.lang;
    walk(document.body);
  }
  let mo = null;
  function observe() {
    if (mo || !window.MutationObserver) return;
    mo = new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') trText(m.target);
        else if (m.type === 'attributes') trAttr(m.target, m.attributeName);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* ---------- wybór języka ---------- */
  I.setLang = function (code) {
    if (!I.langs[code]) code = 'pl';
    I.lang = code;
    try { localStorage.setItem(LKEY, code); } catch (e) {}
    applyAll();
    I.listeners.forEach(f => { try { f(code); } catch (e) { console.warn('[PanelBuilder] nasłuch zmiany języka', e); } });
  };
  /* teksty widziane w interfejsie, które nie mają tłumaczenia w bieżącym języku (pomoc przy tworzeniu pakietu) */
  /* język i format panelu odpowiadający językowi interfejsu (nowe panele, wczytane szablony) */
  I.locales = { en: 'en-US' };
  I.panelLocale = () => I.locales[I.lang] || 'pl-PL';
  I.missing = () => I.lang === 'pl' ? [] : [...I.seen].filter(s => I.t(s) === s);
  I.list = () => Object.keys(I.langs).map(c => ({ code: c, name: I.langs[c].name, custom: I.langs[c].custom }));

  /* ---------- własne pakiety (zapisane w przeglądarce) ---------- */
  I.addPack = function (obj) {
    if (!obj || typeof obj !== 'object' || !obj.dict || typeof obj.dict !== 'object') throw new Error('bad');
    const code = I.register(obj.code, obj.name, obj, true); if (!code) throw new Error('code');
    let all = {}; try { all = JSON.parse(localStorage.getItem(PKEY) || '{}') || {}; } catch (e) {}
    all[code] = { code, name: obj.name, locale: obj.locale, dict: obj.dict, rules: obj.rules || [] };
    try { localStorage.setItem(PKEY, JSON.stringify(all)); } catch (e) {}
    return code;
  };
  I.removePack = function (code) {
    if (!I.langs[code] || !I.langs[code].custom) return;
    delete I.langs[code];
    let all = {}; try { all = JSON.parse(localStorage.getItem(PKEY) || '{}') || {}; } catch (e) {}
    delete all[code]; try { localStorage.setItem(PKEY, JSON.stringify(all)); } catch (e) {}
    if (I.lang === code) I.setLang('pl');
  };
  /* szablon do przetłumaczenia: wszystkie znane polskie teksty (z pakietów wbudowanych) */
  I.template = function () {
    const dict = {}, rules = [];
    Object.keys(I.langs).forEach(c => {
      if (c === 'pl' || I.langs[c].custom) return;
      Object.keys(I.langs[c].dict).forEach(k => { dict[k] = k; });
      (I.langs[c].rules || []).forEach(r => { if (!rules.some(x => x[0] === r[0])) rules.push([r[0], r[1]]); });
    });
    return { code: 'xx', name: 'Nazwa języka', locale: 'xx-XX', dict, rules };
  };

  /* tłumaczenie tekstów domyślnych nowo tworzonego elementu (etykieta, podpowiedź) */
  I.el = function (el) {
    if (I.lang === 'pl' || !el) return el;
    ['label', 'placeholder'].forEach(k => { if (typeof el[k] === 'string' && el[k]) el[k] = I.t(el[k]); });
    return el;
  };

  /* tłumaczenie treści szablonu przy jego wczytaniu (etykiety, podpowiedzi, komórki tabel, dane wykresów, nazwa panelu) */
  I.tpl = function (d) {
    if (I.lang === 'pl' || !d) return d;
    const own = (I.langs[I.lang] || {}).tdict || {}, t = s => { const k = typeof s === 'string' ? norm(s) : ''; return k in own ? own[k] : I.t(s); };
    if (I.locales[I.lang] && d.panel) d.panel.locale = I.locales[I.lang];
    if (d.panel && d.panel.title) d.panel.title = t(d.panel.title);
    (d.elements || []).forEach(e => {
      ['label', 'placeholder', 'ariaLabel', 'suffix', 'srcCol', 'quizTitle', 'quizIntro', 'quizGood', 'quizPoor', 'clockDone'].forEach(k => { if (typeof e[k] === 'string' && e[k]) e[k] = t(e[k]); });
      if (Array.isArray(e.rules)) e.rules = e.rules.map(u => ({ ...u, v: t(u.v) }));   // reguły kolorów porównują się z przetłumaczonymi komórkami
      if (Array.isArray(e.rows)) e.rows = e.rows.map(r => Array.isArray(r) ? r.map(c => typeof c === 'string' && !/^\s*=/.test(c) ? t(c) : c) : r);
      if (typeof e.chartTitle === 'string') e.chartTitle = t(e.chartTitle);
      if (typeof e.chartSeries === 'string') e.chartSeries = e.chartSeries.split(';').map(s => t(s.trim())).join('; ');
      if (typeof e.data === 'string') e.data = e.data.split('\n').map(l => { const m = /^(.*?)(:\s*.*)$/.exec(l); return m ? t(m[1]) + m[2] : t(l); }).join('\n');
      if (typeof e.formula === 'string') e.formula = e.formula.replace(/"([^"]+)"/g, (_, s) => '"' + t(s) + '"');
    });
    return d;
  };

  /* start: wczytaj własne pakiety i zapamiętany język */  try {
    const all = JSON.parse(localStorage.getItem(PKEY) || '{}') || {};
    Object.keys(all).forEach(c => { try { I.register(all[c].code, all[c].name, all[c], true); } catch (e) {} });
  } catch (e) {}
  I.boot = function () {
    if (I.booted) return; I.booted = true;
    let want = null; try { want = localStorage.getItem(LKEY); } catch (e) {}
    I.lang = want && I.langs[want] ? want : (I.langs[I.defaultLang] ? I.defaultLang : 'pl');   // domyślnie angielski, dopóki użytkownik nie wybierze innego języka
    observe(); applyAll();
  };
  /* Start: w index.html wywołanie PB.i18n.boot() następuje PO wczytaniu pakietów językowych; to zabezpieczenie na wypadek jego braku. */
  document.addEventListener('DOMContentLoaded', I.boot);
})();
