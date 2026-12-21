'use strict';
/* =====================================================================
   WIDGETY PODSTAWOWE: nagłówek, tekst, ikona, formularz, obraz, kontener, separator
   (+ stemple – gotowe „boxy” do oznaczania zmian na zrzutach)
   ===================================================================== */
function iconPicker(e) {
  const lib = ICONLIB.map(([k, n]) => `<button class="ib !h-8 !w-full ${e.iconName === k ? 'on' : ''}" data-act="iconset:${k}" data-n="${esc((k + ' ' + n + ' ' + PB.i18n.t(n)).toLowerCase())}" title="${esc(n)}">${ic(k, 'w-5 h-5')}</button>`).join('');
  const emo = EMOJI.map(m => `<button class="ib !h-8 !w-full !text-base" data-act="emoji:${m}" title="Emoji">${m}</button>`).join('');
  return `<div class="fld"><span class="lbl">Styl tła ikony</span><div class="grid grid-cols-3 gap-1.5"><button class="btn !px-1 !text-[11px]" data-act="iconstyle:plain" title="Tylko ikona (przezroczyste tło)">Sama ikona</button><button class="btn !px-1 !text-[11px]" data-act="iconstyle:circle" title="Ikona w kółku z tłem">Kółko</button><button class="btn !px-1 !text-[11px]" data-act="iconstyle:square" title="Ikona w zaokrąglonym kwadracie">Kwadrat</button></div></div>
    <div class="fld"><span class="lbl">Biblioteka ikon (${ICONLIB.length}) – kolor ikony = „Kolor tekstu”</span>
      <input class="field" id="icon-search" placeholder="Szukaj ikony (np. dom, kosz, wykres)…" autocomplete="off">
      <div id="icon-grid" class="grid max-h-64 grid-cols-6 gap-1 overflow-y-auto rounded-md border border-ink-700 bg-ink-950 p-1.5">${lib}</div></div>
    ${e.iconName ? F.num('Grubość linii ikony', 'iconStroke', e.iconStroke || 1.8, { min:.5, max:20, step:.1 }) : ''}
    <div class="fld"><span class="lbl">Emoji (zamiast ikony)</span><div class="grid max-h-28 grid-cols-8 gap-1 overflow-y-auto rounded-md border border-ink-700 bg-ink-950 p-1.5">${emo}</div></div>
    ${e.iconName ? '' : F.text('Symbol tekstowy', 'label', e.label)}`;
}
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
      if (el.type === 'icon' && el.iconName && ICON[el.iconName])
        return `<div${attrs} data-icon="${esc(el.iconName)}" style="${common}${flex}${T}${frame}justify-content:center;padding:${+((+el.w || 0) * .06).toFixed(1)}px;overflow:hidden;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${+el.iconStroke || 1.8}" stroke-linecap="round" stroke-linejoin="round" style="width:100%;height:100%;display:block">${ICON[el.iconName]}</svg></div>`;
      if (el.type === 'text') {   // znaczniki semantyczne: p, blockquote, ul/ol + li, hipertekst
        const tg = ['p', 'blockquote', 'ul', 'ol'].includes(el.tag) ? el.tag : 'div';
        if (tg === 'ul' || tg === 'ol') {
          const items = String(el.label).split('\n').filter(s => s.trim());
          const ls = tg === 'ol' ? 'decimal' : el.marker === 'check' ? '"✔  "' : 'disc';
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
  inspector: (e) => iconPicker(e),
  acts:['iconset', 'emoji', 'iconstyle'],
  onAction(els, k, p) {
    if (k === 'iconset') els.forEach(x => { x.iconName = p; });
    else if (k === 'emoji') els.forEach(x => { x.iconName = ''; x.label = p; });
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
      const act = ['post', 'json', 'mailto'].includes(el.action) ? el.action : '';
      const actA = !act ? '' : exp ? ` data-pbact="${act}" data-pburl="${esc(String(el.actionUrl || '').trim())}" data-pbsubj="${esc(el.actionSubject || panel.title || '')}" data-pbok="${esc(el.okMsg || pxt('ok'))}" data-pberr="${esc(el.errMsg || pxt('err'))}"${act !== 'mailto' && ['reset', 'redirect'].includes(el.afterSend) ? ` data-pbafter="${el.afterSend}" data-pbafterurl="${esc(String(el.afterUrl || '').trim())}"` : ''}` : live ? ' data-pbdemo="1"' : '';
      return `<button type="button"${attrs}${actA}${ti} ${live ? `onclick="this.animate([{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:150})"` : ''} style="${common}${flex}${T}${frame}padding:0 10px;cursor:pointer;">${labg}</button>`;
}
  },
  inspector: (e, F) => textOnly(e, F) +
    F.select('Po kliknięciu (wysyłka formularza)', 'action', e.action || '', [['', 'Nic – tylko wygląd'], ['post', 'Wyślij pola formularza (POST)'], ['json', 'Wyślij pola jako JSON (POST)'], ['mailto', 'Otwórz wiadomość e-mail']]) +
    (!e.action ? '' :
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
        '<p class="mt-1.5 text-ink-400">Bez konta możesz wybrać „Otwórz wiadomość e-mail” – otworzy się program pocztowy z gotową treścią. Własny serwer musi zezwalać na CORS.</p></details>')
});
document.addEventListener('click', e => { if (ui.live && e.target.closest && e.target.closest('[data-pbdemo]')) toast('Podgląd: formularz nie jest wysyłany – dane wyśle dopiero wyeksportowany plik'); });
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
  if (e.target.id !== 'icon-search') return;
  const q = e.target.value.trim().toLowerCase();
  $$('#icon-grid [data-n]').forEach(b => b.classList.toggle('hidden', !!q && !b.dataset.n.includes(q)));
});
