'use strict';
/* =====================================================================
   MAKIETY APLIKACJI – ustawienia panelu: rozmiar ekranu, ramka i przewijany ekran
   ===================================================================== */
const PHONES = [['Mobile', '393x852'], ['Tablet', '820x1180']];
// rozmiar ekranu; przewijana treść zachowuje swoją długość pod ekranem
function phSize(w, h) {
  panel.width = w;
  if (phScr()) { panel.height = h + panel.height - phH(); panel.screenH = h; } else { panel.height = h; delete panel.screenH; }
}
function phSet(k) {
  const tab = +k === 1, [w, h] = sizePick(PHONES, PHONES[tab ? 1 : 0][1]);
  phSize(w, h);
  if (panel.frame && tab !== (panel.frame === 'tablet')) panel.frame = tab ? 'tablet' : 'ios';   // ramkę wybiera się osobno; już włączona dopasowuje się do urządzenia
  if (!panel.mobileMode || panel.mobileMode === 'fixed') panel.mobileMode = 'scale';   // na prawdziwym telefonie makieta ma wypełnić ekran
}
function phScroll() {
  if (!+panel.screenH) { panel.screenH = panel.height; panel.height = Math.min(3840, Math.round(panel.height * 1.5)); return; }
  const h = phH(), S = phStuck(elements); delete panel.screenH;
  if (!elements.some(e => !S.has(e) && inPanel(e) && e.y + e.h > h)) panel.height = h;   // nic nie leży niżej: panel wraca do rozmiaru ekranu
}
function phHtml() {
  const scr = +panel.screenH > 0, dev = !!phDev(), app = scr || dev || PHONES.some(p => sizeIs(p[1]));   // przy arkuszu lub oknie przewijany ekran tylko zajmowałby miejsce
  return `<div class="grid grid-cols-[1fr_1fr_2fr] gap-1.5">${PHONES.map(([n, s], i) => sizeBtn(n, s, 'phone:' + i)).join('')}<select class="field !h-8 min-w-0 !py-0 text-xs ${dev ? '!border-brand' : ''}" data-prop="frame" data-scope="panel" aria-label="Ramka" title="Obudowa wokół ekranu. Na prawdziwym telefonie znika, a PDF pokazuje panel bez niej.">${[['', 'Bez ramki'], ['ios', 'Ramka iPhone'], ['android', 'Ramka Android'], ['tablet', 'Ramka tabletu']].map(([v, n]) => `<option value="${v}" ${v === (panel.frame || '') ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` +
    (dev ? `<label class="chk"><input type="checkbox" data-prop="frameImg" data-scope="panel" ${panel.frameImg !== false ? 'checked' : ''}> Ramka także na zapisanym obrazie i SVG</label>` : '') +
    (app ? `<label class="chk"><input type="checkbox" data-act="phscr" ${scr ? 'checked' : ''}> Przewijany ekran</label>` : '') +
    (scr ? F.num('Wysokość ekranu', 'screenH', panel.screenH, { scope:'panel', min:100, max:3840 }) + `<p class="text-[10px] leading-snug text-ink-500">Część panelu poniżej fioletowej linii pojawia się po przewinięciu. Długość całej treści to „Wysokość” panelu. Paski stojące w miejscu ustawisz w zakładce „Treść”: „Przy przewijaniu”.</p>` : '');
}
const phStickField = (els, F) => !phScr() ? '' : '<div class="group-title">Przewijany ekran</div>' + F.select('Przy przewijaniu', 'stick', els[0].stick || '', [['', 'Przesuwa się z treścią'], ['t', 'Stoi przy górze ekranu'], ['b', 'Stoi przy dole ekranu']]);
