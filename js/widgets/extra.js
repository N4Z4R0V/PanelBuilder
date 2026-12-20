'use strict';
/* =====================================================================
   WIDGETY DODATKOWE: ocena (gwiazdki), wybór pliku, hasło, wyszukiwarka, kolor, zakres od–do,
   pasek kroków, postęp kołowy
   ===================================================================== */
const exIdA = (el, c) => (c.exp ? ` id="${esc(el.aiId)}"` : '') + (c.exp || c.live ? ` data-pbid="${esc(el.aiId)}"` : '') + pbTypeAttr(el, c.exp) + (c.exp && el.aiNote ? ` data-role="${esc(el.aiNote)}"` : '');
const exWrap = c => (c.exp ? '' : ' class="ctl"');
const exInteractive = c => c.live || (c.exp && !c.o.snap);
const exHex = (v, d) => { v = String(v || ''); return /^#[0-9a-f]{6}$/i.test(v) ? v : /^#[0-9a-f]{8}$/i.test(v) ? v.slice(0, 7) : d; };

/* ---- Ocena (gwiazdki) ---- */
PB.register('rating', {
  name:'Ocena', pl:'Ocena gwiazdkami (kliknięcie ustawia ocenę)', group:'Pola formularza',
  caps:{ accent:1, editable:false, linkable:1 },
  defaults: { w:160, h:32, max:5, value:3, accent:'#f59e0b' },
  render(el, c) { const { attrs, common, ac } = c;
    const n = clamp(Math.round(+el.max || 5), 1, 10), v = clamp(Math.round(+el.value || 0), 0, n), fs = Math.max(8, Math.round(Math.min(el.h * .8, el.w / n * .9)));
    const click = exInteractive(c);
    const on = click ? ` onclick="var p=this.parentNode,k=+this.dataset.v,i;p.setAttribute('data-value',k);for(i=0;i<p.children.length;i++)p.children[i].style.color=i<k?'${ac}':'#cbd5e1';p.dispatchEvent(new Event('change',{bubbles:true}))"` : '';
    let s = '';
    for (let i = 1; i <= n; i++) s += `<span data-v="${i}"${on} style="color:${i <= v ? ac : '#cbd5e1'};cursor:${click ? 'pointer' : 'default'};">★</span>`;
    return `<div${attrs} role="img" aria-label="Ocena ${v} z ${n}" data-value="${v}" style="${common}display:flex;align-items:center;gap:${Math.round(fs * .1)}px;font-size:${fs}px;line-height:1;user-select:none;">${s}</div>`;
  },
  inspector: (e, F) => `<div class="grid grid-cols-2 gap-2">${F.num('Ocena', 'value', e.value, { min:0, max:10 })}${F.num('Liczba gwiazdek', 'max', e.max, { min:1, max:10 })}</div>`
});

/* ---- Wybór pliku ---- */
PB.register('fileinput', {
  name:'Plik', pl:'Wybór pliku z dysku', group:'Pola formularza',
  caps:{ text:1, frame:1, accent:1, editable:true, linkable:0 },
  defaults: { w:240, h:36, label:'Wybierz plik…', bgColor:'#ffffff', borderWidth:1, radius:6, accent:'#2563eb' },
  render(el, c) { const { common, T, frame, flex, lab, ti, ac } = c;
    return `<label${exWrap(c)} style="${common}${flex}gap:10px;${T}${frame}padding:0 10px;cursor:pointer;overflow:hidden;">` +
      `<span style="flex:none;font-weight:600;color:${ac};white-space:nowrap;">${lab}</span>` +
      `<span style="min-width:0;opacity:.55;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(pxt('nofile'))}</span>` +
      `<input${exIdA(el, c)}${ti} type="file" onchange="this.previousElementSibling.textContent=this.files&&this.files[0]?this.files[0].name:'${esc(pxt('nofile'))}'" style="position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;"></label>`;
  },
  inspector: (e, F) => F.text('Tekst przycisku', 'label', e.label)
});

/* ---- Hasło (z podglądem) i Wyszukiwarka ---- */
const exSvg = d => `<svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="flex:none;opacity:.55">${d}</svg>`;
PB.register('password', {
  name:'Hasło', pl:'Pole hasła (z przyciskiem pokaż / ukryj)', group:'Pola formularza',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:200, h:34, label:'', placeholder:'Hasło', bgColor:'#ffffff', borderWidth:1, radius:6 },
  render(el, c) { const { common, T, frame, flex, ti } = c;
    const eye = ICON.eye;
    return `<div${exWrap(c)} style="${common}${flex}gap:6px;${T}${frame}padding:0 8px;">` +
      `<input${exIdA(el, c)}${ti} type="password" value="${esc(el.label)}" placeholder="${esc(el.placeholder)}" style="flex:1;min-width:0;height:100%;border:0;outline:0;background:transparent;color:inherit;font:inherit;padding:0;">` +
      `<span${exInteractive(c) ? ` onclick="var i=this.previousElementSibling;i.type=i.type==='password'?'text':'password'"` : ''} style="cursor:pointer;display:flex;" title="${esc(pxt('showhide'))}">${exSvg(eye)}</span></div>`;
  },
  inspector: (e, F) => F.text('Wartość początkowa', 'label', e.label) + F.text('Podpowiedź (placeholder)', 'placeholder', e.placeholder)
});
PB.register('search', {
  name:'Szukaj', pl:'Wyszukiwarka (pole z lupą)', group:'Pola formularza',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:220, h:36, label:'', placeholder:'Szukaj…', bgColor:'#ffffff', borderWidth:1, radius:18 },
  render(el, c) { const { common, T, frame, flex, ti } = c;
    return `<div${exWrap(c)} style="${common}${flex}gap:8px;${T}${frame}padding:0 12px;">${exSvg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>')}` +
      `<input${exIdA(el, c)}${ti} type="search" value="${esc(el.label)}" placeholder="${esc(el.placeholder)}" style="flex:1;min-width:0;height:100%;border:0;outline:0;background:transparent;color:inherit;font:inherit;padding:0;"></div>`;
  },
  inspector: (e, F) => F.text('Wartość początkowa', 'label', e.label) + F.text('Podpowiedź (placeholder)', 'placeholder', e.placeholder)
});

/* ---- Kolor ---- */
PB.register('colorpick', {
  name:'Kolor', pl:'Pole wyboru koloru', group:'Pola formularza',
  caps:{ frame:1, editable:false, linkable:1 },
  defaults: { w:64, h:34, value:'#2563eb', bgColor:'#ffffff', borderWidth:1, radius:6 },
  render(el, c) { const { attrs, common, frame, ti } = c;
    return `<input${attrs}${ti} type="color" value="${exHex(el.value, '#2563eb')}" style="${common}${frame}padding:3px;cursor:pointer;">`;
  },
  inspector: (e, F) => F.color('Kolor początkowy', 'value', exHex(e.value, '#2563eb'))
});

/* ---- Zakres od–do (dwa suwaki) ---- */
const exRangeVals = el => {
  const mn = +el.min || 0, mx = Number.isFinite(+el.max) ? +el.max : 100;
  const a = clamp(+el.from || 0, mn, mx), b = clamp(el.to == null ? mx : +el.to, mn, mx);
  return [Math.min(a, b), Math.max(a, b)];
};
PB.register('range', {
  name:'Zakres', pl:'Zakres od–do (dwa suwaki)', group:'Pola formularza',
  caps:{ text:1, accent:1, editable:false, linkable:0 },
  defaults: { w:220, h:68, min:0, max:100, from:20, to:80, accent:'#2563eb', fontSize:12 },
  render(el, c) { const { common, T, ac, ti } = c;
    const mn = +el.min || 0, mx = Number.isFinite(+el.max) ? +el.max : 100;
    const a = clamp(+el.from || 0, mn, mx), b = clamp(el.to == null ? mx : +el.to, mn, mx), lo = Math.min(a, b), hi = Math.max(a, b);
    // jeden tor i dwa uchwyty: dwa przezroczyste suwaki leżą na sobie (reagują tylko uchwyty), a pasek między uchwytami rysuje osobny div
    const R = (mx - mn) || 1, fa = (lo - mn) / R, fb = (hi - mn) / R;
    const fix = ` oninput="var r=this.closest('[data-from]'),s=r.getElementsByTagName('input'),f=+s[0].value,t=+s[1].value;if(f>t){if(this===s[0])s[0].value=t;else s[1].value=f;}f=+s[0].value;t=+s[1].value;var q=(+s[0].max-+s[0].min)||1,a=(f-s[0].min)/q,b=(t-s[0].min)/q,w=r.querySelector('.pbr-f');w.style.left='calc(8px + (100% - 16px) * '+a+')';w.style.width='calc((100% - 16px) * '+(b-a)+')';r.setAttribute('data-from',f);r.setAttribute('data-to',t);r.lastElementChild.textContent=f+' – '+t"`;
    const inp = v => `<input${ti} class="pbr-i" type="range" min="${mn}" max="${mx}" value="${v}"${fix}>`;
    const css = `<style>.pbr-i{position:absolute;left:0;top:0;width:100%;height:20px;margin:0;padding:0;background:none;pointer-events:none;-webkit-appearance:none;appearance:none}.pbr-i::-webkit-slider-runnable-track{background:none;height:20px}.pbr-i::-moz-range-track{background:none}.pbr-i::-webkit-slider-thumb{-webkit-appearance:none;box-sizing:border-box;pointer-events:auto;width:16px;height:16px;margin-top:2px;border-radius:50%;background:var(--pbr);border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35);cursor:pointer}.pbr-i::-moz-range-thumb{box-sizing:border-box;pointer-events:auto;width:16px;height:16px;border-radius:50%;background:var(--pbr);border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35);cursor:pointer}</style>`;
    return `<div${c.attrs} data-from="${lo}" data-to="${hi}" style="${common}${T}--pbr:${ac};display:flex;flex-direction:column;justify-content:center;gap:4px;">${css}<div style="position:relative;height:20px;"><div style="position:absolute;left:8px;right:8px;top:8px;height:4px;border-radius:2px;background:#d1d5db;"></div><div class="pbr-f" style="position:absolute;top:8px;height:4px;background:${ac};left:calc(8px + (100% - 16px) * ${fa});width:calc((100% - 16px) * ${fb - fa});"></div>${inp(lo)}${inp(hi)}</div><span style="text-align:center;opacity:.75;">${lo} – ${hi}</span></div>`;
  },
  inspector: (e, F) => `<div class="grid grid-cols-2 gap-2">${F.num('Minimum', 'min', e.min)}${F.num('Maksimum', 'max', e.max)}${F.num('Od', 'from', e.from)}${F.num('Do', 'to', e.to)}</div>`
});

/* ---- Pasek kroków (stepper) ---- */
PB.register('steps', {
  name:'Kroki', pl:'Pasek kroków (np. koszyk → płatność → gotowe)', group:'Przyciski i status',
  caps:{ text:1, accent:1, editable:false, linkable:0 },
  defaults: { w:380, h:64, label:'Dane, Płatność, Potwierdzenie', value:2, accent:'#2563eb', fontSize:12 },
  render(el, c) { const { attrs, common, T, ac } = c;
    const items = String(el.label || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, 12), n = items.length || 1, act = clamp(Math.round(+el.value || 1), 1, n);
    const D = 26;
    let s = '';
    (items.length ? items : ['Krok']).forEach((t, i) => {
      const done = i + 1 < act, cur = i + 1 === act;
      s += `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:none;min-width:${D}px;">` +
        `<span style="width:${D}px;height:${D}px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:${Math.round(D * .5)}px;box-sizing:border-box;` +
        (done || cur ? `background:${ac};color:#fff;` : 'background:#fff;color:#94a3b8;border:2px solid #cbd5e1;') + (cur ? `box-shadow:0 0 0 4px ${ac}33;` : '') + `">${done ? '✓' : i + 1}</span>` +
        `<span style="white-space:nowrap;text-align:center;${cur ? 'font-weight:700;' : 'opacity:.7;'}">${esc(t)}</span></div>`;
      if (i < n - 1) s += `<div style="flex:1;height:3px;margin-top:${Math.round(D / 2 - 1.5)}px;background:${i + 1 < act ? ac : '#cbd5e1'};min-width:12px;"></div>`;
    });
    return `<div${attrs} data-value="${act}" style="${common}${T}display:flex;align-items:flex-start;padding:0 4px;">${s}</div>`;
  },
  inspector: (e, F) => F.text('Nazwy kroków (po przecinku)', 'label', e.label) + F.num('Aktywny krok (nr)', 'value', e.value, { min:1, max:12 })
});

/* ---- Lista wyboru (pola zaznaczane) i grupa opcji (radio) ----
   Opcje po przecinku; zapis „Nazwa=12” nadaje wartość używaną w formułach
   (lista: suma wartości zaznaczonych, bez „=” każda opcja liczy się jako 1; grupa: wartość wybranej, bez „=” numer opcji). */
const exOpts = (label, ph, byIdx) => {
  const o = String(label == null ? '' : label).split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, 24).map((s, i) => {
    const m = /^(.*?)\s*=\s*(-?[\d.,]+)$/.exec(s);
    return m ? { t: m[1], v: parseFloat(m[2].replace(',', '.')) || 0 } : { t: s, v: byIdx ? i + 1 : 1 };
  });
  return o.length ? o : [{ t: ph, v: 1 }];
};
const exSet = (value, n) => new Set(String(value == null ? '' : value).split(/[,;\s]+/).map(Number).filter(k => k >= 1 && k <= n));
const exGroupVal = e => {
  const radio = e.type === 'radiogroup', o = exOpts(e.label, 'Opcja', radio), sel = exSet(e.value, o.length);
  if (radio) { const k = [...sel][0]; return k ? o[k - 1].v : 0; }
  return o.reduce((a, x, i) => a + (sel.has(i + 1) ? x.v : 0), 0);
};
const exGroupInspector = (e, F, radio) =>
  F.area('Opcje (po przecinku; „Nazwa=cena” nadaje wartość do formuł)', 'label', e.label, { rows:3 }) +
  F.text(radio ? 'Wybrana na starcie (numer)' : 'Zaznaczone na starcie (numery po przecinku)', 'value', e.value) +
  F.check('Opcje obok siebie', 'horizontal', e.horizontal);
const exGroupRender = (el, c, radio) => {
  const { attrs, common, T, ac, ti } = c;
  const o = exOpts(el.label, 'Opcja', radio), sel = exSet(el.value, o.length), hz = !!el.horizontal, nm = esc(el.aiId || el.id);
  const on = radio
    ? ` onchange="var k=this.querySelectorAll('input'),i;for(i=0;i<k.length;i++)if(k[i].checked)this.setAttribute('data-value',k[i].getAttribute('data-v'))"`
    : ` onchange="var s=0,k=this.querySelectorAll('input'),i;for(i=0;i<k.length;i++)if(k[i].checked)s+=+k[i].getAttribute('data-v');this.setAttribute('data-value',s)"`;
  let s = '';
  o.forEach((x, i) => {
    const on1 = radio ? i + 1 === [...sel][0] : sel.has(i + 1);
    s += `<label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input${ti} type="${radio ? 'radio' : 'checkbox'}" name="${nm}" data-v="${x.v}"${on1 ? ' checked' : ''} style="width:16px;height:16px;margin:0;flex:none;accent-color:${ac};"><span>${esc(x.t)}</span></label>`;
  });
  return `<div${attrs}${on} role="${radio ? 'radiogroup' : 'group'}" data-value="${exGroupVal(el)}" style="${common}${T}display:flex;flex-direction:${hz ? 'row;flex-wrap:wrap;align-items:center' : 'column;justify-content:center'};gap:${hz ? '6px 18px' : '6px'};">${s}</div>`;
};
PB.register('checklist', {
  name:'Lista pól', pl:'Lista pól wyboru (zaznaczanie wielu opcji)', group:'Pola formularza',
  caps:{ text:1, accent:1, editable:false, linkable:1 },
  defaults: { w:200, h:92, label:'Opcja A, Opcja B, Opcja C', value:'1', accent:'#2563eb', fontSize:14 },
  render: (el, c) => exGroupRender(el, c, false),
  inspector: (e, F) => exGroupInspector(e, F, false)
});
PB.register('radiogroup', {
  name:'Grupa opcji', pl:'Grupa opcji (wybór jednej z wielu)', group:'Pola formularza',
  caps:{ text:1, accent:1, editable:false, linkable:1 },
  defaults: { w:200, h:92, label:'Opcja A, Opcja B, Opcja C', value:'1', accent:'#2563eb', fontSize:14 },
  render: (el, c) => exGroupRender(el, c, true),
  inspector: (e, F) => exGroupInspector(e, F, true)
});
/* ---- Postęp kołowy ---- */
PB.register('ring', {
  name:'Postęp kołowy', pl:'Okrągły wskaźnik postępu (procent w środku)', group:'Przyciski i status',
  caps:{ text:1, accent:1, editable:false, linkable:1 },
  defaults: { w:96, h:96, min:0, max:100, value:65, accent:'#2563eb', trackColor:'#e5e7eb', ringW:10, showPct:true, fontSize:20, fontWeight:'700' },
  render(el, c) { const { attrs, common, T, ac } = c;
    const mn = +el.min || 0, mx = +el.max || 100, pct = clamp(((+el.value || 0) - mn) / ((mx - mn) || 1) * 100, 0, 100);
    const sw = clamp(+el.ringW || 10, 1, 30), r = 50 - sw / 2 - 1, C = 2 * Math.PI * r;
    return `<div${attrs} role="progressbar" aria-valuemin="${mn}" aria-valuemax="${mx}" aria-valuenow="${+el.value || 0}" style="${common}${T}display:flex;align-items:center;justify-content:center;">` +
      `<svg viewBox="0 0 100 100" style="width:100%;height:100%;display:block;overflow:visible"><circle cx="50" cy="50" r="${r}" fill="none" stroke="${safeColor(el.trackColor, '#e5e7eb')}" stroke-width="${sw}"/>` +
      `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${ac}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${(C * pct / 100).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 50 50)"/>` +
      (el.showPct === false ? '' : `<text x="50" y="50" text-anchor="middle" dominant-baseline="central" fill="currentColor" style="font:inherit;font-size:24px">${Math.round(pct)}%</text>`) +
      '</svg></div>';
  },
  inspector: (e, F) => `<div class="grid grid-cols-3 gap-2">${F.num('Min', 'min', e.min)}${F.num('Wartość', 'value', e.value)}${F.num('Max', 'max', e.max)}</div>` +
    F.num('Grubość pierścienia', 'ringW', e.ringW, { min:1, max:30 }) + F.color('Kolor toru', 'trackColor', e.trackColor) + F.check('Pokaż procent w środku', 'showPct', e.showPct !== false)
});

/* ---- Link (hiperłącze) ---- */
PB.register('link', {
  name:'Link', pl:'Link / hiperłącze (tekst z adresem URL)', group:'Tekst i media',
  caps:{ text:1, editable:true, linkable:0 },
  defaults: { w:170, h:28, label:'Przejdź do strony', url:'https://', textColor:'#2563eb', fontSize:15, underline:true },
  render(el, c) { const { common, T, flex, lab, labg } = c;
    const u = String(el.url || '').trim(), href = /^(https?:\/\/|mailto:|tel:|#)/i.test(u) ? u : '#';
    return `<a${c.exp ? ` id="${esc(el.aiId)}"` : ' class="ctl"'} href="${esc(href)}" target="_blank" rel="noopener noreferrer" style="${common}${flex}${T}text-decoration:${el.underline === false ? 'none' : 'underline'};cursor:pointer;">${labg}</a>`;
  },
  inspector: (e, F) => F.text('Tekst linku', 'label', e.label) + F.text('Adres (https://, mailto:, tel:)', 'url', e.url) + F.check('Podkreślenie', 'underline', e.underline !== false)
});