'use strict';
/* =====================================================================
   EKSPORT / IMPORT: HTML, JSON, SVG, PDF, PNG (canvasBlur), saveBlob, obrazy i schowek
   ===================================================================== */
/* ikona karty wyeksportowanego HTML (wbudowany SVG – bez dodatkowych plików, działa z file://) */
const PB_FAVICON = pbIconUri(false);
/* kontener panelu (bieżący panel / elements) w wersji eksportowej */
/* stack = tryb mobilny „jedna kolumna”: kolejność wizualna (CSS order) wg y, potem x; znaczniki data-pbs: t = tekst (wysokość auto),
   x = adnotacje / strzałki, d = dekoracyjny kontener bez tekstu – ukrywane w CSS tylko na wąskim ekranie */
function panelContainerHtml(mode, seal) {   // seal: druk do PDF – tabele bez prześwitów między komórkami
  const all = elements.filter(e => !isOut(e) && inPanel(e)), list = seal ? startVisible(all) : all, V = !seal && visNeeded() ? visMap(all) : null, stack = mode === 'stack', stuck = seal ? new Map() : phStuck(all);
  const rank = stack ? new Map([...list].sort((a, b) => a.y - b.y || a.x - b.x).map((e, i) => [e, i])) : null;
  const kind = e => (PB.widgets[e.type].caps || {}).ann ? 'x' : e.type === 'box' && !String(e.label || '').trim() ? 'd' : ['heading', 'text', 'accordion', 'quiz'].includes(e.type) ? 't' : '';
  const html = e => {
    const s = stuck.get(e);   // na telefonie ekran bywa niższy lub wyższy niż w projekcie, dlatego dolny pasek liczymy od dołu
    let h = controlHtml(e, { exp:true, seal, pos:`position:absolute;left:${e.x}px;${s === 'b' ? `bottom:${panel.height - e.y - e.h}px` : `top:${e.y}px`};width:${e.w}px;height:${e.h}px;${e.rot ? `transform:rotate(${e.rot}deg);` : ''}${stack ? `order:${rank.get(e)};` : ''}` });
    if (seal) h = pdfSafe(h, e);
    if (V) h = h.replace(/^<([a-z0-9]+)/i, m => m + V.attr(e));
    if (stack && kind(e)) h = h.replace(/^<([a-z0-9]+)/i, `<$1 data-pbs="${kind(e)}"`);
    if (siteOn && e.type !== 'button' && goIs(e)) h = h.replace(/^<([a-z0-9]+)/i, m => m + goLink(e));
    return '  ' + h;
  };
  /* ochrona przed spamem: ukryte pole-pułapka (boty wypełniają je, ludzie nie widzą) – wypełnione = formularz nie jest wysyłany */
  const trap = elements.some(e => e.type === 'button' && ['post', 'json'].includes(e.action) && e.honeypot !== false && !isOut(e) && inPanel(e))
    ? `\n  <div data-pbhp aria-hidden="true" style="position:absolute!important;left:-9999px!important;top:auto!important;width:1px!important;height:1px!important;overflow:hidden;opacity:0"><input type="text" name="website" tabindex="-1" autocomplete="off"></div>` : '';
  return `<div class="panel-container${stack ? ' pb-stack' + (panel.stackHideDecor === true ? ' pb-nodecor' : '') : ''}">\n${!seal && phScr() ? phScreen(list, stuck, html, trap) : `${list.map(html).join('\n')}\n${trap}`}\n</div>`;
}
/* opakowanie, które zmniejsza panel w oknie węższym niż on sam; w układzie jednokolumnowym działa od 640 px w górę, a niżej ustępuje kolumnie */
const fitWrap = (mode, html, full = phFull()) => mode === 'fixed' ? html : `<div class="pb-fit" data-w="${panel.width}" data-h="${phH()}"${mode === 'stack' ? ' data-full="c"' : full} style="position:relative;flex:none;width:${panel.width}px;height:${phH()}px;">${html}</div>`;
/* skalowanie panelu do szerokości okna – trafia do eksportu przez toString */
function pbFitPanel() {
  Array.prototype.forEach.call(document.querySelectorAll('.pb-fit'), function (f) {
  var c = f.firstElementChild; if (!c) return;
  var W = +f.getAttribute('data-w'), H = +f.getAttribute('data-h');
  function fit() {
    // z = makieta ekranu: wypełnia telefon także wtedy, gdy jest szerszy, a przewijana ('s') bierze całą jego wysokość; 'c' = na telefonie jedna kolumna
    var w = window.innerWidth, v = f.ownerDocument.documentElement.clientWidth || w, z = f.getAttribute('data-full'), tel = w < 640, dev = f.closest('.pb-dev'), h = H;   // v = szerokość bez paska przewijania
    if (z === 'c' && tel) { c.style.transform = f.style.overflow = ''; f.style.width = '100%'; f.style.height = 'auto'; return; }
    if (dev) { var p = W + 2 * parseFloat(window.getComputedStyle(dev).paddingLeft); dev.style.zoom = !tel && v < p ? v / p : ''; }   // makieta zmniejsza się razem z obudową
    var s = w >= 200 && (tel || (v < W && !dev)) ? v / W : 1, m = s < 1 || (!!z && w >= 200 && tel);
    if (m && tel && z === 's') h = Math.ceil(window.innerHeight / s); if (z === 's') c.style.height = h === H ? '' : h + 'px';
    c.style.transformOrigin = '0 0'; c.style.transform = m ? 'scale(' + s + ')' : ''; if (!m) s = 1;
    f.style.width = m ? (tel ? '100%' : Math.floor(W * s) + 'px') : W + 'px'; f.style.height = (z === 's' ? Math.floor(h * s) : Math.ceil(H * s)) + 'px'; f.style.overflow = m ? 'hidden' : '';
  }
  fit(); fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);   // drugi raz: po zmianie wysokości pasek przewijania mógł zniknąć lub się pojawić
  });
}
/* wysyłka formularza: przycisk z atrybutem data-pbact zbiera wartości pól (data-pbtype) z tego samego panelu, sprawdza wymagane pola i format
   (data-pbreq / data-pbfmt), wysyła dane pod adres odbiorcy (POST jako formularz lub JSON) albo otwiera wiadomość e-mail; po udanej wysyłce
   może wyczyścić pola (przywraca stan początkowy z migawki pbSnap) lub przejść na inną stronę. Funkcje trafiają do eksportu przez toString, bez zależności. */
function pbSnap() {
  var out = [];
  Array.prototype.forEach.call(document.querySelectorAll('[data-pbtype]'), function (n) {
    var c = n.closest('.panel-container'), t = n, i; if (!c) return;
    while (t.parentNode && t.parentNode !== c && !t.parentNode.hasAttribute('data-pbscr')) t = t.parentNode;   // data-pbscr: przewijana część ekranu
    if (!t.parentNode) return;
    for (i = 0; i < out.length; i++) if (out[i][0] === t) return;
    out.push([t, t.outerHTML]);
  });
  return out;
}
/* przywraca pola do stanu początkowego ze zdjęcia pbSnap; ukrycie elementów (js/widgets/visibility.js) zostaje bez zmian */
function pbReset(root) {   // root: tylko pola tej karty
  var last;
  pbSubmit.s.forEach(function (p) {
    if (root && !root.contains(p[0])) return;
    var d = document.createElement('div'); d.innerHTML = p[1]; var nn = d.firstChild;
    ['data-pbh', 'data-pbn', 'data-pbo'].forEach(function (a) { if (p[0].hasAttribute(a)) nn.setAttribute(a, ''); else nn.removeAttribute(a); });
    if (p[0].parentNode) { p[0].parentNode.replaceChild(nn, p[0]); p[0] = nn; last = nn; }
  });
  if (last) last.dispatchEvent(new Event('change', { bubbles: true }));   // formuły i wykresy przeliczają się na nowo
}
/* zapamiętywanie wpisanych danych w przeglądarce (ustawienie panelu): zapis tylko tego, co różni się od stanu początkowego;
   hasła, pliki i podpisy nigdy nie są zapisywane; po wysłaniu albo wyczyszczeniu pól zapis znika */
function pbKeep(name, tmp) {
  var st, path = location.pathname, key, skip = {}, init = {}, sent = {};
  if (location.protocol === 'about:') { try { path = window.parent.location.pathname; } catch (e) { } }   // panel w ramce iframe: adres strony, na której leży
  key = 'pb-form:' + path + ':' + name;
  if (tmp) key = 'pb-form:' + name;   // strona otwarta z programu: dane znikają razem z kartą przeglądarki
  try { st = tmp ? window.sessionStorage : window.localStorage; st.getItem(key); } catch (e) { return; }   // przeglądarka blokuje pamięć: strona działa jak bez tej opcji
  function each(fn) { Array.prototype.forEach.call(document.querySelectorAll('[data-pbtype]'), function (n) { var k = n.getAttribute('data-pbid') || n.id; if (k && !skip[k]) fn(n, k, n.getAttribute('data-pbtype')); }); }
  function boxes(n) { return Array.prototype.slice.call(n.querySelectorAll('input')); }
  // first = wartość z kodu strony, a nie bieżąca: niektóre przeglądarki same odtwarzają pola po odświeżeniu, zanim ruszy ten skrypt
  function read(n, t, first) {
    var c = first ? 'defaultChecked' : 'checked', i;
    if (t === 'checkbox' || t === 'radio' || t === 'switch') return n[c];
    if (t === 'checklist' || t === 'radiogroup') return boxes(n).map(function (b) { return b[c] ? 1 : 0; }).join('');
    if (t === 'calendar') return n.getAttribute('data-sel') || '';
    if (t === 'rating') return +n.getAttribute('data-value') || 0;
    if (t === 'range') return n.getAttribute('data-from') + ':' + n.getAttribute('data-to');
    if (first && n.options) { for (i = 0; i < n.options.length; i++) if (n.options[i].defaultSelected) return n.options[i].value; return n.options.length ? n.options[0].value : ''; }
    return first ? n.defaultValue : n.value;
  }
  function fire(n) { n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); }
  function write(n, t, v) {
    var L, p;
    if (t === 'checkbox' || t === 'radio' || t === 'switch') { n.checked = !!v; fire(n); }
    else if (t === 'checklist' || t === 'radiogroup') { L = boxes(n); if (String(v).length !== L.length) return; L.forEach(function (b, i) { b.checked = v.charAt(i) === '1'; }); fire(L[0]); }
    else if (t === 'calendar') {
      p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v); if (!p) return;
      n.setAttribute('data-sel', v); n.setAttribute('data-y', +p[1]); n.setAttribute('data-m', p[2] - 1); n.innerHTML = calInner(+p[1], p[2] - 1, v, n.getAttribute('data-ac'), n.getAttribute('data-loc'));
    }
    else if (t === 'rating') { if (n.children[v - 1] && n.children[v - 1].onclick) n.children[v - 1].onclick(); }   // bez click(): ocena może leżeć w linku
    else if (t === 'range') { p = String(v).split(':'); L = boxes(n); L[0].value = p[0]; L[1].value = p[1]; fire(L[0]); }
    else { p = n.value; n.value = v; if (n.options && n.selectedIndex < 0) n.value = p; fire(n); }
  }
  function now() { var o = {}; each(function (n, k, t) { var v = read(n, t); if (k in sent) { if (sent[k] === v) return; delete sent[k]; } if (v !== init[k]) o[k] = v; }); return JSON.stringify(o); }
  function save() { var s = now(); try { if (s === '{}') st.removeItem(key); else st.setItem(key, s); } catch (e) { } }
  each(function (n, k, t) { if (t === 'password' || t === 'fileinput' || t === 'signature' || t === 'formula' || t === 'quiz' || n.type === 'password' || n.closest('[data-pbnokeep]')) skip[k] = 1; });
  each(function (n, k, t) { init[k] = read(n, t, true); });
  var old = {}; try { old = JSON.parse(st.getItem(key)) || {}; } catch (e) { }
  each(function (n, k, t) { if (Object.prototype.hasOwnProperty.call(old, k)) write(n, t, old[k]); });
  ['input', 'change', 'click'].forEach(function (n) { document.addEventListener(n, save); });
  // po wysłaniu pola mogą zostać wypełnione, ale nie wracają po odświeżeniu, dopóki ktoś ich znowu nie zmieni
  pbKeep.clear = function (root) { each(function (n, k, t) { if (root.contains(n)) sent[k] = read(n, t); }); save(); };
}
function pbSubmit(e) {
  var tg = e.target, k;
  function keyOf(n) { return n.getAttribute('data-pbid') || n.id; }
  function topOf(n) { var c = n.closest('.panel-container'), t = n; while (t.parentNode && t.parentNode !== c && !t.parentNode.hasAttribute('data-pbscr')) t = t.parentNode; return t; }
  function clearErr(key) {
    Array.prototype.forEach.call(document.querySelectorAll('.pb-err'), function (d) {
      if (key == null || d.getAttribute('data-pbfor') === key) d.parentNode.removeChild(d);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pbtype]'), function (n) {
      if (key == null || keyOf(n) === key) { var t = topOf(n); if (t.getAttribute('data-pbbad')) { t.style.outline = ''; t.style.outlineOffset = ''; t.removeAttribute('data-pbbad'); } }
    });
  }
  if (e.type !== 'click') { var fld = tg.closest && tg.closest('[data-pbtype]'); if (fld) { clearErr(keyOf(fld)); if (fld.type === 'radio') Array.prototype.forEach.call(document.querySelectorAll('[data-pbtype="radio"]'), function (n) { if (n.name === fld.name) clearErr(keyOf(n)); }); } return; }
  var b = tg.closest && tg.closest('[data-pbact]'); if (!b || b.disabled) return;
  var act = b.getAttribute('data-pbact'), url = (b.getAttribute('data-pburl') || '').trim();
  var root = (b.hasAttribute('data-pball') && b.closest('.pb-cards')) || b.closest('.panel-container') || document.body, data = {}, files = {}, nodes = [];
  Array.prototype.forEach.call(root.querySelectorAll('[data-pbtype]'), function (n) {
    var key = keyOf(n), t = n.getAttribute('data-pbtype'), a, v, i, k; if (!key) return;
    if (act === 'csv' && (t === 'password' || n.type === 'password')) return;   // hasło nie może trafić do pliku jawnym tekstem
    if (typeof pbVis === 'function' && pbVis.state && pbVis.state(topOf(n)) === 'cond') {   // np. NIP, gdy faktura nie jest zaznaczona
      if (act === 'csv') { data[key] = ''; if (t === 'range') data[key + '_do'] = ''; if (t === 'quiz') ['_punkty', '_maksimum', '_odpowiedzi'].forEach(function (x) { data[key + x] = ''; }); }   // w pliku kolumna zostaje pusta: każdy plik ma ten sam układ i pliki da się sklejać
      return;
    }
    if (t === 'checkbox' || t === 'radio' || t === 'switch') v = n.checked;
    else if (t === 'calendar') v = n.getAttribute('data-sel') || '';
    else if (t === 'rating') v = +n.getAttribute('data-value') || 0;
    else if (t === 'range') { data[key] = +n.getAttribute('data-from') || 0; data[key + '_do'] = +n.getAttribute('data-to') || 0; return; }
    else if (t === 'checklist' || t === 'radiogroup') {
      a = []; Array.prototype.forEach.call(n.querySelectorAll('input'), function (i) { if (i.checked) a.push(i.nextElementSibling ? i.nextElementSibling.textContent : ''); });
      v = t === 'radiogroup' ? (a[0] || '') : a;
    }
    else if (t === 'fileinput') { v = n.files && n.files[0] ? n.files[0].name : ''; if (v) files[key] = n.files[0]; }
    else if (t === 'signature') {   // JSON: obrazek w treści, zwykły formularz: plik PNG, e-mail nie przyjmuje obrazków, więc sam znak
      v = !n.getAttribute('data-sig') || typeof pbSigPng !== 'function' ? '' : act === 'mailto' || act === 'csv' ? '✓' : pbSigPng(n);
      if (v && act === 'post') {
        a = atob(v.split(',')[1]); i = new Uint8Array(a.length); for (k = 0; k < a.length; k++) i[k] = a.charCodeAt(k);
        v = key + '.png'; files[key] = new File([i], v, { type: 'image/png' });
      }
    }
    else if (t === 'quiz') {   // same liczby: „8/10” arkusz zamieniłby na datę
      a = n.hasAttribute('data-done'); v = a ? n.getAttribute('data-value') : ''; data[key] = v;
      ['pts', 'max', 'ans'].forEach(function (x, i) { data[key + ['_punkty', '_maksimum', '_odpowiedzi'][i]] = a ? n.getAttribute('data-q' + x) : ''; });
    }
    else if (t === 'formula') v = n.textContent;
    else if (t === 'select' && act === 'csv') v = n.selectedIndex < 0 ? '' : n.options[n.selectedIndex].text;   // w pliku czyta to człowiek: „Kubek”, a nie jego cena
    else v = n.value;
    data[key] = v; nodes.push([n, key, t, v]);
  });
  function say(msg, good) {
    var d = document.createElement('div'); d.textContent = msg; d.setAttribute('role', 'status');
    d.style.cssText = 'position:absolute;left:50%;bottom:12px;transform:translateX(-50%);max-width:90%;box-sizing:border-box;padding:8px 14px;border-radius:8px;font:600 14px/1.3 system-ui,Segoe UI,Arial,sans-serif;color:#fff;z-index:9999;box-shadow:0 4px 14px rgba(0,0,0,.25);background:' + (good ? '#16a34a' : '#dc2626');
    (b.closest('.panel-container') || b.parentNode).appendChild(d); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 5000);
  }
  var hp = root.querySelector('[data-pbhp] input');
  if (hp && hp.value && act !== 'csv') { say(b.getAttribute('data-pbok'), true); return; }   // pułapka na boty: udajemy sukces, niczego nie wysyłamy
  if (act === 'reset') { clearErr(null); pbReset(root); return; }   // zapamiętane dane znikają same: pola wracają do wartości początkowych
  /* walidacja: wymagane pola i format; błąd pojawia się pod polem, pierwsze błędne pole dostaje fokus */
  clearErr(null);
  var bad = [];
  nodes.forEach(function (x) {
    var n = x[0], t = x[2], v = x[3], msg = '', text = !(t === 'checkbox' || t === 'radio' || t === 'switch' || t === 'checklist' || t === 'radiogroup' || t === 'rating' || t === 'fileinput');
    var empty = t === 'checkbox' || t === 'radio' || t === 'switch' ? v !== true : t === 'checklist' ? !v.length : t === 'radiogroup' || t === 'fileinput' ? v === '' : t === 'rating' ? !(v > 0) : String(v).replace(/^\s+|\s+$/g, '') === '';
    if (t === 'radio' && empty) empty = !nodes.some(function (y) { return y[2] === 'radio' && y[0].name === n.name && y[3] === true; });   // wystarczy jedna odpowiedź w grupie
    if (n.hasAttribute('data-pbreq') && empty) msg = n.getAttribute('data-pbreq');
    else if (text && !empty && n.hasAttribute('data-pbfmt')) {
      var f = n.getAttribute('data-pbfmt'), s = String(v).replace(/^\s+|\s+$/g, ''), ok = true, num;
      if (f === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
      else if (f === 'url') ok = /^https?:\/\/[^\s.]+\.\S+$/i.test(s);
      else if (f === 'tel') ok = /^[+(]?\d[\d\s().\-]{5,}$/.test(s);
      else if (f === 'number') {
        num = Number(s.replace(/\s/g, '').replace(',', '.')); ok = s !== '' && isFinite(num);
        if (ok) { var lo = n.getAttribute('data-pbmin'), hi = n.getAttribute('data-pbmax'); if ((lo !== '' && lo != null && num < Number(lo.replace(',', '.'))) || (hi !== '' && hi != null && num > Number(hi.replace(',', '.')))) { msg = n.getAttribute('data-pbrng') || n.getAttribute('data-pbfmsg'); ok = true; } }
      }
      if (!ok) msg = n.getAttribute('data-pbfmsg');
    }
    // pole ukryte przyciskiem nie blokuje wysyłki; pole z innej zakładki sprawdzamy jak każde
    if (msg && !(typeof pbVis === 'function' && pbVis.state && pbVis.state(topOf(n)) === 'own')) bad.push([n, msg]);
  });
  if (bad.length) {
    if (typeof pbCards === 'function' && pbCards.open) pbCards.open(bad[0][0]);
    if (typeof pbVis === 'function' && pbVis.state && pbVis.state(topOf(bad[0][0])) === 'tab') pbVis.open(topOf(bad[0][0]));
    if (typeof pbVis === 'function' && pbVis.state) bad = bad.filter(function (x) { return !pbVis.state(topOf(x[0])); });   // komunikaty tylko przy polach, które widać
    bad.forEach(function (x) {
      var t = topOf(x[0]), st = t.style, d = document.createElement('div');
      d.className = 'pb-err'; d.setAttribute('role', 'alert'); d.setAttribute('data-pbfor', keyOf(x[0])); d.textContent = x[1];
      d.style.cssText = 'position:absolute;left:' + (parseFloat(st.left) || 0) + 'px;top:' + ((parseFloat(st.top) || 0) + (parseFloat(st.height) || t.offsetHeight) + 2) + 'px;max-width:90%;box-sizing:border-box;font:600 12px/1.25 system-ui,Segoe UI,Arial,sans-serif;color:#dc2626;background:rgba(255,255,255,.92);padding:1px 5px;border-radius:4px;z-index:9998;order:' + (st.order || 0);
      t.style.outline = '2px solid #dc2626'; t.style.outlineOffset = '1px'; t.setAttribute('data-pbbad', '1');
      t.parentNode.appendChild(d);
    });
    var first = bad[0][0], fi = first.matches && first.matches('input,textarea,select') ? first : first.querySelector && first.querySelector('input,textarea,select');
    if (fi && fi.focus) fi.focus();
    return;
  }
  if (act === 'csv') {   // nagłówek i jeden wiersz; średnik i przecinek dziesiętny tam, gdzie oczekuje ich Excel w danym języku
    var sep = b.getAttribute('data-pbsep') || ';', yn = (b.getAttribute('data-pbyn') || '').split(','), nums = {}, head = [], row = [], a, z = new Date(), p2 = function (x) { return (x < 10 ? '0' : '') + x; };
    nodes.forEach(function (x) { if (x[2] === 'slider' || x[0].type === 'number' || x[0].getAttribute('data-pbfmt') === 'number') nums[x[1]] = 1; });
    var cell = function (v, k) {
      v = Array.isArray(v) ? v.join(', ') : v === true ? yn[0] : v === false ? yn[1] : String(v).replace(/\u00a0|\u202f/g, ' ');
      if (sep === ';' && (nums[k] || typeof data[k] === 'number') && /^-?\d+\.\d+$/.test(v)) v = v.replace('.', ',');
      if (/^[=@\t\r]/.test(v) || (/^[+\-]/.test(v) && !/^[+\-][\d\s.,()\-]+$/.test(v))) v = "'" + v;   // arkusz nie może uruchomić wpisanego tekstu jako formuły
      return v.indexOf(sep) >= 0 || /["\r\n]|^\s|\s$/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    };
    for (k in data) { head.push(cell(k)); row.push(cell(data[k], k)); }
    try {
      a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + head.join(sep) + '\r\n' + row.join(sep) + '\r\n'], { type: 'text/csv;charset=utf-8' }));   // znacznik na początku: bez niego Excel psuje polskie znaki
      a.download = ((b.getAttribute('data-pbsubj') || '').replace(/[\\/:*?"<>|\s\x00-\x1f]+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '').slice(0, 80) || 'formularz') + '_' + z.getFullYear() + '-' + p2(z.getMonth() + 1) + '-' + p2(z.getDate()) + '_' + p2(z.getHours()) + '-' + p2(z.getMinutes()) + '-' + p2(z.getSeconds()) + '.csv';
      a.style.display = 'none'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    } catch (er) { say(b.getAttribute('data-pberr'), false); return; }
    say(b.getAttribute('data-pbok'), true); if (b.getAttribute('data-pbafter') === 'reset' && pbSubmit.s) pbReset(root);
    return;
  }
  if (act === 'mailto') {
    if (!/^[^\s@<>"']+@[^\s@<>"']+$/.test(url)) { say(b.getAttribute('data-pberr'), false); return; }
    var lines = []; for (k in data) lines.push(k + ': ' + (Array.isArray(data[k]) ? data[k].join(', ') : data[k] === true ? '✓' : data[k] === false ? '—' : data[k]));
    location.href = 'mailto:' + url + '?subject=' + encodeURIComponent(b.getAttribute('data-pbsubj') || '') + '&body=' + encodeURIComponent(lines.join('\n'));
    return;
  }
  if (!/^https?:\/\//i.test(url)) { say(b.getAttribute('data-pberr'), false); return; }
  var body, headers = { Accept: 'application/json' };
  if (act === 'json') { body = JSON.stringify(data); headers['Content-Type'] = 'application/json'; }
  else { body = new FormData(); for (k in data) body.append(k, Array.isArray(data[k]) ? data[k].join(', ') : data[k]); for (k in files) body.append(k, files[k]); }
  b.disabled = true;
  function done(good) {
    b.disabled = false; say(b.getAttribute(good ? 'data-pbok' : 'data-pberr'), good);
    if (!good) return;
    if (typeof pbKeep === 'function' && pbKeep.clear) pbKeep.clear(root);
    var after = b.getAttribute('data-pbafter'), go = (b.getAttribute('data-pbafterurl') || '').trim();
    if (after === 'reset' && pbSubmit.s) pbReset(root);
    else if (after === 'redirect' && /^(https?:\/\/|\.{0,2}\/)/i.test(go)) {
      setTimeout(function () { try { window.top.location.href = go; } catch (er) { location.href = go; } }, 1500);
    }
  }
  fetch(url, { method: 'POST', body: body, headers: headers }).then(function (r) { done(r.ok); }, function () { done(false); });
}
const calNeeded = () => elements.some(e => e.type === 'calendar' && !isOut(e) && inPanel(e));
const calScript = () => `${calInner}\n${pbCalClick}\ndocument.addEventListener('click', pbCalClick);`;
/* układ jednokolumnowy na telefonie dla panelu w elemencie R */
const stackCss = R => [
  `@media screen and (max-width:639px){`,
  `${R} .panel-container.pb-stack{width:100%;height:auto;display:flex;flex-direction:column;gap:12px;padding:12px;box-sizing:border-box;border-radius:0;overflow:visible}`,
  `${R} .pb-stack>*{position:relative!important;left:auto!important;top:auto!important;width:100%!important;max-width:100%;transform:none!important;flex:none}`,
  `${R} .pb-stack>[data-pbs="t"]{height:auto!important;min-height:1.6em}`,
  `${R} .pb-stack>[data-pbs="x"],${R} .pb-stack.pb-nodecor>[data-pbs="d"]{display:none!important}`,
  `}`];
const submitNeeded = () => elements.some(e => e.type === 'button' && ['post', 'json', 'mailto', 'csv', 'reset'].includes(e.action) && !isOut(e) && inPanel(e));
const keepNeeded = () => panel.remember === true && elements.some(e => SUBMIT_TYPES.has(e.type) && !['password', 'fileinput', 'signature', 'formula', 'quiz'].includes(e.type) && !isOut(e) && inPanel(e));
let siteTry = false;   // strona tylko do sprawdzenia, nie do zapisu
const keepInner = () => `${pbKeep}\npbKeep(${JSON.stringify(String(panel.title || 'panel')).replace(/</g, '\\u003c')}${siteTry ? ', true' : ''});`;   // po pbSnap, żeby „stan początkowy” był sprzed wczytania zapisu
const submitInner = () => `${pbSnap}\n${pbReset}\n${pbSubmit}\npbSubmit.s = pbSnap();\n['click', 'input', 'change'].forEach(function (n) { document.addEventListener(n, pbSubmit); });`;
const submitScript = () => submitNeeded() ? `<script>\n${submitInner()}\n<\/script>\n` : '';
/* Opis i obrazek pokazywane po wysłaniu linku do strony. Serwisy pobierają obrazek same, dlatego musi mieć pełny adres w internecie. */
const noNotes = p => { const { notes, ...rest } = p; return rest; };   // notatki prowadzącego nie mogą trafić do odbiorcy strony
const shareUrl = p => { const s = String(p.shareImg || '').trim(); try { return /^https?:\/\//i.test(s) ? new URL(s).href : ''; } catch { return ''; } };
const shareBad = () => !!String(panel.shareImg || '').trim() && !shareUrl(panel);
function pageMeta(list) {   // kilka kart: tytuł z pierwszej, opis i obrazek z pierwszej, która je ma
  const descOf = p => String(p.desc || '').replace(/\s+/g, ' ').trim(), desc = list.map(descOf).find(Boolean) || '', img = list.map(shareUrl).find(Boolean) || '', og = (k, v) => `\n<meta property="og:${k}" content="${esc(v)}">`;
  if (!desc && !img) return '';
  return (desc ? `\n<meta name="description" content="${esc(desc)}">` : '') + og('type', 'website') + og('title', list[0].title || 'Panel') + (desc ? og('description', desc) : '') + (img ? og('image', img) : '') +
    `\n<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}">`;
}
function exportHtml(noMobile) {
  const mode = noMobile ? 'fixed' : phMode(['scale', 'stack'].includes(panel.mobileMode) ? panel.mobileMode : 'fixed'), H = noMobile ? panel.height : phH(), dev = h => noMobile ? h : phWrap(h);
  const mobCss = mode === 'scale' ? `
  @media screen and (max-width:639px) { body { display:block; min-height:0; background:#fff; } .panel-container { box-shadow:none; border-radius:0; } }` : mode === 'stack' ? `
  @media screen and (max-width:639px) {
    body { display:block; min-height:0; background:#fff; }
    .panel-container.pb-stack { width:100%; height:auto; display:flex; flex-direction:column; gap:12px; padding:12px; box-sizing:border-box; border-radius:0; box-shadow:none; overflow:visible; }
    .pb-stack > * { position:relative !important; left:auto !important; top:auto !important; width:100% !important; max-width:100%; transform:none !important; flex:none; }
    .pb-stack > [data-pbs="t"] { height:auto !important; min-height:1.6em; }
    .pb-stack > [data-pbs="x"], .pb-stack.pb-nodecor > [data-pbs="d"] { display:none !important; }
  }` : '';
  const cont = dev(fitWrap(mode, panelContainerHtml(mode, noMobile)));
  const hiddenImgs = usedImgs(elements.filter(e => isOut(e) || !inPanel(e)), true);
  const data = JSON.stringify({ panel:noNotes(panel), elements, nextId, ...(Object.keys(hiddenImgs).length ? { images:hiddenImgs } : {}) }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="${panelLoc().slice(0, 2)}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(panel.title)}</title>${pageMeta([panel])}
<link rel="icon" type="image/svg+xml" href="${PB_FAVICON}">${fontTag(elements)}
<style>
  body { margin:0; font-family:'Segoe UI',Arial,sans-serif; background:#f0f2f5; display:flex; justify-content:safe center; align-items:center; min-height:100vh; }
  .panel-container { position:relative; flex:none; width:${panel.width}px; height:${H}px; background:${safeColor(panel.bgColor, '#fff')}; box-shadow:0 8px 24px rgba(0,0,0,.12); border-radius:6px; overflow:hidden; }${!noMobile && visNeeded() ? '\n  [data-pbo] { display:none !important; }' : ''}${mobCss}${noMobile ? '' : phCss() + flowCss()}
</style>
</head>
<body>
${cont}
${mode !== 'fixed' ? `<script>\n${pbFitPanel}\npbFitPanel();\n<\/script>\n` : ''}${elements.some(e => e.type === 'calendar' && !isOut(e) && inPanel(e)) ? `<script>\n${calInner}\n${pbCalClick}\ndocument.addEventListener('click', pbCalClick);\n<\/script>\n` : ''}${!noMobile && sigNeeded() ? `<script>\n${sigInner()}\n<\/script>\n` : ''}${fxNeeded() ? fxScript() : ''}${!noMobile && visNeeded() ? `<script>\n${visInner()}\n<\/script>\n` : ''}${!noMobile && mediaNeeded() ? `<script>\n${mediaInner()}\n<\/script>\n` : ''}${!noMobile && galNeeded() ? `<script>\n${galleryInner()}\n<\/script>\n` : ''}${!noMobile && musNeeded() ? `<script>\n${musicInner()}\n<\/script>\n` : ''}${!noMobile && quizNeeded() ? `<script>\n${quizInner()}\n<\/script>\n` : ''}${!noMobile && clkNeeded() ? `<script>\n${clkInner()}\n<\/script>\n` : ''}${submitScript()}${!noMobile && keepNeeded() ? `<script>\n${keepInner()}\n<\/script>\n` : ''}<!-- Metadane PanelBuilder (pozwalają ponownie wczytać ten plik do edytora) -->
<script id="pb-project-data" type="application/json">${data}<\/script>
</body>
</html>`;
}
/* =====================================================================
   FRAGMENT HTML – jeden samowystarczalny blok do wklejenia w istniejącą stronę (CMS, szablon, e-mail z HTML)
   Bez <html>/<head>/<body>; style ograniczone do unikalnego kontenera; skrypty w funkcji (zero globalnych nazw)
   i widzące tylko własny kontener, więc kilka paneli na jednej stronie nie koliduje, a reszta strony nie jest ruszana.
   ===================================================================== */
function exportFragment() {
  const mode = phMode(['scale', 'stack'].includes(panel.mobileMode) ? panel.mobileMode : 'fixed'), H = phH();
  const rid = 'pb-' + Math.random().toString(36).slice(2, 8), R = '#' + rid;
  const cont = phWrap(fitWrap(mode, panelContainerHtml(mode), phDev() ? ' data-full="1"' : ''));   // we wklejonym fragmencie panel nie zajmuje całego ekranu telefonu
  const css = [
    fontCss(elements.filter(e => !isOut(e) && inPanel(e))),
    `${R}{all:initial;display:block;max-width:100%;overflow-x:auto;font-family:'Segoe UI',Arial,sans-serif;line-height:normal;text-align:left;color:#000}`,
    `${R} *,${R} *::before,${R} *::after{box-sizing:revert}`,
    `${R} .panel-container{position:relative;width:${panel.width}px;height:${H}px;background:${safeColor(panel.bgColor, '#fff')};border-radius:6px;overflow:hidden}`,
    ...(visNeeded() ? [`${R} [data-pbo]{display:none!important}`] : []),
    ...(mode === 'scale' ? [`@media screen and (max-width:639px){${R} .panel-container{border-radius:0}}`] : []),
    ...(mode === 'stack' ? stackCss(R) : []), phCss(R + ' ').trim(), flowCss(R + ' ').trim()
  ].filter(Boolean).join('\n');
  const code = [
    mode !== 'fixed' ? `${pbFitPanel}\npbFitPanel();` : '',
    calNeeded() ? calScript() : '',
    sigNeeded() ? sigInner() : '',
    fxNeeded() ? fxInner() : '',
    visNeeded() ? visInner() : '',
    mediaNeeded() ? mediaInner() : '',
    galNeeded() ? galleryInner() : '',
    musNeeded() ? musicInner() : '',
    quizNeeded() ? quizInner() : '',
    clkNeeded() ? clkInner() : '',
    submitNeeded() ? submitInner() : '',
    keepNeeded() ? keepInner() : ''
  ].filter(Boolean).join('\n');
  const js = !code ? '' : `\n<script>\n(function (D) {\n  var root = D.getElementById('${rid}'); if (!root) return;\n  /* zawężenie wyszukiwania i zdarzeń do tego panelu */\n  var document = { querySelector: function (s) { return root.querySelector(s); }, querySelectorAll: function (s) { return root.querySelectorAll(s); }, addEventListener: function (t, f, o) { root.addEventListener(t, f, o); }, getElementById: function (i) { return D.getElementById(i); }, createElement: function (t) { return D.createElement(t); }, createElementNS: function (n, t) { return D.createElementNS(n, t); }, body: D.body };\n${code}\n})(document);\n<\/script>`;
  return `<!-- PanelBuilder: ${String(panel.title || '').replace(/--+/g, '-')} – fragment do wklejenia w stronę (bez <html>/<head>/<body>) -->\n<div id="${rid}">\n<style>\n${css}\n</style>\n${cont}${js}\n</div>\n`;
}
/* IFRAME – pełna izolacja od stylów i skryptów strony: panel żyje we własnym dokumencie (srcdoc), nic nie wychodzi na zewnątrz ani nie wchodzi do środka.
   Szerokość = szerokość panelu (maks. 100% strony), wysokość z proporcji panelu. */
function exportIframe() {
  const page = exportHtml().replace(/<!-- Metadane PanelBuilder[\s\S]*?<\/script>\s*/, '')
    .replace('background:#f0f2f5;', 'background:transparent;').replace('box-shadow:0 8px 24px rgba(0,0,0,.12); ', '');
  const srcdoc = page.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<!-- PanelBuilder: ${String(panel.title || '').replace(/--+/g, '-')} – panel w ramce iframe (w pełni odizolowany od stylów strony) -->\n<iframe title="${esc(panel.title)}" loading="lazy"${mediaNeeded() ? ' allow="autoplay; fullscreen"' : ''} style="display:block;border:0;width:${panel.width}px;max-width:100%;aspect-ratio:${panel.width} / ${phH()};" srcdoc="${srcdoc}"></iframe>\n`;
}
async function copyText(s) {
  try { await navigator.clipboard.writeText(s); return true; } catch {}
  const ta = document.createElement('textarea'); ta.value = s; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); return ok;
}
const projectJson = () => JSON.stringify({ panel, elements, nextId, images:usedImgs() }, null, 2);

/* =====================================================================
   IMPORT (JSON / HTML z metadanymi / dowolny HTML)
   ===================================================================== */
function rgbToHex(c) {
  if (!c || c === 'transparent' || c === 'rgba(0, 0, 0, 0)') return 'transparent';
  if (c.startsWith('#')) return toHex(c);
  const m = c.match(/[\d.]+/g); if (!m || m.length < 3) return '#ffffff';
  return '#' + [0, 1, 2].map(i => Math.round(+m[i]).toString(16).padStart(2, '0')).join('');
}
/* Projekt ze wszystkimi kartami w jednym pliku .json (do dalszej edycji): {v:3, active, tabs:[{id,panel,elements,nextId}], images} */
function projectAllJson() {
  stashTab();
  return JSON.stringify({ v:3, active:activeTab, tabs:tabs.map(t => ({ id:t.id, panel:t.panel, elements:t.elements, nextId:t.nextId })), images:usedImgs(tabs.flatMap(t => t.elements)) }, null, 2);
}
function saveAllJson() {
  const n = tabs.length;
  saveBlob(new Blob([projectAllJson()], { type:'application/json' }), fileBase() + '-karty.json').then(ok => { if (ok) { saveExported = true; toast(`Zapisano projekt: ${n} kart.`); } });
}
/* wczytanie projektu z wieloma kartami: zastępuje obecne karty albo dodaje je do otwartych */
function loadTabsProject(d, drop) {
  const list = d.tabs.filter(td => td && td.panel && Array.isArray(td.elements));
  if (!list.length) throw new Error('To nie jest projekt PanelBuilder');
  if (drop) drop();   // karta przygotowana na jeden panel jest zbędna, bo projekt przynosi własne
  const hasWork = tabs.some(t => (t.id === activeTab ? elements : t.elements).length);
  if (!hasWork) return loadTabs(d, list, true);
  return pbAsk({ title:'Co zrobić z otwartymi kartami?', text:`Kart w pliku: ${list.length}. Zastąpione karty da się przywrócić, dopóki nie odświeżysz ani nie zamkniesz programu.`, focus:'add',
    buttons:[['new', 'Zastąp obecne', 'danger'], ['add', 'Dodaj do otwartych', 'primary']] })
    .then(v => { if (v) try { if (v === 'new') rememberTabs(tabs); return loadTabs(d, list, v === 'new'); } catch (err) { toast('Nie udało się wczytać pliku: ' + err.message); } return false; });
}
function loadTabs(d, list, replace) {
  stashTab();
  if (replace) { tabs.length = 0; fileUse(null); }
  Object.entries(d.images || {}).forEach(([k, v]) => { addImg(k, v); });
  const added = [], moved = {}; clrNewSets(list.map(td => td.panel)); shNewKeys(list.map(td => td.elements));
  list.forEach(td => {
    loadProject(td); const t = newTabRec();
    if (td.id && !tabs.some(x => x.id === String(td.id))) t.id = String(td.id);
    if (td.id) moved[td.id] = t.id;
    Object.assign(t, { panel, elements, nextId }); tabs.push(t); added.push(t);
  });
  added.forEach(t => t.elements.forEach(e => { if (moved[e.goTo]) e.goTo = moved[e.goTo]; }));   // przyciski „Przejdź do karty” po zmianie identyfikatorów kart
  activate(added.find(t => t.id === d.active) || added[0]);
  toast(`Wczytano projekt: ${list.length} kart.`); return replace;
}
function importText(raw, drop) {
  const text = raw.trim(); if (!text) throw new Error('Pusta zawartość');
  if (text.startsWith('{')) {
    const d = JSON.parse(text); if (Array.isArray(d.tabs) && !d.panel) return loadTabsProject(d, drop);
    if (!d.panel || !Array.isArray(d.elements)) throw new Error('To nie jest projekt PanelBuilder');
    delete d.panel.colorSet; shStrip(d.elements); loadProject(d); commit(); refresh(); return toast('Wczytano projekt JSON');
  }
  const doc = new DOMParser().parseFromString(raw, 'text/html');
  const emb = doc.getElementById('pb-project-data');
  if (emb) {
    const d = JSON.parse(emb.textContent); fontFromPage(doc);
    Object.entries(d.images || {}).forEach(([k, v]) => { addImg(k, v); });
    // zdjęcia widocznych elementów są w treści strony, a nie w danych projektu
    const pics = (els, names = {}) => (els || []).forEach(el => { if (el.type === 'music') { const n = doc.getElementById(names[el.aiId] || el.aiId), T = n ? n.querySelectorAll('[data-pbtrk]') : []; musList(el).forEach((t, i) => { const s = T[i] && T[i].getAttribute('data-src'); if (s && t.src.startsWith('pbimg:')) addImg(t.src.slice(6), s); }); return; } if (el.type === 'quiz') { const n = doc.getElementById(names[el.aiId] || el.aiId); if (n) quizPagePics(n).forEach(([k, s]) => addImg(k, s)); return; } if (el.type === 'gallery') { const n = doc.getElementById(names[el.aiId] || el.aiId), T = n ? [...n.children] : []; galList(el).forEach((p, i) => { const g = T[i] && T[i].querySelector('img'), s = g && g.getAttribute('src'); if (s && p.src.startsWith('pbimg:')) addImg(p.src.slice(6), s); }); return; } if (el.type === 'media') { const n = doc.getElementById(names[el.aiId] || el.aiId), m = n && n.querySelector('video,audio'), g = n && n.querySelector('img'); [[el.src, m && m.getAttribute('src')], [el.poster, m ? m.getAttribute('poster') : g && g.getAttribute('src')]].forEach(([k, s]) => { if (s && String(k).startsWith('pbimg:')) addImg(k.slice(6), s); }); return; } if (String(el.src).startsWith('pbimg:')) { const im0 = doc.getElementById(names[el.aiId] || el.aiId), im = im0 && (im0.tagName === 'IMG' ? im0 : im0.querySelector('img')), s = im && im.getAttribute('src'); if (s) regImg(el.src.slice(6), s); } });
    if (Array.isArray(d.tabs) && !d.panel) { d.tabs.forEach(t => pics(t.elements, t.names)); return loadTabsProject(d, drop); }
    pics(d.elements); if (d.panel) delete d.panel.colorSet; shStrip(d.elements);
    loadProject(d); commit(); refresh(); fitZoom(); return toast('Wczytano zapisany projekt HTML'); }

  // dowolny HTML – parsowanie stylów inline
  const container = doc.querySelector('.panel-container, main, section, form, body > div') || doc.body;
  const cs = container.style || {};
  const np = { ...DEFAULT_PANEL(), title: doc.title || 'Zaimportowany HTML', width: parseInt(cs.width) || 580, height: parseInt(cs.height) || 380, aiDescription: 'Zaimportowano z pliku HTML.' };
  const bgc = rgbToHex(cs.backgroundColor || cs.background); if (bgc !== 'transparent') np.bgColor = bgc;
  const out = []; let flowY = 24, n = 1;
  const walk = node => {
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase(); if (['script','style','meta','link','title'].includes(tag)) return;
    const s = node.style, abs = s.left !== '' || s.top !== '';
    const make = (type, dw, dh, label, extra = {}) => {
      const w = parseInt(s.width) || dw, h = parseInt(s.height) || dh, x = abs ? parseInt(s.left) || 0 : 24, y = abs ? parseInt(s.top) || 0 : flowY;
      if (!abs) flowY += h + 12;
      const bg = s.backgroundColor || s.background;
      const p = { id:'el_' + (n++), type, aiId: node.id || '', x, y, w, h, label: label ?? '',
        fontSize: parseInt(s.fontSize) || DEFAULTS[type]?.fontSize || 14, fontWeight: (s.fontWeight === 'bold' || parseInt(s.fontWeight) >= 600 || /^h\d$/.test(tag)) ? '700' : '400',
        italic: s.fontStyle === 'italic', underline: (s.textDecoration || '').includes('underline'), uppercase: s.textTransform === 'uppercase',
        radius: s.borderRadius ? parseInt(s.borderRadius) || 0 : DEFAULTS[type]?.radius ?? 4, opacity: s.opacity ? Math.round(parseFloat(s.opacity) * 100) : 100, ...extra };
      if (s.textAlign) p.textAlign = s.textAlign;
      if (bg) p.bgColor = rgbToHex(bg); if (s.color) p.textColor = rgbToHex(s.color);
      if (s.borderWidth) p.borderWidth = parseInt(s.borderWidth) || 0; if (s.borderColor) p.borderColor = rgbToHex(s.borderColor);
      if (s.fontFamily) { const f = s.fontFamily.replace(/['"]/g, '').split(',')[0].trim(); if (FONTS.includes(f)) p.fontFamily = f; }
      if (!p.aiId) delete p.aiId;
      out.push(p);
    };
    if (/^h[1-6]$/.test(tag)) make('heading', 280, 38, node.textContent.trim(), { level: tag });
    else if (tag === 'button') make('button', 120, 36, node.textContent.trim());
    else if (tag === 'input') {
      const it = (node.getAttribute('type') || 'text').toLowerCase();
      if (it === 'range') make('slider', 180, 28, '', { min:+node.min || 0, max:+node.max || 100, value:+node.value });
      else if (it === 'checkbox') make('checkbox', 160, 28, 'Opcja', { checked:node.hasAttribute('checked') });
      else if (it === 'radio') make('radio', 160, 28, 'Opcja', { checked:node.hasAttribute('checked'), group:node.name || 'grupa1' });
      else if (it === 'submit' || it === 'button') make('button', 120, 36, node.value || 'Wyślij');
      else if (it === 'date') make('date', 160, 34, '', { value:node.getAttribute('value') || '' });
      else make('input', 160, 34, node.value || '', { placeholder:node.placeholder || '', inputType: ['number','password','email','tel'].includes(it) ? it : 'text' });
    }
    else if (tag === 'textarea') make('textarea', 240, 84, node.value || node.textContent.trim(), { placeholder:node.placeholder || '' });
    else if (tag === 'select') make('select', 170, 34, [...node.querySelectorAll('option')].map(o => o.textContent.trim()).join(', ') || 'Opcja 1');
    else if (tag === 'label' && node.querySelector('input[type=checkbox],input[type=radio]')) {
      const i = node.querySelector('input'); make(i.type === 'radio' ? 'radio' : 'checkbox', 180, 28, node.textContent.trim(), { checked:i.hasAttribute('checked'), ...(i.type === 'radio' ? { group:i.name || 'grupa1' } : {}) });
    }
    else if (node.hasAttribute('data-pbcal')) make('calendar', 260, 268, '', { value:node.dataset.sel || '', accent:node.dataset.ac || '#2563eb' });
    else if (tag === 'table') {
      const g = PBFX.grid(node).filter(r => r.length), rws = g.map((row, r) => Array.from(row, (o, c) => o && o.r === r && o.c === c ? o.td.textContent.trim() : ''));
      const mrg = [...new Set(g.flat())].filter(o => o && o.rs * o.cs > 1).map(o => [o.r, o.c, o.rs, o.cs]);
      if (rws.length) make('table', 360, 136, '', { rows:rws, ...(mrg.length ? { merges:mrg } : {}), headerRow:!!node.querySelector('thead, tr:first-child th') });
    }
    else if (tag === 'hr') make('divider', 240, 12, '');
    else if (tag === 'video' || tag === 'audio') make('media', 400, tag === 'audio' ? 54 : 225, '', { src:node.getAttribute('src') || (node.querySelector('source[src]') ? node.querySelector('source[src]').getAttribute('src') : ''), mediaKind:tag });
    else if (tag === 'img') make('image', 160, 100, '', { src:node.getAttribute('src') || '' });
    else if (['ul','ol'].includes(tag) && node.querySelector('li') && ![...node.children].some(c => c.tagName !== 'LI')) {
      const li = [...node.children].map(c => c.textContent.trim()).filter(Boolean); make('text', 220, li.length * 24 + 8, li.join('\n'), { tag, marker:'disc' });
    }
    else if (['p','span','a','label','li','blockquote'].includes(tag)) { if (node.textContent.trim()) make('text', 180, 28, node.textContent.trim(), tag === 'p' || tag === 'blockquote' ? { tag } : {}); }
    else if (['div','section','form','ul','nav','header','footer','article'].includes(tag)) {
      if (!node.children.length && node.textContent.trim()) make('text', 180, 28, node.textContent.trim());
      else { if (node !== container && (s.backgroundColor || s.borderWidth)) make('box', 240, 140, ''); [...node.children].forEach(walk); }
    } else [...node.children].forEach(walk);
  };
  [...container.children].forEach(walk);
  if (flowY + 20 > np.height) np.height = Math.min(1600, flowY + 20);
  loadProject({ panel:np, elements:out, nextId:n + 1 });
  commit(); refresh(); fitZoom(); toast(`Zaimportowano ${out.length} elementów z HTML`);
}

let imgTarget = null;
function pickImage(targetId) { imgTarget = targetId || null; $('#img-loader').click(); }
$('#img-loader').addEventListener('change', e => {
  const files = [...e.target.files], tgt = imgTarget; imgTarget = null; e.target.value = '';
  files.forEach((f, i) => insertImageFile(f, null, i === 0 ? tgt : null));
});
// obraz z pliku jako data URL; większy niż MAX px jest zmniejszany
async function imgRead(file, MAX = 2400) {
  let url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  let nw = im.naturalWidth || 300, nh = im.naturalHeight || 150;
  if (Math.max(nw, nh) > MAX) {
    const k = MAX / Math.max(nw, nh), c = document.createElement('canvas');
    c.width = Math.round(nw * k); c.height = Math.round(nh * k);
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
    let png = file.type === 'image/png';   // JPEG zamienia przezroczyste tło na czarne, więc WebP, GIF i SVG z przezroczystością też zapisujemy jako PNG
    if (!png && file.type !== 'image/jpeg') { const d = x.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length && !png; i += 4) png = d[i] < 255; }
    url = c.toDataURL(png ? 'image/png' : 'image/jpeg', .92); nw = c.width; nh = c.height;
  }
  return { url, nw, nh };
}
async function insertImageFile(file, at, targetId, disp) {
  if (!file || !/^image\//.test(file.type)) return toast('To nie jest plik obrazu');
  try {
    const { url, nw, nh } = await imgRead(file);
    placeImage(url, nw, nh, (file.name || 'zrzut ekranu').replace(/\.[^.]+$/, ''), at, targetId, disp);
  } catch { toast('Nie udało się wczytać obrazu'); }
}
function placeImage(url, nw, nh, name, at, targetId, disp) {
  const key = 'img_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  regImg(key, url);
  const tgt = targetId && byId(targetId);
  if (tgt) { tgt.src = 'pbimg:' + key; tgt.nw = nw; tgt.nh = nh; commit(); refresh(); return toast('Zmieniono obraz'); }
  const empty = elements.length === 0;
  let w = disp ? disp.w : nw, h = disp ? disp.h : nh, x = 0, y = 0;
  if (empty) { panel.width = clamp(w, 1, 3840); panel.height = clamp(h, 1, 3840); w = panel.width; h = panel.height; }
  else {
    const k = Math.min(1, panel.width * .9 / w, panel.height * .9 / h);
    w = Math.max(8, Math.round(w * k)); h = Math.max(8, Math.round(h * k));
    x = Math.max(0, Math.round(at ? at.x - w / 2 : (panel.width - w) / 2)); y = Math.max(0, Math.round(at ? at.y - h / 2 : (panel.height - h) / 2));
  }
  const el = mk('image', { src:'pbimg:' + key, fit:'fill', nw, nh, x, y, w, h, label:name, bgColor:'transparent', borderWidth:0, radius:0, aiNote:'Zrzut ekranu / zdjęcie (osadzony obraz)', locked:empty });
  if (empty) elements.unshift(el); else elements.push(el);
  commit(); setSel([el.id]);
  if (empty) { fitZoom(); toast('Obraz jest tłem panelu (zablokowany) – rysuj po nim narzędziami z paska'); } else toast('Wstawiono obraz');
}
document.addEventListener('paste', e => {
  if (ui.live || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
  const cells = csvClip(e.clipboardData?.getData('text/html'), e.clipboardData?.getData('text/plain'));   // przed obrazami: Excel dokłada do skopiowanych komórek ich zdjęcie
  if (cells) { e.preventDefault(); csvPaste(cells); return; }
  const files = [...(e.clipboardData?.files || [])].filter(f => /^image\//.test(f.type));
  if (files.length && !(ui.lastKind === 'els' && clipboard.length && files[0].size === ui.lastSize)) {
    e.preventDefault(); ui.tool = 'select'; ui.region = null;
    const same = ui.buf && ui.buf.blob.size === files[0].size;
    files.forEach(f => insertImageFile(f, null, null, same ? { w:ui.buf.w, h:ui.buf.h } : null)); return;
  }
  if (!clipboard.length) return;
  e.preventDefault(); ui.tool = 'select'; ui.region = null; pasteInternal();
});
document.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
document.addEventListener('drop', e => {
  const files = [...(e.dataTransfer?.files || [])]; if (!files.length) return;
  e.preventDefault(); if (ui.live) return;
  const pdf = files.find(f => /\.pdf$/i.test(f.name) || f.type === 'application/pdf'); if (pdf) { importPdfFile(pdf); return; }
  const proj = files.find(f => /\.(html?|json)$/i.test(f.name));
  if (proj) {
    const it = [...e.dataTransfer.items].filter(i => i.kind === 'file')[files.indexOf(proj)], h = it && it.getAsFileSystemHandle ? it.getAsFileSystemHandle().catch(() => null) : null;   // uchwyt trzeba pobrać od razu, przed odczytem pliku
    Promise.resolve(h).then(x => fileLoad(proj, x)); return;
  }
  const r = board.getBoundingClientRect(), inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  const data = files.filter(f => /\.(csv|tsv|xlsx|xlsm|xls)$/i.test(f.name)); if (data.length) { csvDrop(data, inside ? toPanel(e) : null); return; }
  const faces = files.filter(f => FONT_FILES.test(f.name)); if (faces.length) { fontAdd(faces); return; }
  const med = files.filter(medType); if (med.length) { const mus = inside && galAt(toPanel(e), 'music'); if (mus && med.every(f => /^audio/.test(medType(f)))) { musAdd(med, mus.id); return; } (async () => { for (const f of med) await mediaAdd(f, null, inside ? toPanel(e) : null); })(); return; }
  const pics = files.filter(f => /^image\//.test(f.type)); if (!pics.length) return toast('Upuść obraz, film, dźwięk, PDF, projekt albo plik Excel lub CSV');
  const gal = inside && galAt(toPanel(e)); if (gal) { galAdd(pics, gal.id); return; }
  if (inside && pics.length === 1 && quizDrop(toPanel(e), pics[0])) return;
  pics.forEach(f => insertImageFile(f, inside ? toPanel(e) : null));
});

/* Zapis płótna z adnotacjami jako PNG (renderowanie przez SVG foreignObject) */
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const visibleEls = () => startVisible(elements.filter(e => !isOut(e) && inPanel(e)));
// rysuje wskazane elementy panelu na canvasie (SVG foreignObject); zwraca canvas i skalę
// anim = { t, T } – klatka animacji w chwili t (s) pętli o długości T (animowany GIF); bez anim – obraz bez animacji
// znak sterujący w tekście (np. podział wiersza skopiowany z PowerPointa) psuje cały plik XML
const xmlSafe = s => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '');
function panelSvg(list, bgOn, anim, seal, H = panel.height) {
  const W = panel.width, wrap = document.createElement('div');
  wrap.style.cssText = `position:relative;width:${W}px;height:${H}px;overflow:hidden;${bgOn ? `background:${safeColor(panel.bgColor, '#fff')};` : ''}font-family:'Segoe UI',Arial,sans-serif;`;
  wrap.innerHTML = list.map(e => controlHtml(e, { exp:true, snap:true, seal:seal || (+e.rot || 0) % 90 !== 0, animT:anim ? anim.t : null, pos:`position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;${e.rot ? `transform:rotate(${e.rot}deg);` : ''}` })).join('');
  if (anim) smilFreeze(wrap, anim.t, anim.T);
  const xml = xmlSafe(new XMLSerializer().serializeToString(wrap));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${fontSvg(list)}<foreignObject x="0" y="0" width="${W}" height="${H}">${xml}</foreignObject></svg>`;
}
const fileBase = () => ((panel.title || 'panel').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'panel');
// Zapis pliku: showSaveFilePicker (okno „Zapisz jako”) → <a download>. Zwraca true tylko po faktycznym zapisaniu.
// place: miejsce wybrane wcześniej przez savePlace, gdy plik powstaje dłużej
function savePlace(name, type) { const ext = (name.split('.').pop() || '').toLowerCase(); return window.showSaveFilePicker({ suggestedName: name, types: [{ description: ext.toUpperCase(), accept: { [type || 'application/octet-stream']: ['.' + ext] } }] }); }
// przeglądarka otwiera okno zapisu tylko kilka sekund po kliknięciu; gdy plik powstawał dłużej, potrzebne jest nowe
function saveReady(name) {
  return new Promise(done => {
    const back = document.activeElement, m = document.createElement('div'); m.id = 'save-ready'; m.className = 'fixed inset-0 z-[190] flex items-center justify-center bg-black/60 p-4';
    m.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Plik jest gotowy" class="w-[360px] max-w-full rounded-xl border border-ink-600 bg-ink-900 p-4 shadow-2xl"><h2 class="text-sm font-semibold text-ink-50">Plik jest gotowy</h2><p class="mt-1 break-words text-xs text-ink-400" data-no-i18n>${esc(name)}</p><div class="mt-4 flex justify-end gap-2"><button type="button" class="btn" data-no>Anuluj</button><button type="button" class="btn btn-primary" data-ok>Wybierz miejsce zapisu…</button></div></div>`;
    const end = v => { m.remove(); if (back && back.focus) back.focus(); done(v); };
    m.addEventListener('click', e => { if (e.target.closest('[data-ok]')) end(true); else if (e.target === m || e.target.closest('[data-no]')) end(false); });
    m.addEventListener('keydown', e => {
      e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); end(false); }
      if (e.key === 'Tab') { e.preventDefault(); const b = [...m.querySelectorAll('button')]; b[document.activeElement === b[0] ? 1 : 0].focus(); }
    });
    document.body.appendChild(m); m.querySelector('[data-ok]').focus();
  });
}
async function saveBlob(blob, name, place) {
  if (window.showSaveFilePicker) {
    try {
      const h = place || await savePlace(name, blob.type).catch(async err => { if (err.name === 'AbortError') throw err; pbWarn('savePlace', err); return await saveReady(name) ? savePlace(name, blob.type) : null; });
      if (!h) return false;
      const w = await h.createWritable(); await w.write(blob); await w.close(); return true;
    } catch (err) {   // np. wybrany plik jest otwarty w innym programie; zapis zastępczy nie może się odbyć po cichu
      if (err && err.name === 'AbortError') return false;
      pbWarn('saveBlob', err); setTimeout(() => toast('Nie udało się zapisać w wybranym miejscu – plik jest w folderze pobierania'), 50);
    }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); return true;
}
async function exportSvg() {
  try {
    const r = phSvg();   // wektorowo: natywne rect/text/image/svg, reszta w foreignObject (js/io/svg-export.js)
    if (await saveBlob(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + r.svg], { type:'image/svg+xml' }), fileBase() + '.svg'))
      toast(r.vec !== r.total ? 'Zapisano SVG – wektorowo: ' + r.vec + ' z ' + r.total + ' elementów' : r.cover ? 'Zapisano SVG – rozmyta zasłona „Ukryj” jest w nim kryjącym polem' : r.approx ? 'Zapisano SVG – rozmycie tła (szkło) nie ma odpowiednika w SVG i zostało pominięte' : 'Zapisano SVG');
  } catch (err) { console.error(err); toast('Nie udało się wygenerować SVG'); }
}
// PDF: wektorowy wydruk strony o rozmiarze panelu → w oknie drukowania wybierz „Zapisz jako PDF”
/* rozpoznaje panel o rozmiarze arkusza A5–A2 (96 DPI, ±3 px) → dokładny format papieru w @page (np. „A3 landscape”), żeby wydruk miał prawdziwe wymiary */
function pdfPaper(w, h) {
  const mm = 96 / 25.4, S = { A5:[148, 210], A4:[210, 297], A3:[297, 420], A2:[420, 594] };
  for (const k in S) {
    const [a, b] = S[k];
    if (Math.abs(w - a * mm) < 3 && Math.abs(h - b * mm) < 3) return k + ' portrait';
    if (Math.abs(w - b * mm) < 3 && Math.abs(h - a * mm) < 3) return k + ' landscape';
  }
  return null;
}
/* Druk w osobnym oknie (zwykła strona najwyższego poziomu: arkusz drukuje się 1:1 według @page); gdy przeglądarka zablokuje okno – ukryta ramka o rozmiarze panelu.
   Okno trzeba otworzyć synchronicznie w obsłudze kliknięcia, więc printHtml wywołuj bezpośrednio z akcji menu. */
function printHtml(html, paper, size) {
  toast(paper ? 'W oknie drukowania wybierz „Zapisz jako PDF”, skala 100%, margines: brak' : 'W oknie drukowania wybierz „Zapisz jako PDF”, margines: brak');
  let w = null; try { w = window.open('', '_blank'); } catch { w = null; }
  if (w && w.document) {
    w.document.open(); w.document.write(html); w.document.close();
    let done = false; const go = () => { if (done) return; done = true; try { w.focus(); w.print(); } catch { toast('Nie udało się otworzyć drukowania'); } };
    w.addEventListener('load', () => setTimeout(go, 300)); setTimeout(go, 1500);
    w.addEventListener('afterprint', () => setTimeout(() => { try { w.close(); } catch {} }, 300));
    return;
  }
  const f = document.createElement('iframe'), W = Math.max(1, size && size.w || 1123), H = Math.max(1, size && size.h || 794);
  f.style.cssText = `position:fixed;left:-${W + 100}px;top:0;width:${W}px;height:${H}px;border:0;visibility:hidden;`;
  f.srcdoc = html.replace('</head>', `<style>${coverCss()}</style></head>`);
  f.onload = () => { setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { toast('Nie udało się otworzyć drukowania'); } setTimeout(() => f.remove(), 60000); }, 300); };
  document.body.appendChild(f);
}
// skala panelu na arkuszu. Nie „zoom”: zaokrągla grubości linii w dół (2 px → 1 px) i inaczej łamie tekst. Przed skalowaniem panel bywa większy od arkusza, więc leży (absolute) w ramce z contain:strict – inaczej przeglądarka dołożyłaby kartkę albo zmniejszyła cały wydruk
const pdfScale = k => `transform:scale(${k});transform-origin:0 0;position:absolute!important;left:0;top:0;`;
/* fit = „A4” / „A3”: cały panel skaluje się (zoom) do jednej strony tego formatu – np. rysunek A2 do wydruku na A4; bez fit: strona o rozmiarze panelu */
function exportPdf(fit) {
  const F = { A4:[210, 297], A3:[297, 420] }[fit], mm = 96 / 25.4, land = panel.width >= panel.height;
  let paper = pdfPaper(panel.width, panel.height), pw = panel.width, ph = panel.height, k = 1;
  if (F) { pw = (land ? F[1] : F[0]) * mm; ph = (land ? F[0] : F[1]) * mm; k = Math.min(pw / panel.width, ph / panel.height); paper = `${fit} ${land ? 'landscape' : 'portrait'}`; }
  const extra = `<style>@page{size:${paper || panel.width + 'px ' + panel.height + 'px'};margin:0}html,body{margin:0!important;padding:0!important;background:none!important;display:block!important;min-height:0!important;overflow:hidden!important;height:${Math.floor(ph)}px!important}${k !== 1 ? `body{position:relative;contain:strict;width:${Math.floor(pw)}px!important}` : ''}.panel-container{${k !== 1 ? pdfScale(k) : ''}break-inside:avoid;page-break-inside:avoid;box-shadow:none!important;border-radius:0!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>`;
  printHtml(exportHtml(true).replace('</head>', extra + '</head>'), paper, { w:pw, h:ph });
}
/* PDF ze wszystkich kart: każda karta skalowana na osobną stronę A3 (poziomo lub pionowo wg proporcji karty; nazwane @page), bez pustych stron i marginesów.
   Linki z tekstu formatowanego zostają klikalne (<a href> w druku do PDF). */
function exportPdfAll(fit) {
  const F = fit === 'A4' ? [210, 297] : [297, 420], PN = fit === 'A4' ? 'A4' : 'A3';
  stashTab();
  const keep = { panel, elements }, foot = String(panel.pdfFoot || '').trim(), num = panel.pdfNum === true, FH = foot || num ? 12 * 96 / 25.4 : 0; let css = '', body = '', cal = false;   // FH: pas na stopkę, 12 mm
  if (FH) css = `.pf{position:absolute;left:10mm;right:10mm;bottom:5mm;display:flex;justify-content:space-between;gap:10mm;font:9pt/1.3 'Segoe UI',Arial,sans-serif;color:#475569;white-space:nowrap}.pf span:first-child{overflow:hidden;text-overflow:ellipsis}.pf span:last-child{flex:none}`;
  try {
    tabs.forEach((t, i) => {
      panel = t.panel; elements = t.elements;
      const last = i === tabs.length - 1;
      const mm = 96 / 25.4, land = panel.width >= panel.height, pw = (land ? F[1] : F[0]) * mm, ph = (land ? F[0] : F[1]) * mm, k = Math.min(pw / panel.width, (ph - FH) / panel.height) * .998;   // każda karta skalowana na jedną stronę A3 lub A4 (poziomo/pionowo wg proporcji karty)
      css += `@page pg${i}{size:${PN} ${land ? 'landscape' : 'portrait'};margin:0}.pw${i}{page:pg${i};position:relative;overflow:hidden;contain:strict;width:${FH ? pw * .998 : panel.width * k}px;height:${FH ? ph * .998 : panel.height * k}px;${last ? '' : 'break-after:page;page-break-after:always;'}}.pp${i}{${pdfScale(k)}${FH ? `left:${(pw * .998 - panel.width * k) / 2}px;` : ''}width:${panel.width}px;height:${panel.height}px;background:${safeColor(panel.bgColor, '#fff')}}`;
      body += `<div class="pw${i}">${panelContainerHtml('', true).replace('class="panel-container"', `class="panel-container pp${i}"`)}${FH ? `<div class="pf"><span>${esc(foot)}</span><span>${num ? esc(pxt('page').replace('{n}', i + 1).replace('{N}', tabs.length)) : ''}</span></div>` : ''}</div>\n`;
      if (elements.some(e => e.type === 'calendar' && !isHid(e) && inPanel(e))) cal = true;
    });
  } finally { panel = keep.panel; elements = keep.elements; }
  printHtml(`<!DOCTYPE html><html lang="pl"><head><meta charset="UTF-8"><title>${esc(panel.title)}</title><style>${fontCss(allElements())}html,body{margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif}.panel-container{position:relative;overflow:hidden;break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}${css}</style></head><body>${body}${cal ? `<script>\n${calInner}\n${pbCalClick}\ndocument.addEventListener('click', pbCalClick);\n<\/script>` : ''}</body></html>`);
}
// Rozmycie na canvasie: backdrop-filter nie działa w SVG foreignObject, więc nakładamy prawdziwą pikselizację (mozaikę) + lekkie rozmycie
function canvasBlur(ctx, c, e, s) {
  const mode = e.mode || 'gauss', fx = blurFx(e), block = Math.max(2, Math.round(fx.block * s));
  // obrys obróconego prostokąta + zapas na promień rozmycia – przetwarzamy tylko ten wycinek, nie całe płótno
  const rotA = (+e.rot || 0) * Math.PI / 180, ca = Math.abs(Math.cos(rotA)), sa = Math.abs(Math.sin(rotA));
  const rh = (e.h + BLUR_PAD * 2) * s, ew = (e.w + BLUR_PAD * 2) * s;
  const bbw = ew * ca + rh * sa, bbh = ew * sa + rh * ca, pad = Math.ceil(fx.r * s * 3) + block;
  const bx = Math.max(0, Math.floor((e.x + e.w / 2) * s - bbw / 2 - pad)), by = Math.max(0, Math.floor((e.y + e.h / 2) * s - bbh / 2 - pad));
  const bx2 = Math.min(c.width, Math.ceil((e.x + e.w / 2) * s + bbw / 2 + pad)), by2 = Math.min(c.height, Math.ceil((e.y + e.h / 2) * s + bbh / 2 + pad));
  const pw = bx2 - bx, ph = by2 - by; if (pw < 1 || ph < 1) return;
  const src = document.createElement('canvas'); src.width = pw; src.height = ph; src.getContext('2d').drawImage(c, bx, by, pw, ph, 0, 0, pw, ph);   // kopia samego wycinka
  ctx.save();
  ctx.translate((e.x + e.w / 2) * s, (e.y + e.h / 2) * s); ctx.rotate((+e.rot || 0) * Math.PI / 180);
  const w = (e.w + BLUR_PAD * 2) * s, h = (e.h + BLUR_PAD * 2) * s, r = Math.min(Math.max(0, +e.radius || 0) * s, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(-w / 2 + r, -h / 2); ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r); ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r); ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r); ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r); ctx.closePath(); ctx.clip();
  const rot = (+e.rot || 0) * Math.PI / 180, cx = (e.x + e.w / 2) * s, cy = (e.y + e.h / 2) * s;
  ctx.rotate(-rot); ctx.translate(-cx, -cy);
  // zasłona powstaje osobno i zastępuje to, co pod nią: nałożona na przezroczyste tło (albo przy krawędzi panelu) przepuszczałaby ostry tekst
  const t = document.createElement('canvas'), g = t.getContext('2d'); t.width = pw; t.height = ph;
  const pixelate = () => {
    const sw = Math.max(1, Math.ceil(pw / block)), sh = Math.max(1, Math.ceil(ph / block));
    const small = document.createElement('canvas'); small.width = sw; small.height = sh;
    const sc = small.getContext('2d'); sc.imageSmoothingEnabled = true; sc.drawImage(src, 0, 0, sw, sh);
    g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, sw, sh, 0, 0, sw * block, sh * block); g.imageSmoothingEnabled = true;
  };
  const gauss = rad => { if ('filter' in g) { g.filter = `blur(${rad}px)`; g.drawImage(src, 0, 0); g.filter = 'none'; } else pixelate(); };
  const px = src.getContext('2d').getImageData(0, 0, pw, ph).data; let full = true; for (let i = 3; i < px.length && full; i += 4) full = px[i] === 255;
  if (mode === 'solid') { g.fillStyle = e.maskColor || '#000'; g.fillRect(0, 0, pw, ph); }
  else if (mode === 'pixel') pixelate();
  else {
    gauss(fx.r * s);
    if (full) { const d = g.getImageData(0, 0, pw, ph); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; g.putImageData(d, 0, 0); }   // rozmycie miesza brzeg wycinka z pustką, a tło panelu ma zostać pełne
    if (mode === 'frost') {
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, pw, ph);
      const n = document.createElement('canvas'); n.width = n.height = 128; const nx = n.getContext('2d'), id = nx.createImageData(128, 128);
      for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 60; }
      nx.putImageData(id, 0, 0); g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, pw, ph);
    }
  }
  ctx.globalCompositeOperation = 'copy'; ctx.drawImage(t, bx, by);   // tylko w obrębie zasłony (clip)
  ctx.restore(); return full || mode === 'solid';
}
async function panelCanvas(list, bgOn, maxS, anim, H = panel.height) {   // H: sam pierwszy ekran makiety (js/widgets/phone.js)
  const W = panel.width;
  const s = Math.min(maxS, 8000 / Math.max(W, H)), c = document.createElement('canvas');
  c.width = Math.round(W * s); c.height = Math.round(H * s);
  const ctx = c.getContext('2d');
  let seg = [], first = true; const P = panel, E = elements;   // zdjęcia wczytują się z opóźnieniem, a w tym czasie można przejść na inną kartę
  const part = () => { const k = { panel, elements }; panel = P; elements = E; try { return panelSvg(seg, first && bgOn, anim, s % 1 !== 0, H); } finally { panel = k.panel; elements = k.elements; } };
  const flush = async () => {
    if (!seg.length && !first) return;
    const img = await loadImg('data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(part()))));
    ctx.save(); ctx.scale(s, s); ctx.drawImage(img, 0, 0, W, H); ctx.restore(); first = false; seg = [];
  };
  for (const e of list) { if (e.type === 'blur') { await flush(); canvasBlur(ctx, c, e, s); } else seg.push(e); }
  await flush();
  return { c, s };
}
// skala zapisu obrazu (PNG, JPEG, WebP, GIF, BMP) – zapis i kodery: js/io/raster.js
const PNG_SCALES = { '1': '1x (96 DPI)', '2': '2x (192 DPI)', '3': '3x (288 DPI)' };

