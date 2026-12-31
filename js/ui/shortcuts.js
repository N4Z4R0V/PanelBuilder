'use strict';
/* =====================================================================
   SKRÓTY KLAWISZOWE: Ctrl+S (zapis JSON), Ctrl+Enter (podgląd), Ctrl+0 (dopasuj do okna), ? lub F1 (lista skrótów)
   ===================================================================== */
const SHORTCUTS = [
  ['Plik i widok', [
    ['Ctrl + S', 'Zapisz projekt (.json)'], ['Ctrl + Shift + S', 'Zapisz projekt jako…'], ['Ctrl + Enter', 'Podgląd panelu (Esc = powrót)'], ['Ctrl + Shift + Enter', 'Otwórz gotową stronę w przeglądarce'], ['Alt + Enter', 'Prezentacja na pełnym ekranie'], ['A / L / N / F', 'W prezentacji: automatyczny pokaz / wskaźnik / notatki / pełny ekran'], ['Ctrl + 0', 'Dopasuj panel do okna'],
    ['Alt + 1 / Alt + 2 / Alt + 0', 'Zwiń lub rozwiń lewy panel / prawy panel / oba naraz'], ['Ctrl + K', 'Wyszukiwarka poleceń'], ['Ctrl + kółko myszy', 'Powiększenie'], ['Spacja + przeciąganie', 'Przesuwanie widoku'], ['Karta (Tab, potem ← →)', 'Przełącz kartę (Shift = zmień kolejność, F2 = nazwa, Delete = zamknij)'], ['? lub F1', 'Ta lista skrótów']]],
  ['Narzędzia (litery)', [
    ['V', 'Wybierz'], ['L / A / Z / Q / Y / W / P', 'Linia / strzałka / łącznik łamany / łącznik zakrzywiony / linia łamana / splajn / bazgroły'], ['K, potem litera', 'Kształty (też gdy narzędzie Kształty jest aktywne; V / Esc wraca do wyboru): R prostokąt, E elipsa, T trójkąt, D romb, S gwiazda, H serce… (litery widać na liście)'], ['D / G / J', 'Wymiar / kąt / promień (przyciąganie do punktów figur, Alt = wyłącz)'],
    ['T / E', 'Tekst / ikona'], ['H / C / N / B', 'Zakreślacz / dymek / krok / ukryj'], ['M / S', 'Zaznaczenie prostokątne / lasso'],
    ['F / I', 'Wypełnij (kolor aktualny) / selektor kolorów']]],
  ['Edycja', [
    ['Ctrl + Z / Ctrl + Y', 'Cofnij / ponów (przycisk Historia – skok do dowolnego kroku)'], ['Ctrl + C / X / V', 'Kopiuj / wytnij / wklej'], ['Ctrl + D', 'Duplikuj (powtarza przesunięcie)'],
    ['Ctrl + A', 'Zaznacz wszystko'], ['Ctrl + F', 'Znajdź i zamień tekst'], ['Delete', 'Usuń zaznaczone'], ['Strzałki (Shift = siatka)', 'Przesuń zaznaczone']]],
  ['Układ', [
    ['Ctrl + G / Ctrl + Shift + G', 'Grupuj / rozgrupuj'], ['Ctrl + L', 'Połącz dwa elementy strzałką'], ['Tab', 'Nowy połączony blok potomny (mapa myśli)'],
    ['Ctrl + B', 'Pogrubienie'], ['Dwuklik na punkcie / klik w punkt', 'Linia łamana i splajn: usuń punkt / pokaż uchwyty stycznych'], ['Esc', 'Odznacz / wróć do narzędzia zaznaczania'], ['Alt przy przeciąganiu', 'Wyłącza przyciąganie do siatki']]]
];
function closeShortcuts() { const m = $('#sc-modal'); if (m) m.remove(); }
function openShortcuts() {
  closeShortcuts();
  const m = document.createElement('div'); m.id = 'sc-modal'; m.className = 'fixed inset-0 z-[190] flex items-center justify-center bg-black/60 p-4';
  m.innerHTML = `<div class="max-h-[90vh] w-[620px] max-w-full overflow-y-auto rounded-xl border border-ink-600 bg-ink-900 p-4 shadow-2xl">
    <div class="mb-2 flex items-center justify-between"><h2 class="text-sm font-bold text-ink-50">Skróty klawiszowe</h2><button class="ib" data-sc-close title="Zamknij (Esc)">${ic('x', 'w-4 h-4')}</button></div>
    ${SHORTCUTS.map(([g, rows]) => `<div class="group-title">${g}</div>` + rows.map(([k, d]) => `<div class="flex items-center justify-between gap-3 border-b border-ink-800 py-1.5 text-xs"><span class="text-ink-200">${d}</span><kbd class="shrink-0 rounded border border-ink-600 bg-ink-800 px-1.5 py-0.5 text-[11px] text-ink-100" data-no-i18n>${k}</kbd></div>`).join('')).join('')}
    <p class="pt-3 text-[11px] text-ink-500">Litery narzędzi widać też w podpowiedziach przycisków.</p></div>`;
  document.body.appendChild(m);
}
document.addEventListener('click', e => { const m = $('#sc-modal'); if (m && (e.target === m || (e.target.closest && e.target.closest('[data-sc-close]')))) closeShortcuts(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#sc-modal')) { closeShortcuts(); e.stopPropagation(); return; }
  const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), field = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
  if (ctrl && !e.altKey && k === 's') {   // także w trakcie wpisywania: wyjście z pola zatwierdza wartość, więc trafia ona do pliku
    e.preventDefault(); if (e.repeat) return; if (field) document.activeElement.blur(); if (e.shiftKey) fileSaveAs(); else fileSave(); return;
  }
  if (field) return;

  if (ctrl && e.shiftKey && e.key === 'Enter') { e.preventDefault(); if (!e.repeat) openSite(); return; }
  if (e.altKey && !ctrl && !e.shiftKey && e.key === 'Enter') { e.preventDefault(); if (!e.repeat) openPresent(); return; }
  if (ctrl && e.key === 'Enter') { e.preventDefault(); setLive(!ui.live); return; }
  if (ctrl && k === '0') { e.preventDefault(); fitZoom(); return; }
  // panele boczne: Alt+1 lewy, Alt+2 prawy, Alt+0 oba naraz (tryb skupienia; kod klawisza, więc działa w każdym układzie)
  if (e.altKey && !ctrl && !e.shiftKey && typeof panelCtl !== 'undefined' && /^(Digit|Numpad)[012]$/.test(e.code)) {
    e.preventDefault();
    const d = e.code.slice(-1);
    if (d === '1') panelCtl.left.toggle(); else if (d === '2') panelCtl.right.toggle();
    else panelBoth();
    return;
  }
  if (!ctrl && !e.altKey && (e.key === '?' || e.key === 'F1')) { e.preventDefault(); openShortcuts(); }
}, true);
