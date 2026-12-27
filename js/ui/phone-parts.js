'use strict';
/* =====================================================================
   MAKIETY APLIKACJI – ustawienia panelu: rozmiar ekranu, ramka i przewijany ekran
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
    (scr ? F.num('Wysokość ekranu', 'screenH', panel.screenH, { scope:'panel', min:100, max:3840 }) + `<p class="text-[10px] leading-snug text-ink-500">Część panelu poniżej fioletowej linii pojawia się po przewinięciu. Długość całej treści to „Wysokość” panelu. Paski stojące w miejscu ustawisz w zakładce „Treść”: „Przy przewijaniu”.</p>` : '') +
    '<p class="text-[10px] leading-snug text-ink-500">Każda karta to jeden ekran aplikacji. Gotowe ekrany są w szablonach, w grupie „Aplikacje mobilne”. Działanie sprawdzisz w Podglądzie i przyciskiem „Otwórz stronę”; na prawdziwym telefonie ramka znika, a ekran wypełnia całą szerokość. PDF pokazuje cały panel bez ramki.</p>';
}
const phStickField = (els, F) => !phScr() ? '' : '<div class="group-title">Przewijany ekran</div>' + F.select('Przy przewijaniu', 'stick', els[0].stick || '', [['', 'Przesuwa się z treścią'], ['t', 'Stoi przy górze ekranu'], ['b', 'Stoi przy dole ekranu']]);
