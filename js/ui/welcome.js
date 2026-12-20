'use strict';
/* =====================================================================
   PRZEWODNIK PIERWSZEGO URUCHOMIENIA (raz, potem pod przyciskiem „?” u góry) oraz komunikat o nowej wersji aplikacji
   ===================================================================== */
const WELCOME_KEY = 'panelbuilder_welcome';
const PB_VERSION = '1.15.0';   // ta sama wartość co VERSION w sw.js (pilnuje tego test) – podbij oba przy wydaniu
const WELCOME_STEPS = [
  ['sparkles', 'Zacznij od szablonu', 'Kliknij „Szablony” i wybierz gotowy układ: formularz, kalkulator, CV, dashboard, cennik, sklep lub arkusz A4. Możesz też zacząć od pustego panelu.'],
  ['sliders', 'Dopasuj elementy', 'Kliknij element na płótnie, aby zmienić go w prawym panelu. Dwuklik edytuje tekst, strzałki przesuwają, a „Motywy kolorystyczne” zmieniają kolory całego panelu.'],
  ['eye', 'Wypróbuj w podglądzie', 'Przycisk „Podgląd” (Ctrl+Enter) pokazuje panel bez ramek edycji. Kalkulatory i dashboardy przeliczają się na żywo; Esc wraca do edycji.'],
  ['download', 'Zapisz lub opublikuj', 'Menu „Zapisz” eksportuje HTML (cały plik, fragment albo iframe do wstawienia w stronie), a także JSON, obraz (PNG, JPEG, WebP, GIF, BMP, ICO), SVG i PDF. Ctrl+S zapisuje projekt.'],
  ['send', 'Formularz, który wysyła dane', 'Zaznacz przycisk i w sekcji „Po kliknięciu” wybierz wysyłkę. Wpisz adres usługi formularzy (np. Formspree) – szczegóły są w rozwijanej pomocy pod polem.']
];
function closeWelcome() { const m = $('#welcome-modal'); if (m) m.remove(); try { localStorage.setItem(WELCOME_KEY, '1'); } catch (_) {} }
function openWelcome() {
  closeWelcome();
  const m = document.createElement('div'); m.id = 'welcome-modal'; m.className = 'fixed inset-0 z-[195] flex items-center justify-center bg-black/60 p-4';
  m.innerHTML = `<div class="max-h-[92vh] w-[680px] max-w-full overflow-y-auto rounded-xl border border-ink-600 bg-ink-900 p-5 shadow-2xl">
    <div class="mb-1 flex items-center justify-between"><h2 class="text-base font-bold text-ink-50">Witaj w PanelBuilder <span class="ml-1 rounded bg-ink-700 px-1.5 py-0.5 align-middle text-[11px] font-medium text-ink-300" data-no-i18n title="Numer wersji aplikacji">v${PB_VERSION}</span></h2><button class="ib" data-wl-close title="Zamknij (Esc)">${ic('x', 'w-4 h-4')}</button></div>
    <p class="mb-3 text-xs text-ink-400">Pięć kroków od pomysłu do gotowego panelu. Ten przewodnik znajdziesz później pod przyciskiem „?” u góry.</p>
    ${WELCOME_STEPS.map(([i, t, d], n) => `<div class="mb-2 flex gap-3 rounded-lg border border-ink-700 bg-ink-800 p-3"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand/20 text-[12px] font-bold text-brand" data-no-i18n>${n + 1}</span><div class="min-w-0"><div class="text-[13px] font-semibold text-ink-50">${t}</div><div class="mt-0.5 text-[12px] leading-snug text-ink-300">${d}</div></div></div>`).join('')}
    <div class="mt-3 flex flex-wrap items-center gap-2 whitespace-nowrap md:flex-nowrap"><button class="btn !h-9 !text-[12px] !text-red-400 hover:!text-red-300" data-wl-reset title="Usuwa wszystkie dane programu z tej przeglądarki (karty, własne szablony i komponenty, ustawienia) oraz pamięć podręczną aplikacji">Zresetuj program</button><span class="flex-1"></span><button class="btn" data-wl-keys>Skróty klawiszowe</button><button class="btn btn-on" data-wl-tpl>${ic('sparkles')} Wybierz szablon</button><button class="btn" data-wl-close>Zacznij od pustego panelu</button></div></div>`;
  document.body.appendChild(m);
}
document.addEventListener('click', e => {
  const t = e.target; if (!t.closest) return;
  if (t.closest('#btn-help')) { openWelcome(); return; }
  const m = $('#welcome-modal'); if (!m) return;
  if (t === m || t.closest('[data-wl-close]')) closeWelcome();
  else if (t.closest('[data-wl-reset]')) resetProgram();
  else if (t.closest('[data-wl-keys]')) { closeWelcome(); openShortcuts(); }
  else if (t.closest('[data-wl-tpl]')) { closeWelcome(); const b = $('#btn-example'); if (b) b.click(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#welcome-modal')) { closeWelcome(); e.stopPropagation(); } }, true);
(function firstRun() {
  let seen = false; try { seen = !!localStorage.getItem(WELCOME_KEY); } catch (_) { seen = true; }
  if (!seen && !elements.length && !/[?&]nowelcome\b/.test(location.search)) setTimeout(openWelcome, 400);
})();

/* nowa wersja aplikacji (service worker): pasek z przyciskiem „Odśwież” */
function showUpdateBar() {
  if ($('#update-bar')) return;
  const b = document.createElement('div'); b.id = 'update-bar'; b.className = 'fixed bottom-4 left-1/2 z-[200] flex -translate-x-1/2 items-center gap-3 rounded-lg border border-brand/60 bg-ink-900 px-4 py-2.5 text-xs text-ink-100 shadow-2xl';
  b.innerHTML = `<span>Dostępna nowa wersja PanelBuilder.</span><button class="btn btn-on" data-upd="reload">Odśwież</button><button class="ib" data-upd="close" title="Później">${ic('x', 'w-4 h-4')}</button>`;
  document.body.appendChild(b);
}
document.addEventListener('click', e => {
  const u = e.target.closest && e.target.closest('[data-upd]'); if (!u) return;
  if (u.dataset.upd === 'reload') location.reload(); else $('#update-bar').remove();
});
window.pbShowUpdateBar = showUpdateBar;

/* Zresetuj program: usuwa dane i ustawienia z tej przeglądarki oraz pamięć podręczną aplikacji (service worker, cache) i ładuje program od nowa */
async function resetProgram() {
  if (!confirm('Zresetować program? Zostaną usunięte wszystkie karty, własne szablony i komponenty, ustawienia oraz pamięć podręczna aplikacji z tej przeglądarki. Tego nie da się cofnąć – zapisz wcześniej projekt (Zapisz → JSON).')) return;
  try { autosave = () => {}; } catch {}   // żeby autozapis nie zapisał stanu na nowo przed przeładowaniem
  try { Object.keys(localStorage).filter(k => /^panelbuilder_/i.test(k)).forEach(k => localStorage.removeItem(k)); localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); } catch {}
  try { if (navigator.serviceWorker) (await navigator.serviceWorker.getRegistrations()).forEach(r => r.unregister()); } catch {}
  try { if (window.caches) (await caches.keys()).filter(k => /^panelbuilder/i.test(k)).forEach(k => caches.delete(k)); } catch {}
  try { Object.keys(localStorage).filter(k => /^panelbuilder_/i.test(k)).forEach(k => localStorage.removeItem(k)); } catch {}
  location.reload();
}
