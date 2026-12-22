'use strict';
/* =====================================================================
   DZIAŁANIA NA STRONIE: pokazywanie i ukrywanie elementów przyciskiem, zakładki z treścią, okna otwierane i zamykane
   Dane elementu (wszystkie opcjonalne):
     startOff – ukryty, dopóki nie pokaże go przycisk
     tabOf    – 'idZakładek:numer': widoczny tylko w tej zakładce
     action   – 'toggle' | 'show' | 'hide' | 'tab' (przycisk), actTo – 'idElementu', 'g:idGrupy' albo 'idZakładek:numer'
   pbVis trafia też do wyeksportowanego HTML (toString) – musi zostać samodzielną funkcją globalną.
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

/* ---------- kto co ukrywa ---------- */
const visAct = e => e.type === 'button' && VIS_ACTS.includes(e.action);
const visIds = to => /^g:/.test(to || '') ? elements.filter(e => e.groupId === to.slice(2)).map(e => e.id) : byId(to) ? [to] : [];
const visTarget = e => !!e.startOff || elements.some(b => visAct(b) && b.action !== 'tab' && visIds(b.actTo).includes(e.id));
const visNeeded = () => elements.some(e => !isOut(e) && inPanel(e) && (e.startOff || tabRef(e.tabOf) || (visAct(e) && (e.action === 'tab' ? tabRef(e.actTo) : visIds(e.actTo).length))));

/* Okno i kontener zabierają ze sobą to, co na nich leży – bez grupowania. Element należy do najwyższego takiego podłoża pod swoim środkiem;
   okno lub kontener w oknie musi być od niego wyraźnie mniejszy, inaczej dwa okna ustawione w tym samym miejscu otwierałyby się razem. */
function visMap(list) {
  const own = new Map(), bases = list.filter(e => ['window', 'box'].includes(e.type) && visTarget(e)), pos = new Map(list.map((e, i) => [e, i]));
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
  const hid = (e, d = 0) => d < 20 && (off(e) || tabHid(e) || (!!T(e) && hid(T(e).T, d + 1)) || (own.has(e) && hid(own.get(e), d + 1)));
  return { hid, attr: e => ` data-pbe="${esc(e.id)}"${own.has(e) ? ` data-pbp="${esc(own.get(e).id)}"` : ''}${T(e) && list.includes(T(e).T) ? ` data-pbtab="${esc(T(e).T.id)}:${T(e).n}"` : ''}${off(e) ? ' data-pbh' : ''}${hid(e) ? ' data-pbo' : ''}` };
}
// stan początkowy strony – taki widać w obrazach, SVG i PDF
function startVisible(list) { if (!list.some(e => e.startOff || e.tabOf)) return list; const V = visMap(list); return list.filter(e => !V.hid(e)); }

/* ---------- działanie na stronie i w Podglądzie ---------- */
function pbVis(live) {
  var M = {}, back = {};
  function all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function g(n, k) { return n.getAttribute('data-pb' + k) || ''; }
  function tabs(n) { return all('[role="tab"]', n); }
  function cur(n) { var t = tabs(n), i; for (i = 0; i < t.length; i++) if (t[i].getAttribute('aria-selected') === 'true') return i + 1; return 1; }
  function scan() { M = {}; all('[data-pbe]').forEach(function (n) { M[g(n, 'e')] = n; }); }
  function own(n, d) { var t; return !!n && d < 20 && (n.hasAttribute('data-pbh') || (!!(t = g(n, 'tab').split(':'))[1] && own(M[t[0]], d + 1)) || own(M[g(n, 'p')], d + 1)); }
  function off(n, d) {
    if (!n || d > 20) return false; if (n.hasAttribute('data-pbh')) return true;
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
      scan(); var w = all('[data-pbclose]').map(function (x) { return x.closest('[data-pbe]'); }).filter(function (n) { return n && !off(n, 0); }).pop();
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
  // dla wysyłki formularza: 'own' = pole ukryte przyciskiem, 'tab' = w innej zakładce, '' = widoczne
  pbVis.state = function (n) { scan(); return !n || !off(n, 0) ? '' : own(n, 0) ? 'own' : 'tab'; };
  pbVis.open = function (n) { scan(); open(n, 0); };
  if (!live) sync();
}
pbVis(() => ui.live);
const visInner = () => `${pbVis}\npbVis();`;

/* ---------- pola w prawym panelu ---------- */
const visTabOpts = self => elements.filter(e => e.type === 'tabs' && !self.includes(e)).flatMap(e => tabNames(e).map((n, i) => [e.id + ':' + (i + 1), `${e.aiId} › ${n}`]));
function visGroups() {
  const m = new Map(); elements.forEach(e => { if (e.groupId) m.set(e.groupId, [...(m.get(e.groupId) || []), e]); });
  return [...m].map(([id, l]) => ['g:' + id, `Grupa: ${l.map(layerName).join(', ').slice(0, 44)}`]);
}
// pola celu przycisku (js/widgets/basic.js)
function visBtnFields(e, F) {
  if (!visAct(e)) return '';
  const tab = e.action === 'tab', opts = tab ? visTabOpts([]) : [...visGroups(), ...[...elements].reverse().filter(x => x !== e).map(x => [x.id, `${layerName(x).slice(0, 30)} (${x.aiId})`])];
  if (!opts.length) return `<p class="text-[10px] leading-snug text-ink-500">${tab ? 'Najpierw dodaj element „Zakładki”.' : 'Najpierw dodaj element, który przycisk ma pokazywać lub ukrywać.'}</p>`;
  const L = tab ? [] : visIds(e.actTo).map(byId), off = L.length && L.every(x => x.startOff);
  return F.select(tab ? 'Która zakładka' : 'Element lub grupa', 'actTo', opts.some(o => o[0] === e.actTo) ? e.actTo : '', [['', '— wybierz —'], ...opts]) +
    (L.length ? `<button type="button" class="btn w-full justify-center" data-act="visoff" aria-pressed="${!!off}" title="Element ukryty na starcie pojawia się dopiero po kliknięciu przycisku">${ic(off ? 'eyeoff' : 'eye')} ${off ? 'Na starcie ukryty' : 'Na starcie widoczny'}</button>` : '') +
    `<p class="text-[10px] leading-snug text-ink-500">${tab ? 'Przycisk otwiera wybraną zakładkę.' : 'Razem z oknem lub kontenerem pokazuje się wszystko, co na nim leży.'} Działa w Podglądzie i w wyeksportowanym HTML.</p>`;
}
// zakładka „Akcje”: widoczność na stronie (także dla wielu elementów naraz)
function visFields(els, F) {
  const e = els[0], tabs = visTabOpts(els);
  return '<div class="group-title">Widoczność na stronie</div>' + F.check('Ukryty na starcie (pokaże go przycisk)', 'startOff', els.every(x => x.startOff)) +
    (tabs.length ? F.select('Widoczny w zakładce', 'tabOf', tabRef(e.tabOf) ? tabRef(e.tabOf).T.id + ':' + tabRef(e.tabOf).n : '', [['', 'Zawsze'], ...tabs]) : '');
}
// kopie wskazują na skopiowane elementy; odnośnik do elementu spoza kopii zostaje, jeśli taki jest w tym panelu
function visRemap(c, ids, groups) {
  const el = v => { const [id, n] = v.split(':'), to = ids[id] || (byId(id) ? id : ''); return to && to + (n ? ':' + n : ''); };
  if (c.tabOf) { c.tabOf = el(c.tabOf); if (!c.tabOf) delete c.tabOf; }
  if (c.actTo) { const m = /^g:(.*)/.exec(c.actTo); c.actTo = m ? (groups[m[1]] ? 'g:' + groups[m[1]] : elements.some(e => e.groupId === m[1]) ? c.actTo : '') : el(c.actTo); if (!c.actTo) delete c.actTo; }
}
