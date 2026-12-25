'use strict';
/* =====================================================================
   WIDGETY PODSTAWOWE: nagłówek, tekst, ikona, formularz, obraz, kontener, separator
   (+ stemple – gotowe „boxy” do oznaczania zmian na zrzutach)
   ===================================================================== */
/* Własne ikony (z plików SVG) i ostatnio używane: zapis w przeglądarce. Element dostaje kopię rysunku, więc projekt działa też na innym komputerze i po usunięciu ikony z listy. */
const MYICON_KEY = 'panelbuilder_icons', ICONREC_KEY = 'panelbuilder_iconrecent', MYICON_MAX = 100;
const lsList = key => { try { const l = JSON.parse(localStorage.getItem(key)); return Array.isArray(l) ? l : []; } catch { return []; } };
const myIcons = () => lsList(MYICON_KEY).filter(i => i && iconSafe(i.s, i.vb));
const myIconsSave = l => { try { localStorage.setItem(MYICON_KEY, JSON.stringify(l)); return true; } catch { toast('Brak miejsca w pamięci przeglądarki – nie zapisano ikony'); return false; } };
const recentIcons = () => lsList(ICONREC_KEY).filter(k => k in ICON_CAT).slice(0, 6);
const recentIconAdd = k => { try { localStorage.setItem(ICONREC_KEY, JSON.stringify([k, ...recentIcons().filter(x => x !== k)].slice(0, 6))); } catch {} };
const isMyIcon = el => iconSafe(el.iconSvg, el.iconVb);
const useMyIcon = (el, ic) => { el.iconSvg = ic.s; el.iconVb = ic.vb; el.iconName = ''; };
let iconCat = '';   // wybrana kategoria zostaje po przełączeniu elementu
function addMyIcons() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.svg,image/svg+xml'; inp.multiple = true;
  const ids = selIds.slice();   // okno wyboru pliku jest asynchroniczne – ikonę dostaje element zaznaczony w chwili kliknięcia
  inp.addEventListener('change', async () => {
    const list = myIcons(), added = []; let err = '', simple = false;
    for (const f of inp.files) {
      if (list.length + added.length >= MYICON_MAX) { err = 'Osiągnięto limit własnych ikon – usuń niepotrzebne'; break; }
      if (f.size > 1024 * 1024) { err = 'Plik SVG jest za duży na ikonę (maks. 1 MB)'; continue; }
      try {
        const r = svgToIcon(await f.text()); simple = simple || r.skipped;
        added.push({ id:'i' + Date.now().toString(36) + added.length, n:f.name.replace(/\.svg$/i, '').slice(0, 40), s:r.s, vb:r.vb });
      } catch (e) { err = e.message || 'Nie udało się wczytać SVG'; }
    }
    if (added.length && myIconsSave([...added, ...list])) {
      const els = elements.filter(e => ids.includes(e.id) && e.type === 'icon');
      if (added.length === 1 && els.length) { els.forEach(e => useMyIcon(e, added[0])); commit(); }
      refresh(); if (!err) toast(simple ? 'Dodano ikonę, ale teksty, obrazy i maski z pliku zostały pominięte' : 'Dodano do „Moich ikon”');
    }
    if (err) toast(err);
  });
  inp.click();
}
function iconFilter() {
  const s = $('#icon-search'); if (!s) return;
  const q = s.value.trim().toLowerCase(); let n = 0;
  // wyszukiwanie obejmuje wszystkie kategorie, żeby wybrana wcześniej kategoria nie ukrywała wyników
  $$('#icon-grid [data-n]').forEach(b => { const ok = q ? b.dataset.n.includes(q) : !iconCat || b.dataset.cat === iconCat; b.classList.toggle('hidden', !ok); if (ok) n++; });
  $('#icon-none').classList.toggle('hidden', n > 0);
}
function iconPicker(e, F) {
  const my = isMyIcon(e), libBtn = (k, n, extra = '') => `<button class="ib !h-8 !w-full ${!my && e.iconName === k ? 'on' : ''}${extra}" data-act="iconset:${k}" data-cat="${ICON_CAT[k]}" data-n="${esc((k + ' ' + n + ' ' + PB.i18n.t(n)).toLowerCase())}" title="${esc(n)}">${ic(k, 'w-5 h-5')}</button>`;
  const lib = ICONLIB.map(([k, n]) => libBtn(k, n, iconCat && String(ICON_CAT[k]) !== iconCat ? ' hidden' : '')).join('');
  const NAMES = Object.fromEntries(ICONLIB), rec = recentIcons(), mine = myIcons(), box = 'grid grid-cols-6 gap-1 rounded-md border border-ink-700 bg-ink-950 p-1.5';
  const emo = EMOJI.map(m => `<button class="ib !h-8 !w-full !text-base" data-act="emoji:${m}" title="Emoji">${m}</button>`).join('');
  return `<div class="fld"><span class="lbl">Styl tła ikony</span><div class="grid grid-cols-3 gap-1.5"><button class="btn !px-1 !text-[11px]" data-act="iconstyle:plain" title="Tylko ikona (przezroczyste tło)">Sama ikona</button><button class="btn !px-1 !text-[11px]" data-act="iconstyle:circle" title="Ikona w kółku z tłem">Kółko</button><button class="btn !px-1 !text-[11px]" data-act="iconstyle:square" title="Ikona w zaokrąglonym kwadracie">Kwadrat</button></div></div>
    ${rec.length ? `<div class="fld"><span class="lbl">Ostatnio używane</span><div id="icon-recent" class="${box}">${rec.map(k => libBtn(k, NAMES[k])).join('')}</div></div>` : ''}
    <div class="fld"><span class="lbl">Biblioteka ikon (${ICONLIB.length}) – kolor ikony = „Kolor tekstu”</span>
      <select class="field" id="icon-cat" aria-label="Kategoria ikon"><option value="">Wszystkie kategorie</option>${ICON_CATS.map(([n], i) => `<option value="${i}" ${iconCat === String(i) ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <input class="field" id="icon-search" placeholder="Szukaj ikony (np. dom, kosz, wykres)…" autocomplete="off">
      <div id="icon-grid" class="grid max-h-64 grid-cols-6 gap-1 overflow-y-auto rounded-md border border-ink-700 bg-ink-950 p-1.5">${lib}<p id="icon-none" class="col-span-6 hidden py-2 text-center text-[11px] text-ink-500">Brak pasujących ikon</p></div></div>
    <div class="fld"><span class="lbl">Moje ikony</span>
      ${mine.length ? `<div id="icon-mine" class="${box} max-h-44 overflow-y-auto">${mine.map(m => `<div class="relative"><button class="ib !h-9 !w-full ${my && e.iconSvg === m.s ? 'on' : ''}" data-act="iconmy:${esc(m.id)}" title="${esc(m.n)}"><svg class="h-6 w-6" viewBox="${m.vb}" fill="none" aria-hidden="true">${m.s}</svg></button><button class="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-ink-700 text-ink-200 hover:bg-red-600 hover:text-white" data-act="icondel:${esc(m.id)}" title="Usuń z moich ikon" aria-label="Usuń z moich ikon">${ic('x', 'w-2.5 h-2.5')}</button></div>`).join('')}</div>` : ''}
      <button class="btn" data-act="iconadd" title="Ikona w jednym kolorze przyjmuje „Kolor tekstu”, wielokolorowa zachowuje własne kolory">${ic('plus')} Dodaj z pliku SVG</button></div>
    ${e.iconName ? F.num('Grubość linii ikony', 'iconStroke', e.iconStroke || 1.8, { min:.5, max:20, step:.1 }) + F.check('Wypełnij ikonę kolorem', 'iconFillOn', e.iconFillOn) + (e.iconFillOn ? F.color('Kolor wypełnienia ikony', 'iconFill', iconFillOf(e)) : '') : ''}
    <div class="fld"><span class="lbl">Emoji (zamiast ikony)</span><div class="grid max-h-28 grid-cols-8 gap-1 overflow-y-auto rounded-md border border-ink-700 bg-ink-950 p-1.5">${emo}</div></div>
    ${e.iconName || my ? '' : F.text('Symbol tekstowy', 'label', e.label)}`;
}
const iconFillOf = el => /^#[0-9a-f]{3,8}$/i.test(el.iconFill || '') ? el.iconFill : '#bfdbfe';
const textOnly = (el, F) => F.text('Tekst', 'label', el.label);

PB.register('heading', {
  name:'Nagłówek', pl:'Nagłówek (duży tytuł)', icon:'text', group:'Tekst i media',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:280, h:40,  label:'Nagłówek sekcji', fontSize:22, fontWeight:'700', textColor:'#111827', level:'h2' },
  render(el, c) { const { attrs, common, T, frame, flex, lab, labg } = c;
    {
      const tag = /^h[1-6]$/.test(el.level) ? el.level : 'h2';
      return `<${tag}${attrs} style="${common}${flex}${T}${frame}padding:2px 6px;overflow:hidden;">${labg}</${tag}>`;
    }
  },
  inspector: (el, F) => variantPicker(el) + textOnly(el, F)
});

const renderText = (el, c) => { const { attrs, common, T, frame, flex, lab, labg, exp, live } = c;
  {
      const mine = el.type === 'icon' && isMyIcon(el);
      if (mine || (el.type === 'icon' && el.iconName && ICON[el.iconName]))
        return `<div${attrs} data-icon="${esc(mine ? 'custom' : el.iconName)}" style="${common}${flex}${T}${frame}justify-content:center;padding:${+((+el.w || 0) * .06).toFixed(1)}px;overflow:hidden;">${mine ? `<svg viewBox="${el.iconVb}" fill="none"` : `<svg viewBox="0 0 24 24" fill="${el.iconFillOn ? iconFillOf(el) : 'none'}" stroke="currentColor" stroke-width="${+el.iconStroke || 1.8}" stroke-linecap="round" stroke-linejoin="round"`} style="width:100%;height:100%;display:block">${mine ? el.iconSvg : ICON[el.iconName]}</svg></div>`;
      if (el.type === 'text') {   // znaczniki semantyczne: p, blockquote, ul/ol + li, hipertekst
        const tg = ['p', 'blockquote', 'ul', 'ol'].includes(el.tag) ? el.tag : 'div';
        if (tg === 'ul' || tg === 'ol') {
          const items = String(el.label).split('\n').filter(s => s.trim());
          const ls = tg === 'ol' ? 'decimal' : el.marker === 'check' ? "'✔  '" : 'disc';   // apostrofy, bo napis trafia do atrybutu style="…"
          return `<${tg}${attrs} style="${common}${T}${frame}display:block;margin:0;padding:2px 6px 2px 1.7em;overflow:hidden;list-style:${ls};">${items.map(s => `<li>${esc(s)}</li>`).join('')}</${tg}>`;
        }
        const ex = (tg === 'blockquote' ? 'margin:0;border-left:4px solid #94a3b8;' : 'margin:0;') + (el.rich ? 'display:block;' : 'white-space:pre-wrap;');
        return `<${tg}${attrs} style="${common}${el.rich ? '' : flex}${T}${frame}${ex}padding:2px 6px;overflow:hidden;">${el.rich ? cleanHtml(el.label, exp || live ? 'exp' : 'edit') : labg}</${tg}>`;
      }
      return `<div${attrs} style="${common}${flex}${T}${frame}padding:2px 6px;overflow:hidden;white-space:pre-wrap;">${labg}</div>`;
}
};
PB.register('text', {
  name:'Tekst', pl:'Tekst / etykieta', icon:'text', group:'Tekst i media',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:140, h:28,  label:'Etykieta:' },
  render: renderText,
  inspector(e, F) {
    const list = e.tag === 'ul' || e.tag === 'ol';
    let content = variantPicker(e);
    content += F.select('Znacznik HTML', 'tag', e.tag || 'div', [['div','Blok (div)'],['p','Akapit (p)'],['blockquote','Cytat (blockquote)'],['ul','Lista punktowana (ul)'],['ol','Lista numerowana (ol)']]);
    if (e.tag === 'ul') content += F.select('Znacznik listy', 'marker', e.marker || 'disc', [['disc','Kropki'],['check','Ikony ✔']]);
    content += F.area(list ? 'Pozycje listy (każda w osobnej linii)' : e.rich ? 'Treść (hipertekst: b, i, u, a, span…)' : 'Tekst', 'label', e.label, { rows:list || e.rich ? 4 : 2 });
    if (e.rich) content += '<p class="text-[10px] leading-snug text-ink-500">Dwuklik na płótnie = edycja z formatowaniem (Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+K = link; przyciski na pasku nad tekstem).</p>';
    return content;
  }
});
PB.register('icon', {
  name:'Ikona', pl:'Ikona / symbol', icon:'star', group:'Tekst i media',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:44,  h:44,  label:'⚙', iconName:'settings', iconStroke:1.8, fontSize:26, textAlign:'center' },
  render: renderText,
  inspector: (e, F) => iconPicker(e, F),
  acts:['iconset', 'emoji', 'iconstyle', 'iconmy', 'iconadd', 'icondel'],
  onAction(els, k, p) {
    if (k === 'iconadd') { addMyIcons(); return false; }
    if (k === 'icondel') { myIconsSave(myIcons().filter(i => i.id !== p)); renderInspector(); toast('Usunięto z moich ikon (elementy w panelu zostają)'); return false; }
    const g = $('#icon-grid'), y = g ? g.scrollTop : 0; setTimeout(() => { const n = $('#icon-grid'); if (n) n.scrollTop = y; }, 0);   // po odświeżeniu inspektora lista zostaje w tym samym miejscu
    if (k === 'iconset') { recentIconAdd(p); els.forEach(x => { x.iconName = p; delete x.iconSvg; delete x.iconVb; }); }
    else if (k === 'iconmy') { const i = myIcons().find(m => m.id === p); if (!i) return false; els.forEach(x => useMyIcon(x, i)); }
    else if (k === 'emoji') els.forEach(x => { x.iconName = ''; x.label = p; delete x.iconSvg; delete x.iconVb; });
    else if (k === 'iconstyle') els.forEach(x => {
      const S = { plain:{ bgColor:'transparent', radius:0, borderWidth:0 }, circle:{ bgColor:'#2563eb', textColor:'#ffffff', radius:999, borderWidth:0 }, square:{ bgColor:'#dbeafe', textColor:'#1d4ed8', radius:10, borderWidth:0 } }[p];
      if (S) Object.assign(x, S);
    });
  }
});

PB.register('button', {
  name:'Przycisk', pl:'Przycisk', group:'Przyciski i status',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:120, h:36,  label:'Przycisk', bgColor:'#2563eb', textColor:'#ffffff', fontWeight:'600', textAlign:'center', radius:6 },
  render(el, c) { const { attrs, common, T, frame, flex, lab, labg, ti, live, exp } = c;
    {
      /* akcja „wyślij formularz”: w eksporcie dane trafiają pod adres odbiorcy lub do wiadomości e-mail, w Podglądzie jest tylko komunikat */
      const act = ['post', 'json', 'mailto', 'csv', 'reset'].includes(el.action) ? el.action : '', csv = act === 'csv';
      const actA = !act ? '' : act === 'reset' ? (exp ? ` data-pbact="reset"${el.allCards ? ' data-pball' : ''}` : live ? ' data-pbreset="1"' : '') : exp ? ` data-pbact="${act}"${el.allCards ? ' data-pball' : ''} data-pburl="${esc(String(el.actionUrl || '').trim())}" data-pbsubj="${esc(el.actionSubject || panel.title || '')}" data-pbok="${esc(el.okMsg || pxt(csv ? 'saved' : 'ok'))}" data-pberr="${esc(el.errMsg || pxt('err'))}"${csv ? ` data-pbsep="${(1.1).toLocaleString(panelLoc()).includes(',') ? ';' : ','}" data-pbyn="${esc(pxt('yn'))}"` : ''}${act !== 'mailto' && (el.afterSend === 'reset' || (el.afterSend === 'redirect' && !csv)) ? ` data-pbafter="${el.afterSend}" data-pbafterurl="${esc(String(el.afterUrl || '').trim())}"` : ''}` : live ? ` data-pbdemo="${act}"` : '';
      const goA = el.action === 'card' && (exp || live) && !c.o.snap && !c.o.seal && el.goTo !== '' ? ` data-pbgo="${esc(el.goTo || 'next')}"` : '';
      const to = !visAct(el) || !(live || exp) || c.o.snap || c.o.seal ? '' : el.action === 'tab' ? (tabRef(el.actTo) ? tabRef(el.actTo).T.id + ':' + tabRef(el.actTo).n : '') : visIds(el.actTo).join(' ');
      return `<button type="button"${attrs}${actA}${goA}${to ? ` data-pbvis="${el.action}" data-pbto="${esc(to)}"` : ''}${ti} ${live ? `onclick="this.animate([{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:150})"` : ''} style="${common}${flex}${T}${frame}padding:0 10px;cursor:pointer;">${labg}</button>`;
}
  },
  inspector: (e, F) => textOnly(e, F) +
    F.select('Po kliknięciu', 'action', e.action || '', [['', 'Nic – tylko wygląd'], ['toggle', 'Pokaż lub ukryj element'], ['show', 'Pokaż element / otwórz okno'], ['hide', 'Ukryj element / zamknij okno'], ['tab', 'Przejdź do zakładki'], ['card', 'Przejdź do karty'], ['post', 'Wyślij pola formularza (POST)'], ['json', 'Wyślij pola jako JSON (POST)'], ['mailto', 'Otwórz wiadomość e-mail'], ['csv', 'Zapisz odpowiedzi do pliku (CSV)'], ['reset', 'Wyczyść pola formularza']]) +
    (e.action === 'reset' ? '<p class="text-[10px] leading-snug text-ink-500">Przywraca wszystkim polom tego panelu wartości początkowe i usuwa dane zapamiętane w przeglądarce.</p>' : '') +
    visBtnFields(e, F) + goFields(e, F) +
    (['post', 'json', 'mailto', 'csv', 'reset'].includes(e.action) && (tabs.length > 1 || e.allCards) ? F.check('Obejmij pola ze wszystkich kart (strona z menu)', 'allCards', e.allCards) : '') +
    (e.action !== 'csv' ? '' :
      F.text('Nazwa pliku', 'actionSubject', e.actionSubject, { ph: panel.title }) + F.text('Komunikat po zapisaniu', 'okMsg', e.okMsg, { ph: pxt('saved') }) +
      F.select('Po zapisaniu', 'afterSend', e.afterSend === 'reset' ? 'reset' : '', [['', 'Tylko komunikat'], ['reset', 'Komunikat i wyczyszczenie pól']]) +
      '<p class="text-[10px] leading-snug text-ink-500">Osoba wypełniająca formularz dostaje plik CSV (do Excela) na swój komputer – nic nie jest wysyłane. Kolumna = „Identyfikator” pola, każde kliknięcie = nowy plik z datą i godziną w nazwie. Lista zapisuje nazwę wybranej opcji, podpis znak ✓, a hasła są pomijane. Pliki od wielu osób połączysz przyciskiem „Wczytaj CSV” we właściwościach tabeli lub wykresu: wskaż kilka plików naraz. Działa w wyeksportowanym HTML, nie w Podglądzie.</p>') +
    (!['post', 'json', 'mailto'].includes(e.action) ? '' :
      F.text(e.action === 'mailto' ? 'Adres e-mail odbiorcy' : 'Adres odbiorcy (https://…)', 'actionUrl', e.actionUrl, { ph: e.action === 'mailto' ? 'kontakt@twojadomena.pl' : 'https://formspree.io/f/…' }) +
      (e.action === 'mailto' ? F.text('Temat wiadomości', 'actionSubject', e.actionSubject, { ph: panel.title }) :
        F.text('Komunikat po wysłaniu', 'okMsg', e.okMsg, { ph: pxt('ok') }) + F.text('Komunikat o błędzie', 'errMsg', e.errMsg, { ph: pxt('err') }) +
          F.select('Po udanej wysyłce', 'afterSend', e.afterSend || '', [['', 'Tylko komunikat'], ['reset', 'Komunikat i wyczyszczenie pól'], ['redirect', 'Przejście na inną stronę']]) +
          F.check('Ochrona przed spamem (ukryte pole-pułapka dla botów)', 'honeypot', e.honeypot !== false) +
          (e.afterSend === 'redirect' ? F.text('Adres strony „Dziękujemy”', 'afterUrl', e.afterUrl, { ph: 'https://twojadomena.pl/dziekujemy' }) : '')) +
      '<p class="text-[10px] leading-snug text-ink-500">Przycisk wysyła wartości pól tego panelu (nazwa = „Identyfikator” elementu). Działa w wyeksportowanym HTML (plik, fragment, iframe); w trybie „Podgląd” nic nie jest wysyłane.</p>' +
      '<details class="mt-1 rounded-md border border-ink-700 bg-ink-800 px-2 py-1.5 text-[11px] leading-snug text-ink-300"><summary class="cursor-pointer font-semibold text-ink-100">Jak to uruchomić – krok po kroku</summary>' +
        '<ol class="mt-1.5 list-decimal space-y-1 pl-4"><li>Załóż darmowy formularz w usłudze, np. Formspree, Getform lub Netlify Forms, i skopiuj jego adres (np. https://formspree.io/f/abcd1234).</li>' +
        '<li>Wklej ten adres w polu „Adres odbiorcy”. Tryb „Wyślij pola formularza (POST)” pasuje do większości usług, „JSON” do własnego serwera.</li>' +
        '<li>Zaznacz pola, które mają zostać wysłane, i nadaj im czytelne „Identyfikatory” – to nazwy pól w wiadomości.</li>' +
        '<li>Wyeksportuj panel („Zapisz” → HTML) i otwórz go z serwera lub strony WWW. Wysyłka nie działa w trybie „Podgląd”.</li>' +
        '<li>Wypełnij formularz i kliknij przycisk – pierwsza wiadomość zwykle wymaga potwierdzenia adresu w panelu usługi.</li></ol>' +
        '<p class="mt-1.5 text-ink-400">Bez konta możesz wybrać „Otwórz wiadomość e-mail” – otworzy się program pocztowy z gotową treścią. Własny serwer musi zezwalać na CORS.</p></details>'),
  acts:['visoff'],
  onAction(els) { const L = visIds(els[0].actTo).map(byId), off = !L.every(x => x.startOff); L.forEach(x => { if (off) x.startOff = true; else delete x.startOff; }); return !!L.length; }
});
document.addEventListener('click', e => { if (ui.live && e.target.closest && e.target.closest('#board [data-pbreset]')) renderBoard(); });
document.addEventListener('click', e => { const b = ui.live && e.target.closest && e.target.closest('[data-pbdemo]'); if (b) toast(b.dataset.pbdemo === 'csv' ? 'Podgląd: plik z odpowiedziami zapisze dopiero wyeksportowana strona' : 'Podgląd: formularz nie jest wysyłany – dane wyśle dopiero wyeksportowany plik'); });
PB.register('input', {
  name:'Pole', pl:'Pole tekstowe / liczbowe', group:'Pola formularza',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:160, h:34,  label:'', placeholder:'Wpisz wartość', inputType:'text', bgColor:'#ffffff', borderWidth:1, radius:6 },
  render(el, c) { const { attrs, common, T, frame, ti } = c;
    {
      const t = ['text','number','password','email','tel','date'].includes(el.inputType) ? el.inputType : 'text';
      return `<input${attrs}${ti} type="${t}" value="${esc(el.label)}" placeholder="${esc(el.placeholder)}" style="${common}${T}${frame}padding:0 8px;">`;
    }
  },
  inspector: (e, F) => F.text('Wartość początkowa', 'label', e.label) +
    F.select('Typ pola', 'inputType', e.inputType, [['text','Tekst'],['number','Liczba'],['password','Hasło'],['email','E-mail'],['tel','Telefon'],['date','Data']]) +
    F.text('Podpowiedź (placeholder)', 'placeholder', e.placeholder)
});
PB.register('textarea', {
  name:'Duże pole', pl:'Duże pole tekstowe', group:'Pola formularza',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:240, h:84,  label:'', placeholder:'Wpisz dłuższy opis…', bgColor:'#ffffff', borderWidth:1, radius:6 },
  render(el, c) { const { attrs, common, T, frame, ti, lab } = c;
    {
      return `<textarea${attrs}${ti} placeholder="${esc(el.placeholder)}" style="${common}${T}${frame}padding:6px 8px;resize:none;">${lab}</textarea>`;
}
  },
  inspector: (e, F) => F.area('Wartość początkowa', 'label', e.label, { rows:2 }) + F.text('Podpowiedź (placeholder)', 'placeholder', e.placeholder)
});
PB.register('select', {
  name:'Lista', pl:'Lista rozwijana', group:'Pola formularza',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:170, h:34,  label:'Opcja 1, Opcja 2, Opcja 3', bgColor:'#ffffff', borderWidth:1, radius:6 },
  render(el, c) { const { attrs, common, T, frame, ti } = c;
    {
      const opts = fxOptions(el.label).map(x => `<option${x.v !== x.t ? ` value="${esc(x.v)}"` : ''}>${esc(x.t)}</option>`).join('');   // „Nazwa=cena” → wartość liczbowa dla formuł
      return `<select${attrs}${ti} style="${common}${T}${frame}padding:0 6px;">${opts}</select>`;
    }
  },
  inspector: (e, F) => F.text('Opcje (po przecinku; „Nazwa=cena” dla formuł)', 'label', e.label)
});
const renderCheck = (el, c) => { const { common, T, flex, lab, ti, exp, ac } = c;
  {
      const radio = el.type === 'radio';
      const idA = (exp ? ` id="${esc(el.aiId)}"` : '') + (exp || c.live ? ` data-pbid="${esc(el.aiId)}"` : '') + pbTypeAttr(el, exp);
      const wrapAttrs = exp ? '' : ' class="ctl"';
      return `<label${wrapAttrs} style="${common}${flex}gap:8px;${T}cursor:pointer;padding:0 4px;"><input${idA}${ti} type="${radio ? 'radio' : 'checkbox'}"${radio ? ` name="${esc(el.group || 'grupa1')}"` : ''} ${el.checked ? 'checked' : ''} style="width:16px;height:16px;margin:0;flex:none;accent-color:${ac};"${exp && el.aiNote ? ` data-role="${esc(el.aiNote)}"` : ''}><span>${lab}</span></label>`;
    }
};
PB.register('checkbox', {
  name:'Checkbox', pl:'Checkbox', group:'Pola formularza',
  caps:{ text:1, accent:1, editable:true, linkable:1 },
  defaults: { w:170, h:28,  label:'Zaznacz opcję', checked:true },
  render: renderCheck,
  inspector: (e, F) => textOnly(e, F) + F.check('Zaznaczone / włączone na starcie', 'checked', e.checked)
});
PB.register('radio', {
  name:'Radio', pl:'Przycisk opcji (radio)', group:'Pola formularza',
  caps:{ text:1, accent:1, editable:true, linkable:1 },
  defaults: { w:170, h:28,  label:'Wybierz opcję', checked:false, group:'grupa1' },
  render: renderCheck,
  inspector: (e, F) => textOnly(e, F) + F.check('Zaznaczone / włączone na starcie', 'checked', e.checked) + F.text('Grupa (name)', 'group', e.group)
});
PB.register('switch', {
  name:'Przełącznik', pl:'Przełącznik (switch)', group:'Pola formularza',
  caps:{ text:1, accent:1, editable:true, linkable:1 },
  defaults: { w:170, h:28,  label:'Włączone', checked:true },
  render(el, c) { const { common, T, flex, lab, ti, exp, ac } = c;
    {
      const idA = (exp ? ` id="${esc(el.aiId)}"` : '') + (exp || c.live ? ` data-pbid="${esc(el.aiId)}"` : '') + pbTypeAttr(el, exp);
      const wrapAttrs = exp ? '' : ' class="ctl"';
      const on = el.checked;
      return `<label${wrapAttrs} style="${common}${flex}gap:10px;${T}cursor:pointer;padding:0 4px;"><span style="position:relative;display:inline-block;flex:none;width:38px;height:22px;">` +
        `<input${idA}${ti} type="checkbox" ${on ? 'checked' : ''} onchange="var t=this.nextElementSibling;t.style.background=this.checked?'${ac}':'#cbd5e1';t.firstElementChild.style.left=this.checked?'18px':'2px'" style="position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;z-index:1;"${exp && el.aiNote ? ` data-role="${esc(el.aiNote)}"` : ''}>` +
        `<span style="position:absolute;inset:0;border-radius:11px;background:${on ? ac : '#cbd5e1'};transition:.15s;"><span style="position:absolute;top:2px;left:${on ? 18 : 2}px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:.15s;"></span></span></span><span>${lab}</span></label>`;
    }
  },
  inspector: (e, F) => textOnly(e, F) + F.check('Zaznaczone / włączone na starcie', 'checked', e.checked)
});
PB.register('slider', {
  name:'Suwak', pl:'Suwak', group:'Pola formularza',
  caps:{ accent:1, editable:false, linkable:1 },
  defaults: { w:180, h:28,  min:0, max:100, value:50 },
  render(el, c) { const { attrs, common, ti, ac } = c;
    {
      return `<input${attrs}${ti} type="range" min="${+el.min || 0}" max="${el.max ?? 100}" value="${+el.value || 0}" style="${common}accent-color:${ac};">`;
}
  },
  inspector: (e, F) => `<div class="grid grid-cols-3 gap-2">${F.num('Min', 'min', e.min)}${F.num('Wartość', 'value', e.value)}${F.num('Max', 'max', e.max)}</div>`
});
PB.register('html', {
  name:'HTML', pl:'Wstawka kodu HTML', group:'Tekst i media',
  caps:{ editable:false, linkable:1 },
  defaults: { w:260, h:120, code:'<div style="padding:12px;font-family:Segoe UI,Arial,sans-serif">\n  <b>Własny kod HTML</b>\n  <p style="margin:6px 0">Edytuj kod w panelu po prawej.</p>\n  <button onclick="this.textContent=\'Działa!\'">Kliknij</button>\n</div>' },
  render(el, c) { const { attrs, common, o, exp, live } = c;
    {
      const code = String(el.code || '');
      if (o.snap) {   // wersja do PNG / SVG: bez skryptów i ramek
        const d = new DOMParser().parseFromString(code, 'text/html');
        d.querySelectorAll('script,iframe,object,embed,link').forEach(n => n.remove());
        d.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name)) n.removeAttribute(a.name); }));
        return `<div${attrs} style="${common}overflow:hidden;font-family:'Segoe UI',Arial,sans-serif;font-size:14px;color:#1f2937;">${d.head.innerHTML}${d.body.innerHTML}</div>`;
      }
      const doc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0}body{font-family:'Segoe UI',Arial,sans-serif;font-size:14px;color:#1f2937}</style></head><body>${code}</body></html>`;
      return `<iframe${attrs} sandbox="${exp || live ? 'allow-scripts allow-forms allow-popups' : ''}" srcdoc="${esc(doc)}" style="${common}border:0;background:transparent;color-scheme:light;"></iframe>`;
    }
  },
  inspector: (e, F) => `<label class="fld"><span class="lbl">Kod HTML (może zawierać CSS i JavaScript)</span><textarea class="field select-text font-mono !text-[11px]" rows="12" spellcheck="false" data-prop="code">${esc(e.code)}</textarea></label><p class="text-[10px] leading-snug text-ink-500">Na płótnie kod jest tylko podglądem (bez skryptów). Skrypty działają w trybie „Podgląd” i w wyeksportowanym pliku. Kod działa w izolowanej ramce, więc jego style nie wpływają na resztę panelu.</p>`
});
PB.register('date', {
  name:'Data', pl:'Pole daty (wybór z kalendarza)', group:'Pola formularza',
  caps:{ text:1, frame:1, editable:false, linkable:1 },
  defaults: { w:160, h:34,  value:'', bgColor:'#ffffff', borderWidth:1, radius:6 },
  render(el, c) { const { attrs, common, T, frame, ti, sc } = c;
    {
      return `<input${attrs}${ti} type="date" value="${/^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : ''}" style="${common}${T}${frame}padding:0 ${Math.round(8 * sc)}px;">`;
}
  },
  inspector: (e, F) => `<label class="fld"><span class="lbl">Data</span><input class="field" type="date" data-prop="value" value="${esc(e.value)}"></label>` +
    F.check('Skaluj tekst razem z rozmiarem elementu', 'autoScale', e.autoScale !== false) +
    '<p class="text-[10px] leading-snug text-ink-500">Rozmiar czcionki w sekcji „Czcionka i tekst” jest wtedy bazowy (dla rozmiaru 150 × 34 px).</p>'
});
PB.register('time', {
  name:'Godzina', pl:'Pole godziny (wybór godziny i minut)', group:'Pola formularza',
  caps:{ text:1, frame:1, editable:false, linkable:1 },
  defaults: { w:160, h:34,  value:'', bgColor:'#ffffff', borderWidth:1, radius:6 },
  render(el, c) { const { attrs, common, T, frame, ti, sc } = c;
    return `<input${attrs}${ti} type="time" value="${/^\d{2}:\d{2}$/.test(el.value) ? el.value : ''}" style="${common}${T}${frame}padding:0 ${Math.round(8 * sc)}px;">`;
  },
  inspector: (e, F) => `<label class="fld"><span class="lbl">Godzina</span><input class="field" type="time" data-prop="value" value="${esc(e.value)}"></label>` +
    F.check('Skaluj tekst razem z rozmiarem elementu', 'autoScale', e.autoScale !== false)
});
PB.register('progress', {
  name:'Postęp', pl:'Pasek postępu', group:'Przyciski i status',
  caps:{ frame:1, accent:1, editable:false, linkable:1 },
  defaults: { w:200, h:12,  min:0, max:100, value:60, bgColor:'#e5e7eb', radius:6 },
  render(el, c) { const { attrs, common, frame, ac } = c;
    {
      const min = +el.min || 0, max = +el.max || 100, pct = clamp(((+el.value || 0) - min) / ((max - min) || 1) * 100, 0, 100);
      return `<div${attrs} role="progressbar" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${+el.value || 0}" style="${common}${frame}overflow:hidden;"><div style="width:${pct}%;height:100%;background:${ac};"></div></div>`;
    }
  },
  inspector: (e, F) => `<div class="grid grid-cols-3 gap-2">${F.num('Min', 'min', e.min)}${F.num('Wartość', 'value', e.value)}${F.num('Max', 'max', e.max)}</div>`
});
PB.register('image', {
  name:'Obrazek', pl:'Obrazek / logo', group:'Tekst i media',
  caps:{ frame:1, editable:true, linkable:1 },
  defaults: { w:160, h:100, src:'', fit:'cover', bgColor:'#e5e7eb', textColor:'#6b7280', borderWidth:1, borderColor:'#cbd5e1', radius:8 },
  render(el, c) { const { attrs, common, frame, flex, o, pos, exp } = c;
    {
      const src = imgSrc(el, exp);
      if (src && (el.cw < 1 || el.ch < 1)) {
        const cw = +el.cw || 1, ch = +el.ch || 1, cx = +el.cx || 0, cy = +el.cy || 0, rel = /position/.test(pos) ? '' : 'position:relative;';
        return `<div${attrs} style="${common}${rel}${frame}${clipCss(el)}overflow:hidden;"><img src="${esc(src)}" alt="${esc(el.ariaLabel || el.aiId)}" style="position:absolute;max-width:none;display:block;left:${-cx / cw * 100}%;top:${-cy / ch * 100}%;width:${100 / cw}%;height:${100 / ch}%;"></div>`;
      }
      if (src) return `<img${attrs} src="${esc(src)}" alt="${esc(el.ariaLabel || el.aiId)}" style="${common}${frame}${clipCss(el)}object-fit:${['cover','contain','fill'].includes(el.fit) ? el.fit : 'cover'};">`;
      return `<div${attrs} style="${common}${flex}justify-content:center;gap:6px;${frame}${clipCss(el)}color:${safeColor(el.textColor, '#6b7280')};font:12px 'Segoe UI',sans-serif;">` +
        `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON.image}</svg>Obrazek</div>`;
    }
  },
  inspector: (e, F) => (String(e.src).startsWith('pbimg:')
        ? `<p class="text-[11px] leading-snug text-ink-400">Osadzony obraz${e.nw ? ` (${e.nw} × ${e.nh} px)` : ''} – zapisany w projekcie.</p>`
        : F.text('Adres obrazka (URL)', 'src', e.src, { ph:'https://…' })) +
      `<div class="grid grid-cols-2 gap-2"><button class="btn" data-act="img:crop">${ic('crop')} Przytnij obraz</button><button class="btn" data-act="img:uncrop">Resetuj przycięcie</button><button class="btn col-span-2" data-act="img:pick">${ic('upload')} Zmień obraz…</button><button class="btn col-span-2" data-act="img:avatar" title="Kwadrat z wycentrowanym kadrem i pełnym zaokrągleniem – idealne zdjęcie profilowe (CV)">Koło (Awatar)</button><button class="btn" data-act="img:fitpanel" title="Ustaw rozmiar panelu równy rozmiarowi obrazu">Dopasuj panel</button><button class="btn" data-act="img:ratio" title="Przywróć proporcje oryginału">Proporcje</button><button class="btn" data-act="img:orig">Oryginalny rozm.</button></div>` +
      `<div class="grid grid-cols-2 items-end gap-2">${F.num('Tolerancja tła (%)', 'rmbgTol', ui.rmbgTol ?? 20, { scope:'ui', min:0, max:100 })}<button class="btn" data-act="img:rmbg" title="Zamienia jednolite tło (kolor z narożników, np. biały) na przezroczystość">Usuń tło</button></div>` +
      F.select('Dopasowanie obrazu', 'fit', e.fit, [['cover','Wypełnij (przytnij)'],['contain','Zmieść całość'],['fill','Rozciągnij']]) + F.select('Przytnij do kształtu', 'clip', e.clip || '', CLIP_LIST)
});
PB.register('box', {
  name:'Kontener', pl:'Kontener / ramka', group:'Układ i okna',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:260, h:150, bgColor:'#f3f4f6', borderWidth:1, borderColor:'#d1d5db', radius:8 },
  render(el, c) { const { attrs, common, T, frame, lab, o } = c;
    {
      const fl = frameFlow(el, el.w, el.h, +el.borderWidth || 0, o);
      const rel = fl && !/position:/.test(common) ? 'position:relative;' : '';   // w edytorze kontener nie jest pozycjonowany – nakładka animacji liczy się wtedy od niego, nie od opakowania
      return `<div${attrs} style="${common}${rel}${T}${frame}display:flex;align-items:${el.vMid ? 'center' : 'flex-start'};padding:8px;white-space:pre-wrap;">${lab}${fl ? `<svg width="${el.w}" height="${el.h}" viewBox="0 0 ${el.w} ${el.h}" style="position:absolute;left:-${+el.borderWidth || 0}px;top:-${+el.borderWidth || 0}px;overflow:visible;pointer-events:none" aria-hidden="true">${fl}</svg>` : ''}</div>`;
    }
  },
  inspector: (e, F) => F.area('Tekst', 'label', e.label, { rows:2 }) + F.check('Przesuwaj elementy wewnątrz razem z kontenerem', 'carry', e.carry),
  style: (e, F) => F.select('Styl ramki', 'borderStyle', e.borderStyle || 'solid', [['solid', 'Ciągła'], ['dashed', 'Przerywana'], ['dotted', 'Kropkowana']]) +
    F.check('Przekreślenie tekstu', 'strike', e.strike) + F.check('Przekreślenie X przez cały blok', 'cross', e.cross)
});
PB.register('divider', {
  name:'Separator', pl:'Linia / separator', group:'Układ i okna',
  caps:{ editable:false, linkable:1 },
  defaults: { w:240, h:12,  bgColor:'#d1d5db', thickness:2, radius:2 },
  render(el, c) { const { attrs, common, flex, bg } = c;
    {
      return `<div${attrs} role="separator" style="${common}${flex}"><div style="width:100%;height:${+el.thickness || 2}px;background:${bg};border-radius:${el.radius}px;"></div></div>`;
}
  },
  inspector: (e, F) => F.num('Grubość linii (px)', 'thickness', e.thickness, { min:1, max:400, fit:'h' })
});

/* Stemple – gotowe adnotacje do oznaczania zmian na zrzutach ekranu (zwykły „box”, tekst edytujesz po wstawieniu) */
const STAMPS = {
  del:  { name:'Usuń',     icon:'trash',  pl:'Stempel: usuń ten element (czerwony, przekreślony)', props:{ label:'USUŃ', bgColor:'#ef444440', borderColor:'#ef4444', borderWidth:2, borderStyle:'solid', textColor:'#b91c1c', strike:true, cross:true, aiNote:'Usuń ten element', w:150, h:44 } },
  plus: { name:'Dodaj',    icon:'plus',   pl:'Stempel: dodaj tutaj (zielona ciągła ramka)',          props:{ label:'+ DODAJ', bgColor:'#22c55e33', borderColor:'#16a34a', borderWidth:2, borderStyle:'solid', textColor:'#15803d', aiNote:'Dodaj tutaj', w:150, h:44 } },
  edit: { name:'Zmień',    icon:'pencil', pl:'Stempel: zmień ten element (pomarańczowa ramka)',      props:{ label:'ZMIEŃ: …', bgColor:'#f59e0b26', borderColor:'#f59e0b', borderWidth:2, borderStyle:'dashed', textColor:'#92400e', aiNote:'Zmień ten element', w:170, h:44 } },
  add:  { name:'Nowy',     icon:'plus',   pl:'Stempel: dodaj / zastąp nowym (zielona przerywana ramka)', props:{ label:'NOWY ELEMENT', bgColor:'#22c55e1f', borderColor:'#16a34a', borderWidth:2, borderStyle:'dashed', textColor:'#166534', aiNote:'Dodaj tutaj nowy element', w:180, h:48 } },
  move: { name:'Przenieś', icon:'cursor', pl:'Stempel: przenieś ten element (niebieska ramka)',      props:{ label:'PRZENIEŚ …', bgColor:'#3b82f61f', borderColor:'#2563eb', borderWidth:2, borderStyle:'dashed', textColor:'#1e40af', aiNote:'Przenieś ten element', w:170, h:44 } },
  note: { name:'Uwaga',    icon:'alert',  pl:'Stempel: uwaga / do ustalenia (fioletowy)',            props:{ label:'DO USTALENIA?', bgColor:'#a855f726', borderColor:'#9333ea', borderWidth:2, borderStyle:'solid', textColor:'#6b21a8', aiNote:'Uwaga: do ustalenia', w:170, h:44 } }
};
PB.registerStamps(STAMPS);

document.addEventListener('input', e => {
  if (e.target.id === 'icon-cat') { iconCat = e.target.value; $('#icon-search').value = ''; }
  else if (e.target.id !== 'icon-search') return;
  iconFilter();
});
