'use strict';
/* =====================================================================
   QUIZ
   Pytania są zwykłym tekstem w `label`, dlatego działa na nich „Znajdź i zamień”, pola {Kolumna} i wklejanie gotowej listy:
     Pytanie (pierwszy wiersz, może mieć następne)
     * odpowiedź poprawna      - odpowiedź błędna      = odpowiedź wpisywana | inny zapis      > wyjaśnienie
     ! pbimg:klucz 800x600 | opis zdjęcia   (albo adres https://… zdjęcia w internecie)
     # 3  = liczba punktów (bez tego wiersza pytanie jest za 1 punkt)
   Pusty wiersz zaczyna następne pytanie. Ukośnik „\” na początku wiersza chroni znak, który jest częścią treści, a sam „\” to pusty tekst.
   Na stronie i w Podglądzie quiz działa. W edytorze, PDF, SVG i na obrazach widać jego pierwszy ekran.
   ===================================================================== */
const QUIZ_PIC = /^\s*!\s*(pbimg:[\w-]+|https?:\/\/[^\s|]+)(?:\s+(\d+)x(\d+))?\s*(?:\|\s*(.*))?$/, QUIZ_PTS = 100;
const quizItems = s => String(s || '').replace(/\r\n?/g, '\n').split(/\n[ \t]*(?:\n[ \t]*)+/).map(b => b.replace(/^\n+|\s+$/g, '')).filter(b => b.trim()).map(b => {
  const it = { q:'', a:[], v:[], ex:'' }, un = x => x.trim() === '\\' ? '' : x.replace(/^\\(?=[*=>!#\\-])/, '');
  b.split('\n').forEach((l, i) => {
    const p = i ? QUIZ_PIC.exec(l) : null; if (p) { it.img = { src:p[1], nw:+p[2] || 0, nh:+p[3] || 0, alt:(p[4] || '').trim() }; return; }
    const c = i ? /^\s*#\s*(\d{1,3})\s*$/.exec(l) : null; if (c) { if (+c[1] > 1) it.pts = Math.min(+c[1], QUIZ_PTS); else delete it.pts; return; }
    const m = i ? /^\s*([*=>-])\s*(.*)$/.exec(l) : null, t = m ? un(m[2]) : un(l.trim());
    if (!m) it.q += (i ? '\n' : '') + t; else if (m[1] === '>') it.ex += (it.ex ? '\n' : '') + t; else if (m[1] === '=') it.v.push(t); else it.a.push({ t, ok:m[1] === '*' });
  });
  return it;
});
const quizText = L => L.map(it => {
  const line = (x, one) => { const s = String(x).replace(/\r/g, '').split('\n').filter(r => r.trim()).map(r => /^\s*[*=>!#\\-]/.test(r) ? '\\' + r.trimStart() : r).join(one ? ' ' : '\n'); return s || '\\'; };
  return [line(it.q), ...(it.pts > 1 ? ['# ' + it.pts] : []), ...(it.img ? [`! ${it.img.src}${it.img.nw && it.img.nh ? ` ${it.img.nw}x${it.img.nh}` : ''}${it.img.alt.trim() ? ' | ' + it.img.alt.replace(/\s+/g, ' ').trim() : ''}`] : []), ...it.a.map(a => (a.ok ? '* ' : '- ') + line(a.t, true)), ...it.v.map(v => '= ' + line(v, true)), ...(it.ex ? it.ex.split('\n').map(x => '> ' + line(x, true)) : [])].join('\n');
}).join('\n\n');
/* dlaczego pytania nie da się zadać; '' = jest gotowe */
const quizBadWhy = it => !it.q.trim() ? 'Wpisz treść pytania' : it.v.length ? (it.v.some(v => v.replace(/\|/g, '').trim()) ? '' : 'Wpisz poprawną odpowiedź') : it.a.filter(a => a.t.trim()).length < 2 ? 'Dodaj co najmniej dwie odpowiedzi' : it.a.some(a => a.ok && a.t.trim()) ? '' : 'Zaznacz poprawną odpowiedź';
const quizPics = e => quizItems(e.label).filter(it => it.img).map(it => it.img.src);
const quizNeeded = () => elements.some(e => e.type === 'quiz' && !isOut(e) && inPanel(e));

/* Ekran quizu jako HTML: ten sam kod rysuje go w edytorze (on = false) i na stronie (toString – bez odwołań do edytora).
   d = dane quizu, s = stan: { scr, i, order:[{ k, a }], ans, ok, got (część punktów 0–1), gp (punkty jako napis), seen, warn, name } */
function pbQuizHtml(d, s, on) {
  var W = d.w, n = s.order.length, off = on ? '' : ' tabindex="-1"', small = 'font-size:.86em;', mute = small + 'opacity:.72;', h = '';
  function e(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function btn(k, t, main) { return '<button type="button" data-qz="' + k + '"' + off + ' style="margin:0;padding:.6em 1.2em;border-radius:8px;border:1px solid ' + d.ac + ';background:' + (main ? d.ac : 'transparent') + ';color:' + (main ? '#ffffff' : 'inherit') + ';font:inherit;font-weight:600;cursor:pointer;">' + e(t) + '</button>'; }
  function row(x) { return '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;">' + x + '</div>'; }
  function note(good, x) { return '<div role="status" style="margin-top:10px;padding:8px 12px;border-radius:8px;border:1px solid ' + (good === 2 ? '#d97706' : good ? '#16a34a' : '#dc2626') + ';background:' + (good === 2 ? 'rgba(217,119,6,.12)' : good ? 'rgba(22,163,74,.12)' : 'rgba(220,38,38,.1)') + ';overflow-wrap:break-word;white-space:pre-wrap;">' + x + '</div>'; }
  function pt(k) { return k + ' ' + (k === 1 ? W.pt1 : W.pt); }
  function right(q) { return q.v ? q.v[0] : q.a.filter(function (a, i) { return q.ok.indexOf(i) >= 0; }).join(', '); }
  function given(q, a) { return q.v ? String(a || '') : (a || []).map(function (i) { return q.a[i]; }).join(', '); }
  // rozmiar liczony z wymiarów zdjęcia, żeby układ nie skakał przed jego wczytaniem
  function pic(q, top) {
    var g = q.img; if (!g || !g.s) return '';
    return '<img src="' + e(g.s) + '" alt="' + e(g.alt || W.pic) + '" style="display:block;margin:0 0 12px;border-radius:8px;' + (g.w && g.h ? 'width:' + Math.min(g.w, Math.round(top * g.w / g.h)) + 'px;max-width:100%;height:auto;aspect-ratio:' + g.w + '/' + g.h + ';' : 'max-width:100%;max-height:' + top + 'px;') + '">';
  }
  // kto widzi wynik: „✓ Dobrze” i kolor, bo sam kolor nie wystarczy osobom, które go nie rozróżniają
  function half(j) { return !s.ok[j] && s.got[j] > 0; }
  function verdict(j, q) { return note(half(j) ? 2 : s.ok[j], '<b>' + (s.ok[j] ? '✓ ' + e(W.good) : half(j) ? '◐ ' + e(W.half) + ' (' + s.gp[j] + ' / ' + pt(q.p || 1) + ')' : '✗ ' + e(W.bad)) + '</b>' + (s.ok[j] ? '' : '\n' + e(W.right) + ' ' + e(right(q))) + (q.ex ? '\n' + e(q.ex) : '')); }
  function ask(j) {
    var o = s.order[j], q = d.q[o.k], a = s.ans[j], seen = s.seen[j], r = '';
    if (q.v) r = '<input type="text" data-qa="' + j + '" value="' + e(a || '') + '" aria-label="' + e(W.type) + '" placeholder="' + e(W.type) + '" autocomplete="off"' + (seen ? ' readonly' : '') + off + ' style="display:block;width:100%;box-sizing:border-box;margin:0;padding:.6em .8em;border:1px solid ' + d.bc + ';border-radius:8px;background:transparent;color:inherit;font:inherit;">';
    else o.a.forEach(function (x) {
      var sel = !!a && a.indexOf(x) >= 0, good = seen && q.ok.indexOf(x) >= 0, bad = seen && sel && !good;
      r += '<label style="display:flex;align-items:flex-start;gap:.7em;margin:0 0 8px;padding:.6em .8em;border:1px solid ' + (good ? '#16a34a' : bad ? '#dc2626' : sel ? d.ac : d.bc) + ';border-radius:8px;' + (good ? 'background:rgba(22,163,74,.12);' : bad ? 'background:rgba(220,38,38,.1);' : '') + (seen ? '' : 'cursor:pointer;') + '"><input type="' + (q.m ? 'checkbox' : 'radio') + '" name="' + e(d.id) + '_' + j + '" data-qa="' + j + '" value="' + x + '"' + (sel ? ' checked' : '') + (seen ? ' disabled' : '') + off + ' style="flex:none;width:1.15em;height:1.15em;margin:.15em 0 0;accent-color:' + d.ac + ';"><span style="flex:1;min-width:0;overflow-wrap:break-word;">' + e(q.a[x]) + '</span></label>';
    });
    return '<div role="group" aria-labelledby="' + e(d.id) + '_q' + j + '"' + (d.all && j ? ' style="margin-top:22px;"' : '') + '><div id="' + e(d.id) + '_q' + j + '" tabindex="-1" data-qh style="outline:none;margin-bottom:12px;font-size:1.15em;font-weight:700;line-height:1.35;overflow-wrap:break-word;white-space:pre-wrap;">' + (d.all ? (j + 1) + '. ' : '') + e(q.q) + '</div>' + (d.all && d.pts ? '<div style="margin:-6px 0 10px;' + mute + '">' + pt(q.p || 1) + '</div>' : '') + pic(q, d.picH) + (q.m ? '<div style="margin:-6px 0 10px;' + mute + '">' + e(W.many + (d.part ? W.minus : '')) + '</div>' : '') + r + '</div>' + (seen ? verdict(j, q) : '');
  }
  var head = d.title ? '<div style="font-size:1.3em;font-weight:700;line-height:1.3;margin-bottom:8px;overflow-wrap:break-word;">' + e(d.title) + '</div>' : '';
  if (s.scr === 'start') {
    h = head + (d.intro ? '<div style="white-space:pre-wrap;overflow-wrap:break-word;">' + e(d.intro) + '</div>' : '') + '<div style="margin-top:10px;' + mute + '">' + e(W.count) + ' ' + d.take + (d.time ? ' · ' + e(W.time) + ' ' + d.time + ' min' : '') + (d.pass ? ' · ' + e(W.need) + ' ' + d.pass + '%' : '') + '</div>';
    if (d.name) h += '<label style="display:block;margin-top:14px;"><span style="display:block;margin-bottom:4px;' + small + '">' + e(W.name) + '</span><input type="text" data-qn value="' + e(s.name) + '" autocomplete="name"' + off + ' style="display:block;width:100%;max-width:320px;box-sizing:border-box;margin:0;padding:.6em .8em;border:1px solid ' + d.bc + ';border-radius:8px;background:transparent;color:inherit;font:inherit;"></label>' + (s.warn ? note(false, e(s.warn)) : '');
    return h + row(btn('start', W.start, true));
  }
  var clock = d.time ? '<span data-qt style="font-variant-numeric:tabular-nums;font-weight:600;">' + (d.time < 10 ? '0' : '') + d.time + ':00</span>' : '';
  if (s.scr === 'end') {
    var p = s.pct, yes = !d.pass || s.pass, msg = d.pass ? (yes ? d.good || W.passed : d.poor || W.failed) : d.good;
    h = head + '<div data-qh tabindex="-1" style="outline:none;font-size:1.15em;font-weight:700;">' + e(W.result) + ' ' + s.pts + ' / ' + s.max + (d.pts ? ' ' + e(W.pt) : '') + ' (' + p + '%)</div>' +
      '<div style="height:8px;margin:10px 0;border-radius:4px;background:rgba(128,128,128,.3);overflow:hidden;"><div style="height:8px;width:' + p + '%;border-radius:4px;background:' + (d.pass ? yes ? '#16a34a' : '#dc2626' : d.ac) + ';"></div></div>' + (s.late ? '<div style="' + mute + '">' + e(W.late) + '</div>' : '') + (msg ? '<div style="font-weight:600;white-space:pre-wrap;overflow-wrap:break-word;">' + e(msg) + '</div>' : '') +
      row((d.save ? btn('save', W.save, true) : '') + (d.retry ? btn('again', W.again, !d.save) : ''));
    if (d.fb !== 'none') s.order.forEach(function (o, j) {
      var q = d.q[o.k], g = given(q, s.ans[j]);
      h += '<div style="margin-top:14px;padding-top:12px;border-top:1px solid ' + d.bc + ';overflow-wrap:break-word;"><div style="font-weight:600;white-space:pre-wrap;">' + (j + 1) + '. ' + e(q.q) + '</div>' + (q.img ? '<div style="margin-top:6px;">' + pic(q, Math.min(110, d.picH)) + '</div>' : '') + '<div style="margin-top:4px;"><b style="color:' + (s.ok[j] ? '#16a34a' : half(j) ? '#d97706' : '#dc2626') + ';">' + (s.ok[j] ? '✓' : half(j) ? '◐' : '✗') + '</b> ' + e(W.yours) + ' ' + (g ? e(g) : '—') + (d.pts ? ' <span style="' + mute + 'white-space:nowrap;">(' + s.gp[j] + ' / ' + pt(q.p || 1) + ')</span>' : '') + '</div>' + (s.ok[j] ? '' : '<div>' + e(W.right) + ' ' + e(right(q)) + '</div>') + (q.ex ? '<div style="margin-top:4px;white-space:pre-wrap;' + mute + '">' + e(q.ex) + '</div>' : '') + '</div>';
    });
    return h;
  }
  var warn = s.warn ? note(false, e(s.warn)) : '';
  if (d.all) { h = head + (clock ? '<div style="margin-bottom:10px;">' + clock + '</div>' : ''); s.order.forEach(function (o, j) { h += ask(j); }); return h + warn + row(btn('end', W.end, true)); }
  var i = s.i, last = i === n - 1, now = d.fb === 'now', fin = now && !s.seen[i];
  return '<div style="display:flex;justify-content:space-between;gap:10px;' + mute + '"><span>' + e(W.q) + ' ' + (i + 1) + ' / ' + n + (d.pts ? ' · ' + pt(d.q[s.order[i].k].p || 1) : '') + '</span>' + clock + '</div><div style="height:4px;margin:6px 0 14px;border-radius:2px;background:rgba(128,128,128,.3);overflow:hidden;"><div style="height:4px;width:' + 100 * (i + 1) / n + '%;border-radius:2px;background:' + d.ac + ';"></div></div>' + ask(i) + warn +
    row((i && !now ? btn('back', W.back) : '') + (fin ? btn('check', W.check, true) : last ? btn('end', W.end, true) : btn('next', W.next, true)));
}

/* Działanie na stronie i w Podglądzie (toString). live = funkcja: czy Podgląd jest włączony. */
function pbQuiz(live) {
  function norm(x) { return String(x).toLowerCase().replace(/[\s\u00a0]+/g, ' ').replace(/^ | ?[.!]? ?$/g, ''); }
  function same(a, b) { a = norm(a); b = norm(b); if (a === b) return true; var r = /^[-+]?\d+([.,]\d+)?$/; a = a.replace(/ /g, ''); b = b.replace(/ /g, ''); return r.test(a) && r.test(b) && +a.replace(',', '.') === +b.replace(',', '.'); }   // „2,50” i „2.5” to ta sama liczba
  function mix(L) { for (var i = L.length - 1, j, t; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = L[i]; L[i] = L[j]; L[j] = t; } return L; }
  function init(n) {
    var d = JSON.parse(n.getAttribute('data-pbquiz')), W = d.w, body = n.querySelector('[data-qb]'), s, name = '', timer = 0, t0 = 0, endAt = 0;
    function range(k) { for (var a = [], i = 0; i < k; i++) a.push(i); return a; }
    function fresh() {
      var L = range(d.q.length); clearInterval(timer); if (d.mix || d.take < L.length) mix(L); L = L.slice(0, d.take); if (!d.mix) L.sort(function (a, b) { return a - b; });
      s = { scr: d.first ? 'start' : 'q', i: 0, ans: [], ok: [], got: [], gp: [], seen: [], warn: '', name: name, order: L.map(function (k) { var a = range(d.q[k].a.length); return { k: k, a: d.mixa ? mix(a) : a }; }) };
      n.removeAttribute('data-done'); n.setAttribute('data-value', '0'); ['pts', 'max', 'ans'].forEach(function (k) { n.removeAttribute('data-q' + k); });
      if (s.scr === 'q') go();
    }
    function go() { s.scr = 'q'; t0 = Date.now(); if (d.time) { endAt = t0 + d.time * 60000; timer = setInterval(tick, 500); } }
    function tick() { if (n.pbQuiz !== d || !n.isConnected) { clearInterval(timer); return; } var left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000)), c = n.querySelector('[data-qt]'); if (c) { c.textContent = ('0' + Math.floor(left / 60)).slice(-2) + ':' + ('0' + left % 60).slice(-2); if (left <= 30) c.style.color = '#dc2626'; } if (!left && s.scr === 'q') { s.late = true; finish(); draw(true); } }
    function empty(j) { var a = s.ans[j]; return !a || !(typeof a === 'string' ? a.replace(/\s/g, '') : a.length); }
    function mark(j) {
      var q = d.q[s.order[j].k], a = s.ans[j];
      s.ok[j] = !empty(j) && (q.v ? q.v.some(function (v) { return same(v, a); }) : a.length === q.ok.length && a.every(function (x) { return q.ok.indexOf(x) >= 0; }));
      // błędna odpowiedź odejmuje tyle, ile dodaje poprawna: inaczej opłacałoby się zaznaczyć wszystko
      s.got[j] = s.ok[j] ? 1 : d.part && q.m && !empty(j) ? Math.max(0, a.reduce(function (z, x) { return z + (q.ok.indexOf(x) >= 0 ? 1 : -1); }, 0) / q.ok.length) : 0; s.gp[j] = fmt((q.p || 1) * s.got[j]);
    }
    function fmt(x) { x = String(Math.round(x * 100) / 100); return d.sep === ';' ? x.replace('.', ',') : x; }   // „1.5” polski arkusz zamieniłby na datę
    function text(j) { var q = d.q[s.order[j].k], a = s.ans[j]; return empty(j) ? '—' : (q.v ? a.replace(/^\s+|\s+$/g, '') : a.map(function (x) { return q.a[x]; }).join(', ')) + (s.ok[j] ? ' ✓' : s.got[j] ? ' ◐' : ' ✗'); }
    function finish() {
      clearInterval(timer); s.order.forEach(function (o, j) { mark(j); }); s.scr = 'end'; s.pts = s.max = 0; s.order.forEach(function (o, j) { var p = d.q[o.k].p || 1; s.max += p; s.pts += p * s.got[j]; }); s.pass = 100 * s.pts / s.max + 1e-9 >= d.pass; s.pct = Math.floor(100 * s.pts / s.max + 1e-9); s.pts = fmt(s.pts); s.sec = Math.round((Date.now() - t0) / 1000);   // w dół: 79,6% nie może wyglądać jak zdane 80%
      n.setAttribute('data-value', s.pct); n.setAttribute('data-done', ''); n.setAttribute('data-qpts', s.pts); n.setAttribute('data-qmax', s.max); n.setAttribute('data-qans', (s.name ? s.name + '\n' : '') + s.order.map(function (o, j) { return (j + 1) + '. ' + d.q[o.k].q.replace(/\s+/g, ' ') + ' ' + text(j); }).join('\n'));
      n.dispatchEvent(new Event('change', { bubbles: true }));   // formuły i warunki widoczności
    }
    function draw(move) {
      body.innerHTML = pbQuizHtml(d, s, true); if (d.time && s.scr === 'q') tick(); if (!move) return;
      var h = n.querySelector('[data-qh]'); n.scrollTop = 0; if (h && h.focus) h.focus({ preventScroll: true }); if (n.getBoundingClientRect().top < 0) n.scrollIntoView();
    }
    // jeden wiersz z nagłówkiem: pliki wielu osób da się skleić w jedną tabelę, dlatego pytania stoją zawsze w tej samej kolejności
    function save() {
      var z = new Date(), p2 = function (x) { return (x < 10 ? '0' : '') + x; }, day = z.getFullYear() + '-' + p2(z.getMonth() + 1) + '-' + p2(z.getDate()), at = p2(z.getHours()) + ':' + p2(z.getMinutes()), R = [], a;
      if (d.name) R.push([W.name, s.name]); R.push([W.date, day + ' ' + at], [W.pts, s.pts], [W.max, s.max], [W.pct, s.pct]); if (d.pass) R.push([W.okq, s.pass ? W.yes : W.no]); R.push([W.dur, Math.floor(s.sec / 60) + ':' + p2(s.sec % 60)]);
      d.q.forEach(function (q, k) { var j = -1; s.order.forEach(function (o, x) { if (o.k === k) j = x; }); R.push([(k + 1) + '. ' + q.q.replace(/\s+/g, ' '), j < 0 ? '' : text(j)]); });
      var cell = function (v) { v = String(v); if (/^[=@\t\r]/.test(v) || (/^[+\-]/.test(v) && !/^[+\-][\d\s.,()\-]+[✓✗◐]?$/.test(v))) v = "'" + v; return v.indexOf(d.sep) >= 0 || /["\r\n]|^\s|\s$/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };   // arkusz nie może uruchomić wpisanego tekstu jako formuły
      a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [0, 1].map(function (i) { return R.map(function (r) { return cell(r[i]); }).join(d.sep); }).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
      a.download = ((d.title || 'quiz') + (s.name ? ' - ' + s.name : '')).replace(/[\\/:*?"<>|\s\x00-\x1f]+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '').slice(0, 80) + '_' + day + '_' + at.replace(':', '-') + '.csv';
      a.style.display = 'none'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    }
    function act(k) {
      s.warn = '';
      if (k === 'start') { if (d.name && !s.name.replace(/\s/g, '')) { s.warn = W.noname; draw(); n.querySelector('[data-qn]').focus(); return; } go(); }
      else if (k === 'check') { if (empty(s.i)) { s.warn = W.pick; draw(); return; } mark(s.i); s.seen[s.i] = true; draw(); var b = n.querySelector('[data-qz]'); if (b) b.focus(); return; }
      else if (k === 'next') s.i++; else if (k === 'back') s.i--;
      else if (k === 'end') {
        var left = s.order.filter(function (o, j) { return empty(j); }).length; if (left && !s.sure) { s.sure = true; s.warn = W.left + ' ' + left + '. ' + W.sure; draw(); n.querySelector('[data-qz=end]').focus(); return; }
        finish();
      }
      else if (k === 'again') { fresh(); draw(true); n.dispatchEvent(new Event('change', { bubbles: true })); return; }
      else if (k === 'save') { save(); return; }
      draw(true);
    }
    n.addEventListener('click', function (e) { var b = e.target.closest('[data-qz]'); if (b) act(b.getAttribute('data-qz')); });
    n.addEventListener('input', function (e) {
      var t = e.target, j; if (t.hasAttribute('data-qn')) { s.name = name = t.value; return; } if (!t.hasAttribute('data-qa')) return; j = +t.getAttribute('data-qa'); s.sure = false;
      if (t.type === 'text') { s.ans[j] = t.value; return; }
      s.ans[j] = []; Array.prototype.forEach.call(n.querySelectorAll('input[data-qa="' + j + '"]'), function (x) { if (x.checked) s.ans[j].push(+x.value); x.parentNode.style.borderColor = x.checked ? d.ac : d.bc; });
    });
    n.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || e.target.type !== 'text') return; e.preventDefault(); var b = n.querySelector('[data-qz=start],[data-qz=check],[data-qz=next]'); if (b) b.click(); });
    n.pbQuiz = d; fresh(); draw();
  }
  function scan() { if (live && !live()) return; Array.prototype.forEach.call(document.querySelectorAll('[data-pbquiz]'), function (n) { if (!n.pbQuiz) init(n); }); }
  document.addEventListener('pointerdown', scan, true); document.addEventListener('focusin', scan); document.addEventListener('change', scan); scan(); if (live) setInterval(scan, 300);
}
const quizInner = () => `${pbQuizHtml}\n${pbQuiz}\npbQuiz();`;
pbQuiz(() => ui.live);

/* napisy na stronie: w języku panelu, a nie programu */
const quizWords = () => /^pl/i.test(panelLoc()) ? { good:'Dobrze', bad:'Źle', half:'Częściowo dobrze', minus:'. Błędne odejmują punkty.', right:'Poprawna odpowiedź:', yours:'Twoja odpowiedź:', type:'Wpisz odpowiedź', many:'Zaznacz wszystkie poprawne odpowiedzi', count:'Liczba pytań:', time:'Czas:', need:'Próg zaliczenia:', name:'Imię i nazwisko', start:'Rozpocznij', passed:'Gratulacje, quiz zaliczony!', failed:'Tym razem się nie udało.', result:'Wynik:', late:'Czas minął.', save:'Zapisz wynik', again:'Spróbuj ponownie', q:'Pytanie', back:'Wstecz', check:'Sprawdź', next:'Dalej', end:'Zakończ', noname:'Wpisz imię i nazwisko', pick:'Najpierw podaj odpowiedź', left:'Pytania bez odpowiedzi:', sure:'Kliknij „Zakończ” jeszcze raz, aby zakończyć mimo to.', date:'Data', pts:'Punkty', max:'Maksimum', pct:'Procent', okq:'Zaliczone', dur:'Czas', yes:'tak', no:'nie', score:'Wynik', key:'Klucz odpowiedzi', ans:'Odpowiedź', pic:'Zdjęcie do pytania', pt:'pkt', pt1:'pkt' }
  : { good:'Correct', bad:'Incorrect', half:'Partly correct', minus:'. Wrong ones subtract points.', right:'Correct answer:', yours:'Your answer:', type:'Type your answer', many:'Select all correct answers', count:'Questions:', time:'Time:', need:'Pass mark:', name:'Full name', start:'Start', passed:'Congratulations, you passed!', failed:'You did not pass this time.', result:'Result:', late:'Time is up.', save:'Save result', again:'Try again', q:'Question', back:'Back', check:'Check', next:'Next', end:'Finish', noname:'Enter your full name', pick:'Give an answer first', left:'Unanswered questions:', sure:'Click “Finish” again to finish anyway.', date:'Date', pts:'Points', max:'Maximum', pct:'Percent', okq:'Passed', dur:'Time', yes:'yes', no:'no', score:'Score', key:'Answer key', ans:'Answer', pic:'Picture for the question', pt:'pts', pt1:'pt' };
function quizData(e, ac, bc, exp) {
  const pic = it => it.img ? { img:{ s:imgSrc(it.img, exp), w:it.img.nw, h:it.img.nh, alt:it.img.alt, ...(it.img.src.startsWith('pbimg:') ? { k:it.img.src.slice(6) } : {}) } } : {}, all = quizItems(e.label);
  const num = (v, max) => clamp(Math.round(+v || 0), 0, max), q = all.filter(it => !quizBadWhy(it)).map(it => {
    if (it.v.length) return { q:it.q, a:[], v:it.v.flatMap(v => v.split('|')).map(v => v.trim()).filter(Boolean), ex:it.ex, ...(it.pts ? { p:it.pts } : {}), ...pic(it) };
    const a = it.a.filter(x => x.t.trim()), ok = a.map((x, i) => x.ok ? i : -1).filter(i => i >= 0); return { q:it.q, a:a.map(x => x.t), ok, ...(ok.length > 1 ? { m:1 } : {}), ex:it.ex, ...(it.pts ? { p:it.pts } : {}), ...pic(it) };
  });
  const lost = exp ? all.filter(it => it.img && quizBadWhy(it)).map(pic) : [];   // zdjęcia pomijanych pytań: bez nich zniknęłyby po wczytaniu strony do programu
  const part = !!e.quizPart && q.some(x => x.m);   // bez pytań z kilkoma odpowiedziami nie ma czego dzielić
  const d = { id:e.aiId, picH:num(e.quizPicH, 2000) || 200, ...(part || q.some(x => x.p) ? { pts:1 } : {}), ...(part ? { part:1 } : {}), ...(lost.length ? { lost } : {}), title:e.quizTitle || '', intro:e.quizIntro || '', q, take:num(e.quizTake, 9999) ? Math.min(num(e.quizTake, 9999), q.length) : q.length, all:e.quizView === 'all', fb:e.quizFb || 'now', mix:!!e.quizMix, mixa:!!e.quizMixA, pass:num(e.quizPass, 100), time:num(e.quizTime, 600), name:!!e.quizName, retry:e.quizRetry !== false, save:e.quizSave !== false, good:e.quizGood || '', poor:e.quizPoor || '', sep:/^en/i.test(panelLoc()) ? ',' : ';', ac, bc, w:quizWords() };
  d.first = !!(d.intro || d.name || d.time); return d;
}

/* zdjęcia zapisane w pliku strony: [klucz, dane] */
const quizPagePics = n => { try { const d = JSON.parse(n.getAttribute('data-pbquiz')); return [...d.q, ...(d.lost || [])].filter(q => q.img && q.img.k && q.img.s).map(q => [q.img.k, q.img.s]); } catch { return []; } };

const quizUi = { id:'', open:0 };   // które pytanie jest rozwinięte w prawym panelu
PB.register('quiz', {
  name:'Quiz', pl:'Quiz lub test z oceną (pytania, wynik, zapis do pliku)', icon:'quiz', group:'Pola formularza',
  caps:{ text:1, frame:1, accent:1, editable:false },
  defaults: { w:460, h:400, label:'Które miasto jest stolicą Polski?\n- Kraków\n* Warszawa\n- Gdańsk\n> Warszawa jest stolicą od przełomu XVI i XVII wieku.\n\nKtóre z tych liczb są parzyste?\n* 2\n- 7\n* 10\n- 13\n\nIle to jest 6 × 7?\n= 42', quizTitle:'', quizIntro:'', quizView:'one', quizFb:'now', quizTake:0, quizMix:false, quizMixA:false, quizPass:0, quizPart:false, quizTime:0, quizPicH:200, quizName:false, quizRetry:true, quizSave:true, quizGood:'', quizPoor:'', bgColor:'#ffffff', textColor:'#1f2937', fontSize:15, borderWidth:1, borderColor:'#cbd5e1', radius:12, accent:'#2563eb' },
  acts:['quiz'],
  onAction(els, act, p, v) {
    const e = els[0]; if (els.length !== 1) return false;
    if (p === 'print') { quizPrint(e); return false; }
    if (p === 'pic') { quizPicPick(e.id, +v); return false; }
    const L = quizItems(e.label), [i, j] = String(v ?? '').split('.').map(Number), it = L[i];
    if (p === 'open') { quizUi.open = quizUi.open === i ? -1 : i; refresh(); return false; }
    if (p === 'add') { const pl = /^pl/i.test(panelLoc()); L.push(v === 'text' ? { q:'', a:[], v:[''], ex:'' } : { q:'', a:v === 'tf' ? [{ t:pl ? 'Prawda' : 'True', ok:true }, { t:pl ? 'Fałsz' : 'False', ok:false }] : [{ t:'', ok:true }, { t:'', ok:false }, { t:'', ok:false }], v:[], ex:'' }); quizUi.open = L.length - 1; }
    else if (!it) return false;
    else if (p === 'del') { L.splice(i, 1); quizUi.open = -1; }
    else if (p === 'dup') { L.splice(i + 1, 0, JSON.parse(JSON.stringify(it))); quizUi.open = i + 1; }
    else if (p === 'up' || p === 'down') { const k = p === 'up' ? i - 1 : i + 1; if (!L[k]) return false; [L[i], L[k]] = [L[k], L[i]]; quizUi.open = quizUi.open === i ? k : quizUi.open === k ? i : quizUi.open; }
    else if (p === 'picdel') delete it.img;
    else if (p === 'aadd') it.a.push({ t:'', ok:false });
    else if (p === 'adel') it.a.splice(j, 1);
    e.label = quizText(L);
    if (p === 'add' || p === 'aadd') setTimeout(() => { const f = p === 'add' ? $('#inspector [data-quizq]') : [...$$('#inspector [data-quiza]')].pop(); if (f) f.focus(); }, 0);
    return true;
  },
  render(el, c) {
    const { attrs, common, T, frame, bc, ac, o, live, exp } = c, on = (live || exp) && !o.snap && !o.seal, d = quizData(el, ac, bc, exp);
    const s = { scr:d.first ? 'start' : 'q', i:0, ans:[], ok:[], got:[], gp:[], seen:[], warn:'', name:'', order:d.q.slice(0, d.take).map((q, k) => ({ k, a:q.a.map((_, i) => i) })) };
    const first = on && exp ? { ...d, q:d.q.map(({ img, ...q }) => q) } : d;   // skrypt i tak rysuje ekran od nowa, a zdjęcie byłoby w pliku dwa razy
    const box = `${common}${T}${frame}box-sizing:border-box;padding:18px;text-align:left;line-height:1.45;white-space:normal;overflow:${on ? 'auto' : 'hidden'};`;
    if (!d.q.length) return `<div${attrs} style="${box}">${on || o.snap || o.seal ? '' : esc(PB.i18n.t('Dodaj pytania w prawym panelu'))}</div>`;
    return `<div${attrs}${on ? ` data-pbquiz="${esc(JSON.stringify(d))}" data-value="0"` : ''} role="group"${el.ariaLabel && exp ? '' : ` aria-label="${esc(el.ariaLabel || d.title || 'Quiz')}"`} style="${box}"><div data-qb>${pbQuizHtml(first, s, on)}</div></div>`;
  },
  inspector(e, F) {
    if (quizUi.id !== e.id) { quizUi.id = e.id; quizUi.open = 0; }
    const L = quizItems(e.label), tip = s => `<p class="text-[10px] leading-snug text-ink-500">${s}</p>`, bad = L.filter(quizBadWhy).length;
    const b = (act, v, icon, name, off) => `<button class="ib" data-act="quiz:${act}:${v}" title="${name}" aria-label="${name}"${off ? ' disabled' : ''}>${['up', 'down'].includes(icon) ? ic('chevron', 'w-3.5 h-3.5' + (icon === 'up' ? ' rotate-180' : '')) : ic(icon, 'w-3.5 h-3.5')}</button>`;
    const picRow = (it, i) => !it.img ? `<button class="btn btn-sm justify-center" data-act="quiz:pic:${i}" title="Możesz też upuścić plik na zaznaczony quiz">${ic('image')} Dodaj zdjęcie</button>`
      : `<div class="flex items-center gap-1.5"><img src="${esc(imgSrc(it.img))}" alt="" class="h-9 w-9 shrink-0 rounded object-cover"><input class="field min-w-0 flex-1" type="text" data-quizalt="${i}" data-no-i18n value="${esc(it.img.alt)}" placeholder="${esc(PB.i18n.t('Opis zdjęcia dla niewidomych'))}" aria-label="${esc(PB.i18n.t('Opis zdjęcia dla niewidomych'))}">${b('pic', i, 'upload', 'Zmień zdjęcie')}${b('picdel', i, 'trash', 'Usuń zdjęcie')}</div>`;
    const card = (it, i) => {
      const open = quizUi.open === i, why = quizBadWhy(it);
      return `<div class="rounded-md border ${why ? 'border-amber-500' : 'border-ink-700'} p-1.5"><div class="flex items-center gap-1"><button class="min-w-0 flex-1 truncate text-left text-[11px] text-ink-100" data-act="quiz:open:${i}" aria-expanded="${open}" data-no-i18n>${i + 1}. ${esc(it.q.trim() || '…')}</button>${b('up', i, 'up', 'Wcześniej', !i)}${b('down', i, 'down', 'Później', i === L.length - 1)}${b('dup', i, 'copy', 'Duplikuj pytanie')}${b('del', i, 'trash', 'Usuń pytanie')}</div>` + (why ? `<p class="mt-1 text-[10px] text-amber-400" role="status">${why}</p>` : '') +
        (!open ? '' : `<div class="mt-1.5 flex flex-col gap-1.5"><textarea class="field" rows="2" data-quizq="${i}" data-no-i18n placeholder="${esc(PB.i18n.t('Treść pytania'))}" aria-label="${esc(PB.i18n.t('Treść pytania'))}">${esc(it.q)}</textarea>` + picRow(it, i) +
          (it.v.length ? `<input class="field" type="text" data-quizv="${i}" data-no-i18n value="${esc(it.v.join(' | '))}" placeholder="${esc(PB.i18n.t('Poprawna odpowiedź'))}" aria-label="${esc(PB.i18n.t('Poprawna odpowiedź'))}">` + tip('Kilka uznawanych odpowiedzi oddziel znakiem |. Wielkość liter nie ma znaczenia.')
            : it.a.map((a, j) => `<div class="flex items-center gap-1.5"><input type="checkbox" data-quizok="${i}.${j}" ${a.ok ? 'checked' : ''} title="Poprawna odpowiedź" aria-label="Poprawna odpowiedź" class="h-4 w-4 shrink-0 accent-green-600"><input class="field min-w-0 flex-1" type="text" data-quiza="${i}.${j}" data-no-i18n value="${esc(a.t)}" placeholder="${esc(PB.i18n.t('Odpowiedź'))}" aria-label="${esc(PB.i18n.t('Odpowiedź'))} ${j + 1}">${b('adel', i + '.' + j, 'trash', 'Usuń odpowiedź', it.a.length < 3)}</div>`).join('') + `<button class="btn btn-sm justify-center" data-act="quiz:aadd:${i}">${ic('plus')} Dodaj odpowiedź</button>`) +
          `<textarea class="field" rows="2" data-quizx="${i}" data-no-i18n placeholder="${esc(PB.i18n.t('Wyjaśnienie po odpowiedzi (opcjonalnie)'))}" aria-label="${esc(PB.i18n.t('Wyjaśnienie po odpowiedzi (opcjonalnie)'))}">${esc(it.ex)}</textarea><label class="flex items-center justify-between gap-2 text-[11px] text-ink-400"><span>Punkty za pytanie</span><input class="field !w-20" type="number" min="1" max="${QUIZ_PTS}" step="1" data-quizpts="${i}" value="${it.pts || 1}"></label></div>`) + '</div>';
    };
    return `<div class="flex items-center justify-between text-[11px] text-ink-400"><span><span>Pytania:</span> <span data-no-i18n>${L.length}</span> · <span>Punkty razem:</span> <span data-no-i18n>${L.reduce((s, it) => s + (quizBadWhy(it) ? 0 : it.pts || 1), 0)}</span></span>${bad ? `<span class="text-amber-400"><span>Do poprawy:</span> <span data-no-i18n>${bad}</span></span>` : ''}</div>` + L.map(card).join('') +
      `<div class="flex flex-wrap gap-1.5"><button class="btn btn-sm flex-1 justify-center" data-act="quiz:add:one">${ic('plus')} Pytanie</button><button class="btn btn-sm flex-1 justify-center" data-act="quiz:add:tf">${ic('plus')} Prawda / fałsz</button><button class="btn btn-sm flex-1 justify-center" data-act="quiz:add:text">${ic('plus')} Wpisywana</button></div>` +
      tip(e.quizPart ? 'Zaznacz poprawne odpowiedzi. Gdy zaznaczysz kilka, wybranie części z nich da część punktów. Pytania z żółtą ramką są pomijane.' : 'Zaznacz poprawne odpowiedzi. Gdy zaznaczysz kilka, w quizie też trzeba będzie wybrać wszystkie. Pytania z żółtą ramką są pomijane.') +
      `<details class="rounded border border-ink-700 px-2 py-1"><summary class="cursor-pointer text-[11px] text-ink-300">Pytania jako tekst (do wklejenia listy)</summary><div class="mt-1.5 flex flex-col gap-1.5">${F.area('Pytania', 'label', e.label, { rows:10 })}${tip('Pierwszy wiersz to pytanie. Dalej: * poprawna, - błędna, = wpisywana, &gt; wyjaśnienie, # 3 liczba punktów. Pusty wiersz zaczyna następne pytanie.')}</div></details>` +
      '<div class="group-title">Przebieg</div>' + F.text('Tytuł', 'quizTitle', e.quizTitle) + F.area('Wstęp', 'quizIntro', e.quizIntro, { rows:2 }) +
      F.select('Pytania na ekranie', 'quizView', e.quizView || 'one', [['one', 'Po jednym'], ['all', 'Wszystkie naraz']]) + F.select('Poprawne odpowiedzi', 'quizFb', e.quizFb || 'now', [['now', e.quizView === 'all' ? 'Pokaż na końcu' : 'Pokaż po każdym pytaniu'], ...(e.quizView === 'all' ? [] : [['end', 'Pokaż na końcu']]), ['none', 'Nie pokazuj']]) +
      `<div class="grid grid-cols-3 gap-2">${F.num('Losuj pytań (0 = wszystkie)', 'quizTake', e.quizTake || 0, { min:0, max:999 })}${F.num('Limit czasu (min)', 'quizTime', e.quizTime || 0, { min:0, max:600 })}${F.num('Próg zaliczenia (%)', 'quizPass', e.quizPass || 0, { min:0, max:100 })}${L.some(it => it.img) ? F.num('Wysokość zdjęć (px)', 'quizPicH', e.quizPicH || 200, { min:40, max:2000 }) : ''}</div>` +
      F.check('Część punktów za część poprawnych odpowiedzi', 'quizPart', e.quizPart) + (e.quizPart ? tip('Działa w pytaniach z kilkoma poprawnymi odpowiedziami. Każda błędna odejmuje tyle, ile dodaje poprawna, ale pytanie nigdy nie daje mniej niż 0 punktów.') : '') +
      F.check('Losowa kolejność pytań', 'quizMix', e.quizMix) + F.check('Losowa kolejność odpowiedzi', 'quizMixA', e.quizMixA) + F.check('Pytaj o imię i nazwisko', 'quizName', e.quizName) + F.check('Pozwól spróbować ponownie', 'quizRetry', e.quizRetry !== false) + F.check('Przycisk zapisu wyniku do pliku (CSV)', 'quizSave', e.quizSave !== false) +
      F.text('Komunikat po ukończeniu lub zaliczeniu', 'quizGood', e.quizGood) + (+e.quizPass ? F.text('Komunikat po niezaliczeniu', 'quizPoor', e.quizPoor) : '') +
      `<button class="btn w-full justify-center" data-act="quiz:print" title="Tworzy karty A4 z pytaniami i osobną kartę z kluczem odpowiedzi">${ic('file')} Utwórz test do druku</button>` +
      tip('Quiz działa w Podglądzie, prezentacji i w zapisanym pliku HTML. Wynik wyśle też przycisk „Wyślij formularz” na tej karcie. Poprawne odpowiedzi są zapisane w pliku HTML, więc dociekliwa osoba może je tam znaleźć.');
  },
  accentFields: (e, F) => F.color('Kolor akcentu', 'accent', e.accent)
});
/* pola pytań: w trakcie pisania zmienia się sam element, a krok cofania powstaje po zakończeniu */
const quizSet = t => {
  const k = ['quizq', 'quizv', 'quizx', 'quizalt', 'quizpts', 'quiza', 'quizok'].find(x => t.dataset && t.dataset[x] !== undefined), e = k && selected()[0]; if (!e || e.type !== 'quiz') return false;
  const L = quizItems(e.label), [i, j] = t.dataset[k].split('.').map(Number), it = L[i]; if (!it) return false;
  if (k === 'quizq') it.q = t.value; else if (k === 'quizv') it.v = [t.value]; else if (k === 'quizx') it.ex = t.value.trim() ? t.value : ''; else if (k === 'quizpts') { const p = clamp(Math.round(+t.value || 1), 1, QUIZ_PTS); if (p > 1) it.pts = p; else delete it.pts; } else if (k === 'quizalt') { if (it.img) it.img.alt = t.value; } else if (it.a[j]) { if (k === 'quiza') it.a[j].t = t.value; else it.a[j].ok = t.checked; }
  e.label = quizText(L); return true;
};
document.addEventListener('input', e => { if (quizSet(e.target)) fastRefresh(); });
document.addEventListener('change', e => { if (!quizSet(e.target)) return; commit(); if (['checkbox', 'number'].includes(e.target.type)) refresh(); });

/* zdjęcie do pytania: jedno, wcześniejsze jest zastępowane */
async function quizPicAdd(file, id, i) {
  let g; try { const { url, nw, nh } = await imgRead(file, GAL_PX), key = 'img_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); regImg(key, url); g = { src:'pbimg:' + key, nw, nh }; } catch { return toast('Nie udało się wczytać obrazu'); }
  try { await imgStore([g.src.slice(6)]); } catch {}
  const e = byId(id), L = e && e.type === 'quiz' ? quizItems(e.label) : []; if (!L[i]) return;
  L[i].img = { ...g, alt:'' }; e.label = quizText(L); quizUi.id = id; quizUi.open = i; commit(); refresh(); toast('Dodano zdjęcie do pytania: ' + (i + 1));
}
function quizPicPick(id, i) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.onchange = () => { if (inp.files[0]) quizPicAdd(inp.files[0], id, i); }; inp.click(); }
// upuszczony plik trafia do pytania otwartego w prawym panelu; bez niego jest zwykłym obrazkiem na płótnie
const quizDrop = (p, file) => { const e = galAt(p, 'quiz'); if (!e || selIds.length !== 1 || selIds[0] !== e.id || quizUi.id !== e.id || !quizItems(e.label)[quizUi.open]) return false; quizPicAdd(file, e.id, quizUi.open); return true; };

/* Test na papier: karty A4 ze zwykłymi tekstami, które można jeszcze poprawić, oraz klucz na osobnej karcie. */
function quizPrint(e) {
  const d = quizData(e, '#2563eb', '#cbd5e1'), W = d.w; if (!d.q.length) return toast('Najpierw dodaj pytania');
  const loc = panel.locale, title = d.title || panel.title || 'Quiz', ff = e.fontFamily, A = i => String.fromCharCode(65 + i % 26), X = 60, WD = 674, END = 1123 - 60; let y = 0, first = '', pages = 0;
  const tall = x => { const m = document.createElement('div'); m.style.cssText = `position:absolute;left:-99999px;top:0;width:${WD}px;visibility:hidden`; m.innerHTML = PB.renderEl({ ...x, h:0 }, { pos:`position:relative;width:${WD}px;height:auto;`, snap:true }); document.body.append(m); try { return Math.ceil(m.firstElementChild.getBoundingClientRect().height) + 2; } finally { m.remove(); } };
  const page = name => { if (pages++) commit(); newTab(); if (!first) first = activeTab; Object.assign(panel, { title:name, width:794, height:1123, bgColor:'#ffffff', locale:loc }); y = 56; };
  // blok = teksty i zdjęcie jednego pytania; nie dzieli się między strony
  const put = (parts, gap, name) => {
    const mkT = ([label, o]) => { const x = mk('text', { x:X, y, w:WD, label, fontSize:14, lineHeight:160, textColor:'#111827', ...(ff ? { fontFamily:ff } : {}), ...o }); x.h = tall(x); return x; };
    const mkP = g => { const k = g.w && g.h ? Math.min(1, 380 / g.w, 210 / g.h) : 0; return mk('image', { x:X + 6, y, w:k ? Math.round(g.w * k) : 320, h:k ? Math.round(g.h * k) : 200, src:g.k ? 'pbimg:' + g.k : g.s, nw:g.w, nh:g.h, fit:'contain', label:g.alt || W.pic, bgColor:'transparent', borderWidth:0, radius:0 }); };
    const make = () => parts.map(p => Array.isArray(p) ? mkT(p) : mkP(p)), sum = L => L.reduce((s, x) => s + x.h + 4, -4); let L = make();
    if (name && y + sum(L) > END && y > 60) { page(name); L = make(); }   // nowa karta ma własne numery elementów
    L.forEach(x => { x.y = y; elements.push(x); y += x.h + 4; }); y += gap - 4;
  };
  const n1 = title, n2 = title + ' – ' + W.key.toLowerCase();
  page(n1); put([[title, { fontSize:24, fontWeight:'700', lineHeight:130 }]], 10);
  put([[`${W.name}: ______________________________     ${W.date}: ______________     ${W.score}: ______ / ${d.q.reduce((s, q) => s + (q.p || 1), 0)}`, { fontSize:12 }]], 18);
  d.q.forEach((q, i) => {
    const ask = `${i + 1}. ${q.q}${q.m ? ` (${W.many.toLowerCase()})` : ''}${d.pts ? ` [${q.p || 1} ${q.p ? W.pt : W.pt1}]` : ''}`, ans = q.v ? `${W.ans}: ________________________________` : q.a.map((a, j) => `     ${A(j)}.  ${a}`).join('\n');
    put(q.img && q.img.s ? [[ask], q.img, [ans]] : [[`${ask}\n${ans}`]], 14, n1);
  });
  page(n2); put([[title + ' – ' + W.key.toLowerCase(), { fontSize:20, fontWeight:'700', lineHeight:130 }]], 14);
  d.q.forEach((q, i) => put([[`${i + 1}. ` + (q.v ? q.v.join(' / ') : q.ok.map(j => `${A(j)} – ${q.a[j]}`).join(', ')) + (d.pts ? ` [${q.p || 1} ${q.p ? W.pt : W.pt1}]` : '') + (q.ex ? `\n     ${q.ex}` : ''), { fontSize:13 }]], 4, n2));
  commit(); switchTab(first); refresh(); toast('Utworzono test do druku. Zapisz go jako PDF ze wszystkich kart.');
}
