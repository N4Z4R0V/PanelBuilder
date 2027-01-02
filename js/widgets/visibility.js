'use strict';
/* =====================================================================
   DZIAŁANIA NA STRONIE: pokazywanie i ukrywanie elementów przyciskiem, zakładki z treścią, okna otwierane i zamykane
   Dane elementu (wszystkie opcjonalne):
     startOff – ukryty, dopóki nie pokaże go przycisk
     tabOf    – 'idZakładek:numer': widoczny tylko w tej zakładce
     ifId, ifOp, ifVal – warunek: id pola (albo 'fx' = formuła w ifVal), porównanie i wartość; element widać, gdy jest spełniony
     action   – 'toggle' | 'show' | 'hide' | 'tab' (przycisk), actTo – 'idElementu', 'g:idGrupy' albo 'idZakładek:numer'
   pbVis i pbCond trafiają też do wyeksportowanego HTML (toString) – muszą zostać samodzielnymi funkcjami globalnymi.
   ===================================================================== */
const VIS_ACTS = ['toggle', 'show', 'hide', 'tab'];

/* ---------- zakładki w edytorze: widać treść aktywnej ---------- */
const tabNames = e => { const l = String(e.label).split(',').map(s => s.trim()).filter(Boolean); return l.length ? l : ['1']; };
const tabCur = e => clamp(Math.round(+e.active || 1), 1, tabNames(e).length);
// zakładki, do których należy element; po usunięciu ostatnich zakładek z listy jego treść przechodzi do ostatniej istniejącej
function tabRef(v) {
  const [id, n] = String(v || '').split(':'), T = n ? byId(id) : null;
  return T && T.type === 'tabs' ? { T, n: clamp(+n || 1, 1, tabNames(T).length) } : null;
}
function tabHid(e, d = 0) {
  const r = e.tabOf && d < 9 ? tabRef(e.tabOf) : null;
  return !!r && r.T !== e && (tabCur(r.T) !== r.n || tabHid(r.T, d + 1));
}
// przełącza zakładki tak, żeby element było widać (np. po wybraniu go na liście warstw)
function tabShow(e, d = 0) {
  const r = e && e.tabOf && d < 9 ? tabRef(e.tabOf) : null; if (!r || r.T === e) return;
  r.T.active = r.n; tabShow(r.T, d + 1);
}
// kliknięcie zakładki na płótnie przełącza treść, ale tylko tam, gdzie jakaś treść jest przypisana
function tabClick(el, x, y) {
  if (!elements.some(e => (tabRef(e.tabOf) || {}).T === el)) return false;
  const n = board.querySelector(`.el[data-id="${el.id}"]`); if (!n) return false;
  const i = $$('[role="tab"]', n).findIndex(t => { const r = t.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
  if (i < 0 || i + 1 === tabCur(el)) return false;
  el.active = i + 1; commit(); refresh(); return true;
}

/* ---------- warunki ---------- */
const COND_BOOL = [['on', 'jest zaznaczone'], ['off', 'nie jest zaznaczone']], COND_NUM = [['gt', 'jest większe niż'], ['lt', 'jest mniejsze niż'], ['eq', 'jest równe'], ['ne', 'jest różne od']];
const COND_PICK = [['is', 'ma wybrane'], ['isnt', 'nie ma wybranego']], COND_FULL = [['full', 'jest wypełnione'], ['empty', 'jest puste']], COND_TEXT = [...COND_FULL, ['is', 'ma treść'], ['isnt', 'ma inną treść niż']];
const COND_OPS = { checkbox:COND_BOOL, radio:COND_BOOL, switch:COND_BOOL, select:COND_PICK, radiogroup:COND_PICK, checklist:[['has', 'ma zaznaczone'], ['hasnt', 'nie ma zaznaczonego']], input:[...COND_TEXT, ...COND_NUM], textarea:COND_FULL, search:COND_TEXT, date:COND_FULL, time:COND_FULL, signature:[['full', 'jest złożony'], ['empty', 'nie jest złożony']],
  slider:COND_NUM, rating:COND_NUM, range:COND_NUM, formula:COND_NUM, quiz:[...COND_NUM, ['full', 'jest ukończony'], ['empty', 'nie jest ukończony']] };
const condOpts = f => f.type === 'select' ? fxOptions(f.label).map(o => o.t) : f.type === 'radiogroup' || f.type === 'checklist' ? exOpts(f.label, 'Opcja', f.type === 'radiogroup').map(o => o.t) : null;
const condOp = (e, f) => { const L = COND_OPS[f.type]; return L.some(o => o[0] === e.ifOp) ? e.ifOp : L[0][0]; };
const condNoVal = op => ['on', 'off', 'full', 'empty'].includes(op);
// warunek gotowy do sprawdzenia [ID pola, porównanie, wartość]; null = brak lub niedokończony (np. po usunięciu pola) i element jest widoczny
function condOf(e) {
  const v = String(e.ifVal ?? '').trim(); if (!e.ifId) return null;
  if (e.ifId === 'fx') return v ? ['', 'fx', v] : null;
  const f = byId(e.ifId); if (!f || f === e || !COND_OPS[f.type] || !f.aiId || isOut(f) || !inPanel(f)) return null;
  const op = condOp(e, f), L = condOpts(f); return condNoVal(op) ? [f.aiId, op, ''] : v && (!L || L.includes(v)) ? [f.aiId, op, v] : null;
}
function pbCond(L, c, val, txt) {
  var op = c[1], v = c[2], r, t;
  if (op === 'fx') { r = L.evalAny(v, { v: val, t: txt }); return typeof r === 'string' ? r !== '' : +r !== 0; }   // błąd w formule (NaN) nie ukrywa elementu
  if (op === 'on') return val(c[0]) !== 0; if (op === 'off') return val(c[0]) === 0;
  t = String(txt(c[0])).replace(/^\s+|\s+$/g, '');
  if (op === 'full') return t !== ''; if (op === 'empty') return t === '';
  if (op === 'is' || op === 'isnt') return (t.toLowerCase() === v.toLowerCase()) === (op === 'is');
  if (op === 'has' || op === 'hasnt') return ((', ' + t + ', ').indexOf(', ' + v + ', ') >= 0) === (op === 'has');
  // próg wpisuje się po swojemu: „4,5” to ułamek także w panelu z angielskim zapisem, a przecinek co trzy cyfry czyta się wg języka panelu
  t = String(v).replace(/\s/g, ''); t = L.time(t) ? +L.time(t) : /^-?\d{1,3}([.,]\d{3})+/.test(t) ? L.num(t) : parseFloat(t.replace(',', '.')) || 0;
  r = val(c[0]); return op === 'gt' ? r > t : op === 'lt' ? r < t : (Math.abs(r - t) < 1e-9) === (op === 'eq');
}
const condMet = e => { const c = condOf(e); return !c || pbCond(PBFX, c, id => fxModelVal(id), fxModelText); };
const condNeeded = () => elements.some(e => !isOut(e) && inPanel(e) && condOf(e));

/* ---------- kto co ukrywa ---------- */
const visAct = e => e.type === 'button' && VIS_ACTS.includes(e.action);
const visIds = to => /^g:/.test(to || '') ? elements.filter(e => e.groupId === to.slice(2)).map(e => e.id) : byId(to) ? [to] : [];
const visTarget = e => !!e.startOff || elements.some(b => visAct(b) && b.action !== 'tab' && visIds(b.actTo).includes(e.id));
const visNeeded = () => elements.some(e => !isOut(e) && inPanel(e) && (e.startOff || tabRef(e.tabOf) || condOf(e) || (visAct(e) && (e.action === 'tab' ? tabRef(e.actTo) : visIds(e.actTo).length))));

/* Okno i kontener zabierają ze sobą to, co na nich leży – bez grupowania. Element należy do najwyższego takiego podłoża pod swoim środkiem;
   okno lub kontener w oknie musi być od niego wyraźnie mniejszy, inaczej dwa okna ustawione w tym samym miejscu otwierałyby się razem. */
function visMap(list) {
  const own = new Map(), bases = list.filter(e => ['window', 'box'].includes(e.type) && (visTarget(e) || condOf(e))), pos = new Map(list.map((e, i) => [e, i]));
  if (bases.length) list.forEach(e => {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2, base = bases.includes(e);
    for (let i = bases.length - 1; i >= 0; i--) {
      const b = bases[i]; if (b === e || pos.get(b) >= pos.get(e)) continue;
      if (cx < b.x || cx > b.x + b.w || cy < b.y || cy > b.y + b.h) continue;
      if (base && (e.x < b.x || e.y < b.y || e.x + e.w > b.x + b.w || e.y + e.h > b.y + b.h || e.w * e.h > b.w * b.h * .9)) continue;
      if (e.tabOf && b.tabOf && e.tabOf !== b.tabOf && e.tabOf.split(':')[0] === b.tabOf.split(':')[0]) continue;   // inna zakładka w tym samym miejscu
      if (visAct(e) && ['show', 'toggle'].includes(e.action) && visIds(e.actTo).includes(b.id)) continue;   // przycisk otwierający nie może zniknąć razem z oknem
      own.set(e, b); break;
    }
  });
  const T = e => { const r = tabRef(e.tabOf); return r && r.T !== e ? r : null; };
  // zakładki schowane w edytorze nie trafią na stronę, więc ich nieaktywna treść też zostaje ukryta
  const off = e => !!e.startOff || (!!T(e) && !list.includes(T(e).T) && tabHid(e));
  const met = new Map(list.map(e => [e, condMet(e)]));
  // pole schowane warunkiem chowa też to, co od niego zależy, np. NIP po odznaczeniu „Firma”, gdy pytał o niego „Płatnik VAT”
  const gone = (e, d = 0) => d < 20 && (met.get(e) === false || (!!T(e) && gone(T(e).T, d + 1)) || (own.has(e) && gone(own.get(e), d + 1)));
  for (let ch = true; ch;) { ch = false; list.forEach(e => { if (met.get(e) && e.ifId !== 'fx' && condOf(e) && gone(byId(e.ifId))) { met.set(e, false); ch = true; } }); }
  const hid = (e, d = 0) => d < 20 && (off(e) || met.get(e) === false || tabHid(e) || (!!T(e) && hid(T(e).T, d + 1)) || (own.has(e) && hid(own.get(e), d + 1)));
  return { hid, attr: e => ` data-pbe="${esc(e.id)}"${own.has(e) ? ` data-pbp="${esc(own.get(e).id)}"` : ''}${T(e) && list.includes(T(e).T) ? ` data-pbtab="${esc(T(e).T.id)}:${T(e).n}"` : ''}${off(e) ? ' data-pbh' : ''}${condOf(e) ? ` data-pbif="${esc(JSON.stringify(condOf(e)))}"${met.get(e) ? '' : ' data-pbn'}` : ''}${hid(e) ? ' data-pbo' : ''}` };
}
// stan początkowy strony – taki widać w obrazach, SVG i PDF
function startVisible(list) { if (!list.some(e => e.startOff || e.tabOf || e.ifId)) return list; const V = visMap(list); return list.filter(e => !V.hid(e)); }

// edytor: przełącznik na liście warstw chowa elementy, których nie widać na starcie, żeby okna nie zasłaniały reszty panelu
const visStartHid = () => elements.filter(e => !isOut(e) && (e.startOff || condOf(e)));
function visEditOff() {
  if (!ui.hideOff || ui.live) { ui.offSet = null; return; }
  const list = elements.filter(e => !isOut(e)), V = visMap(list); ui.offSet = new Set(list.filter(e => V.hid(e)).map(e => e.id));
}

/* ---------- działanie na stronie i w Podglądzie ---------- */
function pbVis(live) {
  var M = {}, back = {};
  function all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function g(n, k) { return n.getAttribute('data-pb' + k) || ''; }
  function tabs(n) { return all('[role="tab"]', n); }
  function cur(n) { var t = tabs(n), i; for (i = 0; i < t.length; i++) if (t[i].getAttribute('aria-selected') === 'true') return i + 1; return 1; }
  function scan() { M = {}; all('[data-pbe]').forEach(function (n) { M[g(n, 'e')] = n; }); }
  function own(n, a, d) { var t; return !!n && d < 20 && (n.hasAttribute(a) || (!!(t = g(n, 'tab').split(':'))[1] && own(M[t[0]], a, d + 1)) || own(M[g(n, 'p')], a, d + 1)); }
  function off(n, d) {
    if (!n || d > 20) return false; if (n.hasAttribute('data-pbh') || n.hasAttribute('data-pbn')) return true;
    var t = g(n, 'tab').split(':'), T = t[1] && M[t[0]];
    return (!!T && (cur(T) !== +t[1] || off(T, d + 1))) || off(M[g(n, 'p')], d + 1);
  }
  function ids(b) { return g(b, 'to').split(' ').map(function (i) { return M[i]; }).filter(Boolean); }
  function isOn(n) { return !n.hasAttribute('data-pbh'); }
  function sync() {
    var k, n; scan();
    for (k in M) { n = M[k]; if (off(n, 0)) n.setAttribute('data-pbo', ''); else n.removeAttribute('data-pbo'); }
    all('[data-pbvis="toggle"],[data-pbvis="show"]').forEach(function (b) { b.setAttribute('aria-expanded', ids(b).some(isOn) ? 'true' : 'false'); });
  }
  function pick(id, i) { var t = M[id] && tabs(M[id])[i - 1]; if (t) t.click(); }
  function close(n) { n.setAttribute('data-pbh', ''); sync(); var b = back[g(n, 'e')]; if (b && b.focus) b.focus(); }
  // odsłania pole ukryte w innej zakładce (np. z błędem w formularzu); ukrytego przyciskiem nie rusza
  function open(n, d) { var t; if (!n || d > 20) return; t = g(n, 'tab').split(':'); if (t[1]) { open(M[t[0]], d + 1); pick(t[0], +t[1]); } open(M[g(n, 'p')], d + 1); }
  function near(e, s) { return e.target && e.target.closest ? e.target.closest(s) : null; }
  function click(e) {
    if (live && !live()) return;
    var t = near(e, '[role="tab"]'), n = t && t.closest('[data-pbe]'), b = near(e, '[data-pbvis]'), x = near(e, '[data-pbclose]'); scan();
    if (n) { tabs(n).forEach(function (o) { o.setAttribute('aria-selected', o === t ? 'true' : 'false'); if (o.hasAttribute('tabindex')) o.setAttribute('tabindex', o === t ? '0' : '-1'); }); sync(); }
    else if (x) { n = x.closest('[data-pbe]'); if (n) close(n); }
    else if (b) {
      var k = g(b, 'vis'), L = ids(b);
      if (k === 'tab') { t = g(b, 'to').split(':'); pick(t[0], +t[1]); return; }
      var on = k === 'show' || (k === 'toggle' && !L.some(isOn));
      L.forEach(function (n) { if (on) { n.removeAttribute('data-pbh'); back[g(n, 'e')] = b; } else n.setAttribute('data-pbh', ''); });
      sync();
      if (on) L.forEach(function (n) { x = n.querySelector('[data-pbclose]'); if (x) x.focus({ preventScroll: true }); });
    }
  }
  function key(e) {
    if (live && !live()) return;
    var t = near(e, '[role="tab"],[data-pbclose]'), k = e.key;
    if (k === 'Escape') {
      scan(); var w = all('[data-pbclose]').map(function (x) { return x.closest('[data-pbe]'); }).filter(function (n) { return n && !off(n, 0) && !n.closest('[hidden]'); }).pop();
      if (w) { e.stopImmediatePropagation(); close(w); }
      return;
    }
    if (!t || !t.closest('[data-pbe]')) return;
    if (k === 'Enter' || k === ' ') { e.preventDefault(); t.click(); }
    else if (t.getAttribute('role') === 'tab' && (k === 'ArrowRight' || k === 'ArrowLeft')) {
      var l = tabs(t.closest('[data-pbe]')), i = l.indexOf(t) + (k === 'ArrowRight' ? 1 : -1);
      e.preventDefault(); t = l[(i + l.length) % l.length]; t.click(); t.focus();
    }
  }
  document.addEventListener('click', click); document.addEventListener('keydown', key);
  // warunki sprawdzane po każdej zmianie pola (hak formuł)
  pbVis.cond = function (L, val) {
    if (live && !live()) return; var list = all('[data-pbif]'), F = {}, ch = true; if (!list.length) return; scan();
    all('[data-pbid]').forEach(function (n) { F[n.getAttribute('data-pbid')] = n.closest('[data-pbe]'); });
    var was = list.map(function (n) { return n.hasAttribute('data-pbn'); }), from = list.map(function (n) {
      var c = [], on = true; try { c = JSON.parse(g(n, 'if')); on = pbCond(L, c, val, L.txt); } catch (e) { }
      if (on) n.removeAttribute('data-pbn'); else n.setAttribute('data-pbn', ''); return F[c[0]];
    });
    while (ch) { ch = false; list.forEach(function (n, i) { if (!n.hasAttribute('data-pbn') && from[i] && own(from[i], 'data-pbn', 0)) { n.setAttribute('data-pbn', ''); ch = true; } }); }   // pole schowane warunkiem chowa też to, co od niego zależy
    if (list.some(function (n, i) { return was[i] !== n.hasAttribute('data-pbn'); })) sync();
  };
  // dla wysyłki formularza: 'cond' = niespełniony warunek, 'own' = pole ukryte przyciskiem, 'tab' = w innej zakładce, '' = widoczne
  pbVis.state = function (n) { scan(); return !n || !off(n, 0) ? '' : own(n, 'data-pbn', 0) ? 'cond' : own(n, 'data-pbh', 0) ? 'own' : 'tab'; };
  pbVis.open = function (n) { scan(); open(n, 0); };
  if (!live) sync();
}
pbVis(() => ui.live);
const visInner = (cond = condNeeded()) => `${pbVis}\npbVis();${cond ? `\n${pbCond}\nPBFX.hooks.push(pbVis.cond);\nPBFX.run();` : ''}`;

/* ---------- pola w prawym panelu ---------- */
// napis elementu albo przetłumaczona nazwa typu (w opcji listy stoi obok ID, więc słownik sam by jej nie rozpoznał)
const visName = (e, n = 28) => { const s = layerName(e); return (s === TYPES[e.type].name && PB.i18n.t ? PB.i18n.t(s) : s).replace(/\s+/g, ' ').slice(0, n); };
const visTabOpts = self => elements.filter(e => e.type === 'tabs' && !self.includes(e)).flatMap(e => tabNames(e).map((n, i) => [e.id + ':' + (i + 1), `${e.aiId} › ${n}`]));
function visGroups() {
  const m = new Map(); elements.forEach(e => { if (e.groupId) m.set(e.groupId, [...(m.get(e.groupId) || []), e]); });
  return [...m].map(([id, l]) => ['g:' + id, `Grupa: ${l.map(e => visName(e)).join(', ').slice(0, 44)}`]);
}
// pola celu przycisku (js/widgets/basic.js)
function visBtnFields(e, F) {
  if (!visAct(e)) return '';
  const tab = e.action === 'tab', opts = tab ? visTabOpts([]) : [...visGroups(), ...[...elements].reverse().filter(x => x !== e).map(x => [x.id, `${visName(x)} (${x.aiId})`])];
  if (!opts.length) return `<p class="text-[10px] leading-snug text-ink-500">${tab ? 'Najpierw dodaj element „Zakładki”.' : 'Najpierw dodaj element, który przycisk ma pokazywać lub ukrywać.'}</p>`;
  const L = tab ? [] : visIds(e.actTo).map(byId), off = L.length && L.every(x => x.startOff);
  return F.select(tab ? 'Która zakładka' : 'Element lub grupa', 'actTo', opts.some(o => o[0] === e.actTo) ? e.actTo : '', [['', '— wybierz —'], ...opts]) +
    (L.length ? `<button type="button" class="btn w-full justify-center" data-act="visoff" aria-pressed="${!!off}" title="Element ukryty na starcie pojawia się dopiero po kliknięciu przycisku">${ic(off ? 'eyeoff' : 'eye')} ${off ? 'Na starcie ukryty' : 'Na starcie widoczny'}</button>` : '') +
    `<p class="text-[10px] leading-snug text-ink-500">${tab ? 'Przycisk otwiera wybraną zakładkę.' : 'Razem z oknem lub kontenerem pokazuje się wszystko, co na nim leży.'} Działa w Podglądzie i w wyeksportowanym HTML.</p>`;
}
// zakładka „Treść”: widoczność na stronie (także dla wielu elementów naraz)
function visFields(els, F) {
  const e = els[0], tabs = visTabOpts(els);
  return '<div class="group-title">Widoczność na stronie</div>' + F.check('Ukryty na starcie (pokaże go przycisk)', 'startOff', els.every(x => x.startOff)) +
    (tabs.length ? F.select('Widoczny w zakładce', 'tabOf', tabRef(e.tabOf) ? tabRef(e.tabOf).T.id + ':' + tabRef(e.tabOf).n : '', [['', 'Zawsze'], ...tabs]) : '') + condFields(e, els, F);
}
function condFields(e, els, F) {
  const list = elements.filter(x => COND_OPS[x.type] && x.aiId && !els.includes(x)), f = list.find(x => x.id === e.ifId), fx = e.ifId === 'fx';
  let h = F.select('Widoczny pod warunkiem', 'ifId', f ? f.id : fx ? 'fx' : '', [['', 'Bez warunku'], ...list.map(x => [x.id, `${visName(x)} (${x.aiId})`]), ['fx', 'Własna formuła…']]);
  if (fx) h += F.area('Formuła warunku', 'ifVal', e.ifVal || '', { ph:'and({ilosc} > 10; {rabat} = 1)' }) + fxChips(e, 'ifVal') + '<p class="text-[10px] leading-snug text-ink-500">Element jest widoczny, gdy wynik jest prawdziwy (różny od zera).</p>';
  if (f) {
    const op = condOp(e, f), L = condOpts(f);
    h += F.select('Pokaż, gdy to pole', 'ifOp', op, COND_OPS[f.type]);
    if (!condNoVal(op)) h += L ? F.select('Która opcja', 'ifVal', L.includes(e.ifVal) ? e.ifVal : '', [['', '— wybierz —'], ...L.map(o => [o, o])]) : F.text('Wartość warunku', 'ifVal', e.ifVal || '', { ph:'np. 10' });
  }
  return h + (f || fx ? '<p class="text-[10px] leading-snug text-ink-500">Sprawdzane na bieżąco w Podglądzie i w wyeksportowanym HTML. Pole ukryte warunkiem nie jest wysyłane z formularzem.</p>' : '');
}
// kopie wskazują na skopiowane elementy; odnośnik do elementu spoza kopii zostaje, jeśli taki jest w tym panelu
function visRemap(c, ids, groups, names, foreign) {
  const here = id => !foreign && !!byId(id);
  if (c.ifId === 'fx') c.ifVal = String(c.ifVal || '').replace(/\{([^\s{}$]+)(\$?)\}/g, (m, id, t) => names[id] ? `{${names[id]}${t}}` : m);
  else if (c.ifId) { if (ids[c.ifId]) c.ifId = ids[c.ifId]; else if (!here(c.ifId)) ['ifId', 'ifOp', 'ifVal'].forEach(k => delete c[k]); }
  const el = v => { const [id, n] = v.split(':'), to = ids[id] || (here(id) ? id : ''); return to && to + (n ? ':' + n : ''); };
  if (c.tabOf) { c.tabOf = el(c.tabOf); if (!c.tabOf) delete c.tabOf; }
  if (c.actTo) { const m = /^g:(.*)/.exec(c.actTo); c.actTo = m ? (groups[m[1]] ? 'g:' + groups[m[1]] : !foreign && elements.some(e => e.groupId === m[1]) ? c.actTo : '') : el(c.actTo); if (!c.actTo) delete c.actTo; }
}
