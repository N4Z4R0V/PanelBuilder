'use strict';
/* =====================================================================
   MAKIETY APLIKACJI – ustawienia panelu i gotowe części ekranu (paleta „Ekran telefonu”)
   Część to zwykłe elementy w jednej grupie, dopasowane do szerokości panelu; potem edytuje się je jak każde inne.
   ===================================================================== */
const PHONES = [['iPhone', '393x852', 'ios'], ['iPhone Max', '440x956', 'ios'], ['Android', '412x915', 'android'], ['Android S', '360x800', 'android'], ['iPhone SE', '375x667', ''], ['iPad', '820x1180', 'tablet']];
// rozmiar ekranu; przewijana treść zachowuje swoją długość pod ekranem
function phSize(w, h) {
  panel.width = w;
  if (phScr()) { panel.height = h + panel.height - phH(); panel.screenH = h; } else { panel.height = h; delete panel.screenH; }
}
function phSet(k) {
  const [, s, frame] = PHONES[+k] || PHONES[0], [w, h] = s.split('x').map(Number);
  phSize(w, h); if (frame) panel.frame = frame; else delete panel.frame;
  if (!panel.mobileMode || panel.mobileMode === 'fixed') panel.mobileMode = 'scale';   // na prawdziwym telefonie makieta ma wypełnić ekran
}
function phScroll() {
  if (!+panel.screenH) { panel.screenH = panel.height; panel.height = Math.min(3840, Math.round(panel.height * 1.5)); return; }
  const h = phH(), S = phStuck(elements); delete panel.screenH;
  if (!elements.some(e => !S.has(e) && inPanel(e) && e.y + e.h > h)) panel.height = h;   // nic nie leży niżej: panel wraca do rozmiaru ekranu
}
function phHtml() {
  const scr = +panel.screenH > 0;
  return `<div class="grid grid-cols-3 gap-1.5">${PHONES.map(([n, s, f], i) => `<button class="btn !px-1 ${panel.width + 'x' + phH() === s && (panel.frame || '') === f ? 'btn-on' : ''}" data-act="phone:${i}" title="${s.replace('x', ' × ')} px">${n}</button>`).join('')}</div>` +
    F.select('Ramka', 'frame', panel.frame || '', [['', 'Bez ramki'], ['ios', 'iPhone'], ['android', 'Android'], ['tablet', 'Tablet']]).replace('data-prop="frame"', 'data-prop="frame" data-scope="panel"') +
    (phDev() ? `<label class="chk"><input type="checkbox" data-prop="frameImg" data-scope="panel" ${panel.frameImg !== false ? 'checked' : ''}> Ramka także na zapisanym obrazie i SVG</label>` : '') +
    `<label class="chk"><input type="checkbox" data-act="phscr" ${scr ? 'checked' : ''}> Przewijany ekran</label>` +
    (scr ? F.num('Wysokość ekranu', 'screenH', panel.screenH, { scope:'panel', min:100, max:3840 }) + `<p class="text-[10px] leading-snug text-ink-500">Część panelu poniżej fioletowej linii pojawia się po przewinięciu. Długość całej treści to „Wysokość” panelu. Paski stojące w miejscu ustawisz w zakładce „Akcje”: „Przy przewijaniu”.</p>` : '') +
    '<p class="text-[10px] leading-snug text-ink-500">Każda karta to jeden ekran aplikacji. Gotowe paski, listy i karty są w palecie „Ekran telefonu”. Działanie sprawdzisz w Podglądzie i przyciskiem „Otwórz stronę”; na prawdziwym telefonie ramka znika, a ekran wypełnia całą szerokość. PDF pokazuje cały panel bez ramki.</p>';
}
const phStickField = (els, F) => !phScr() ? '' : '<div class="group-title">Przewijany ekran</div>' + F.select('Przy przewijaniu', 'stick', els[0].stick || '', [['', 'Przesuwa się z treścią'], ['t', 'Stoi przy górze ekranu'], ['b', 'Stoi przy dole ekranu']]) + '<hr class="my-1 border-ink-700">';

/* ---------- gotowe części ---------- */
/* make(W, k) → [typ, cechy] od lewego górnego rogu części; k = { bg, ios, gid }. at: 't' góra ekranu, 'b' dół, '' pod dotychczasową treścią */
const PH_TXT = '#0f172a', PH_SUB = '#64748b', PH_LINE = '#e2e8f0', PH_ACC = '#2563eb';
const phT = (x, y, w, h, label, o) => ['text', { x, y, w, h, label, textColor:PH_TXT, ...o }];
const phI = (x, y, s, iconName, o) => ['icon', { x, y, w:s, h:s, iconName, label:'', fontSize:Math.round(s * .6), textColor:PH_TXT, ...o }];
const phB = (x, y, w, h, o) => ['box', { x, y, w, h, label:'', borderWidth:0, radius:0, bgColor:'#ffffff', ...o }];
const phL = (x, y, w) => ['divider', { x, y, w, h:1, thickness:1, radius:0, bgColor:PH_LINE }];
const PARTS = {
  status:{ name:'Pasek stanu', icon:'battery', pl:'Godzina, zasięg i bateria u góry ekranu', at:'t', make:(W, k) => { const h = k.ios ? 48 : 32, y = (h - 20) / 2;
    return [phB(0, 0, W, h, { bgColor:k.bg }), phT(k.ios ? 28 : 16, y, 60, 20, '9:41', { fontWeight:'600', fontSize:k.ios ? 16 : 13 }), phI(W - (k.ios ? 76 : 60), y, 20, 'wifi', { fontSize:18 }), phI(W - (k.ios ? 48 : 34), y, 20, 'battery', { fontSize:20 })]; } },
  appbar:{ name:'Górny pasek', icon:'arrowleft', pl:'Tytuł ekranu z przyciskiem „Wstecz”', at:'t', make:(W, k) => [phB(0, 0, W, 52, { bgColor:k.bg }), phL(0, 51, W), phI(6, 6, 40, 'chevleft', { goTo:'back', ariaLabel:'Poprzedni ekran' }), phT(56, 11, W - 112, 30, 'Tytuł ekranu', { textAlign:'center', fontSize:17, fontWeight:'600' }), phI(W - 46, 6, 40, 'more')] },
  nav:{ name:'Dolne menu', icon:'home', pl:'Cztery pozycje z ikonami na dole ekranu', at:'b', make:(W, k) => { const w = W / 4, h = k.ios ? 80 : 64;
    return [phB(0, 0, W, h), phL(0, 0, W), ...[['home', 'Start'], ['search', 'Szukaj'], ['heart', 'Ulubione'], ['user', 'Profil']].flatMap(([i, n], j) => { const c = j ? PH_SUB : PH_ACC; return [phI(Math.round(j * w + w / 2 - 16), 7, 32, i, { textColor:c, fontSize:23 }), phT(Math.round(j * w), 39, Math.round(w), 16, n, { textColor:c, fontSize:11, fontWeight:'600', textAlign:'center' })]; })]; } },
  list:{ name:'Lista wierszy', icon:'bullets', pl:'Cztery wiersze z ikoną, tytułem i opisem', make:W => [phB(0, 0, W, 4 * 68), ...[['bell', 'Powiadomienia', 'Dźwięk i wibracje'], ['lock', 'Prywatność', 'Hasło i dostęp'], ['card', 'Płatności', 'Karty i historia'], ['help', 'Pomoc', 'Pytania i kontakt']].flatMap(([i, n, d], j) => { const y = j * 68;
    return [phI(16, y + 14, 40, i, { bgColor:'#dbeafe', textColor:PH_ACC, radius:12, fontSize:22 }), phT(70, y + 13, W - 126, 22, n, { fontSize:16, fontWeight:'600' }), phT(70, y + 35, W - 126, 19, d, { fontSize:13, textColor:PH_SUB }), phI(W - 42, y + 20, 28, 'chevright', { textColor:'#94a3b8' }), ...(j < 3 ? [phL(70, y + 67, W - 70)] : [])]; })] },
  card:{ name:'Kafelek', icon:'image', pl:'Zdjęcie, tytuł, opis i cena', pad:16, make:W => [phB(0, 0, W, 252, { radius:18, borderWidth:1, borderColor:PH_LINE }), ['image', { x:10, y:10, w:W - 20, h:140, radius:12, borderWidth:0 }], phT(16, 162, W - 120, 24, 'Nazwa produktu', { fontSize:17, fontWeight:'600' }), phT(16, 188, W - 32, 20, 'Krótki opis w jednej linii', { fontSize:14, textColor:PH_SUB }), phT(16, 214, 120, 26, '99 zł', { fontSize:18, fontWeight:'700', textColor:PH_ACC }), phI(W - 50, 206, 36, 'heart', { textColor:PH_SUB })] },
  fab:{ name:'Przycisk „+”', icon:'plus', pl:'Okrągły przycisk nad dolnym menu', at:'b', gap:16, make:(W, k) => [phI(W - 72, 0, 56, 'plus', { bgColor:PH_ACC, textColor:'#ffffff', radius:28, fontSize:28, boxShadow:true, ariaLabel:'Dodaj' })] },
  sheet:{ name:'Wysuwany panel', icon:'chevup', pl:'Panel na dole ekranu z tekstem i przyciskami', at:'b', over:true, make:(W, k) => [phB(0, 0, W, 268, { radius:22, boxShadow:true, borderWidth:1, borderColor:PH_LINE }), ['divider', { x:W / 2 - 20, y:10, w:40, h:5, thickness:5, radius:3, bgColor:'#cbd5e1' }], phT(24, 34, W - 48, 28, 'Potwierdź wybór', { fontSize:20, fontWeight:'700' }), phT(24, 70, W - 48, 48, 'Tutaj wpisz krótkie wyjaśnienie dla użytkownika.', { fontSize:15, textColor:PH_SUB }),
    ['button', { x:24, y:134, w:W - 48, h:48, label:'Potwierdź', radius:14, fontSize:16 }], ['button', { x:24, y:192, w:W - 48, h:48, label:'Anuluj', radius:14, fontSize:16, bgColor:'#f1f5f9', textColor:PH_TXT, action:'hide', actTo:'g:' + k.gid }]] },
  toast:{ name:'Powiadomienie', icon:'bell', pl:'Dymek z wiadomością u góry ekranu', at:'t', over:true, pad:12, gap:8, make:W => [phB(0, 0, W, 68, { radius:18, borderWidth:1, borderColor:PH_LINE, boxShadow:true }), phI(12, 14, 40, 'bell', { bgColor:PH_ACC, textColor:'#ffffff', radius:11, fontSize:22 }), phT(64, 12, W - 130, 22, 'Nowa wiadomość', { fontSize:15, fontWeight:'600' }), phT(64, 34, W - 76, 20, 'Anna: Do zobaczenia jutro!', { fontSize:14, textColor:PH_SUB }), phT(W - 62, 12, 50, 20, 'teraz', { fontSize:12, textColor:PH_SUB, textAlign:'right' })] },
  chat:{ name:'Rozmowa', icon:'message', pl:'Dymki czatu: dwa odebrane i jeden wysłany', pad:16, make:W => { const w = Math.min(280, Math.round(W * .72)), o = { vMid:true, radius:18, fontSize:15, textColor:PH_TXT, bgColor:'#f1f5f9' };
    return [phB(0, 0, w, 44, { ...o, label:'Cześć! Masz chwilę?' }), phB(W - w, 54, w, 44, { ...o, label:'Jasne, o co chodzi?', bgColor:PH_ACC, textColor:'#ffffff' }), phB(0, 108, w, 62, { ...o, label:'Chcę pokazać Ci nową wersję aplikacji.' })]; } },
  keys:{ name:'Klawiatura', icon:'keyboard', pl:'Klawiatura ekranowa na dole ekranu', at:'b', over:true, make:(W, k) => {
    const g = 6, u = (W - 11 * g) / 10, key = (x, y, w, label, o) => phB(Math.round(x), y, Math.round(w), 42, { label, vMid:true, textAlign:'center', fontSize:19, radius:6, textColor:PH_TXT, ...o }), row = (s, y, x0) => [...s].map((c, i) => key(x0 + i * (u + g), y, u, c)), sp = { bgColor:'#aeb4bf', fontSize:15 }, side = u * 1.5 + g / 2;
    return [phB(0, 0, W, k.ios ? 244 : 212, { bgColor:'#d1d5db' }), ...row('QWERTYUIOP', 10, g), ...row('ASDFGHJKL', 60, g + (u + g) / 2), key(g, 110, side - g / 2, '⇧', sp), ...row('ZXCVBNM', 110, g + (u + g) * 1.5), key(W - g - side + g / 2, 110, side - g / 2, '⌫', { ...sp, fontSize:20 }), key(g, 160, u * 2 + g, '123', sp), key(g * 3 + u * 2, 160, u * 6 + g * 6, 'spacja', { fontSize:15 }), key(W - g - u * 2, 160, u * 2, '↵', { ...sp, fontSize:22 })]; } },
  hot:{ name:'Pole klikalne', icon:'cursor', pl:'Niewidoczne pole, które po kliknięciu przechodzi do innej karty – np. na zrzucie ekranu', free:true, make:() => [['box', { x:0, y:0, w:160, h:56, label:'', bgColor:'transparent', borderWidth:0, goTo:'next', goFx:'push' }]] }
};
GROUPS.push(['Ekran telefonu', Object.keys(PARTS).map(k => 'part:' + k)]);
const partOf = id => id.startsWith('part:') && Object.hasOwn(PARTS, id.slice(5)) ? PARTS[id.slice(5)] : null;

// miejsce zajęte przez paski przy górze (t) lub dole (b) ekranu, żeby następny stanął obok nich, a nie na nich
function partEdge(side) {
  let v = side === 't' ? 0 : panel.height;
  const wide = elements.filter(e => !isOut(e) && e.type === 'box' && e.stick === side && e.w > panel.width * .9 && e.h < 120);
  for (let n = 0; n < 5; n++) { const b = wide.find(e => side === 't' ? Math.abs(e.y - v) < 2 : Math.abs(e.y + e.h - v) < 2); if (!b) break; v = side === 't' ? b.y + b.h : b.y; }
  return v;
}
function addPart(id, x, y, dropped) {
  const p = partOf(id), pad = p.pad || 0, W = panel.width - 2 * pad, gid = 'g' + nextId++, plain = /^#[0-9a-f]{6}$/i.test(panel.bgColor || '');
  const list = p.make(W, { bg:plain ? panel.bgColor : '#ffffff', ios:panel.frame === 'ios', gid }), H = Math.max(...list.map(l => l[1].y + l[1].h)), gap = p.gap || 0;
  let X = pad, Y;
  if (p.free) { X = Math.round(x - 80); Y = Math.round(y - H / 2); }
  else if (p.at === 't') Y = partEdge('t') + gap;
  else if (p.at === 'b') Y = (p.over ? panel.height : partEdge('b')) - H - gap;
  else if (dropped) Y = Math.max(0, Math.round(y - H / 2));
  else {   // kliknięcie w palecie: pod ostatnią częścią; przewijany ekran sam się wydłuża
    const body = elements.filter(e => !isOut(e) && inPanel(e) && !e.stick && !(e.type === 'box' && e.h > panel.height * .8)), low = partEdge('b');
    Y = Math.max(partEdge('t'), ...body.map(e => e.y + e.h)) + 12;
    if (Y + H + 12 > low) { if (phScr()) { const add = Math.min(3840 - panel.height, Math.ceil(Y + H + 12 - low)); panel.height += add; elements.forEach(e => { if (e.stick === 'b') e.y += add; }); } else Y = Math.max(0, Math.min(Y, Math.round((panel.height - H) / 2))); }
  }
  // „stick” dostaje każdy element, więc paski stoją w miejscu także po włączeniu przewijania później
  const els = list.map(([t, o]) => PB.i18n.el(mk(t, { ...o, ...(o.ariaLabel ? { ariaLabel:PB.i18n.t(o.ariaLabel) } : {}), x:Math.round(o.x + X), y:Math.round(o.y + Y), w:Math.round(o.w), h:Math.round(o.h), ...(p.at ? { stick:p.at } : {}), ...(list.length > 1 ? { groupId:gid } : {}) })));
  elements.push(...els); commit(); setSel(els.map(e => e.id)); refresh();
  return els[0];
}
