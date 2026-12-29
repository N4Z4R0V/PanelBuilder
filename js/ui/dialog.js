'use strict';
/* =====================================================================
   OKNO PYTAŃ programu zamiast okienek przeglądarki (confirm / prompt)
   ===================================================================== */
/* pbAsk({ title, name, text, buttons, input, focus }) zwraca obietnicę: wartość przycisku albo wpisany tekst, a po anulowaniu null.
   buttons = [[wartość, napis, wygląd]], wygląd: 'primary' lub 'danger' (czerwony stoi po lewej, z dala od pozostałych); „Anuluj” dochodzi sam.
   input = { label, value, hint, check }, check(tekst) zwraca komunikat błędu albo ''. name to treść użytkownika, więc nie jest tłumaczona. */
let askOpen = false;
function pbAsk({ title, name = '', text = '', buttons = [], input = null, focus = '' }) {
  if (askOpen) return Promise.resolve(null);
  askOpen = true;
  return new Promise(res => {
    const back = document.activeElement, m = document.createElement('div'); m.id = 'ask-modal'; m.className = 'fixed inset-0 z-[210] flex items-center justify-center bg-black/60 p-4';
    const btn = ([v, label, look]) => `<button type="button" class="btn ${look === 'danger' ? 'btn-danger' : look === 'primary' ? 'btn-primary' : ''}" data-ask="${esc(v)}">${esc(label)}</button>`;
    const red = buttons.filter(b => b[2] === 'danger' && buttons.length > 1), rest = buttons.filter(b => !red.includes(b));
    m.innerHTML = `<div role="${input ? 'dialog' : 'alertdialog'}" aria-modal="true" aria-labelledby="ask-t"${text ? ' aria-describedby="ask-d"' : ''} class="max-h-full w-[420px] max-w-full overflow-y-auto rounded-xl border border-ink-600 bg-ink-900 p-5 shadow-2xl">
      <h2 id="ask-t" class="text-base font-semibold text-ink-50">${esc(title)}</h2>
      ${name ? `<p class="mt-1 break-words text-sm text-ink-200" data-no-i18n>${esc(name)}</p>` : ''}
      ${text ? `<p id="ask-d" class="mt-2 text-xs leading-relaxed text-ink-300">${esc(text)}</p>` : ''}
      ${input ? `<label class="fld mt-3"><span class="lbl">${esc(input.label)}</span><input class="field" id="ask-in" type="text" autocomplete="off" spellcheck="false" aria-describedby="ask-info"></label><p id="ask-info" role="status" class="mt-1.5 min-h-[1.25rem] text-[11px] text-ink-400"></p>` : ''}
      <div class="mt-4 flex flex-wrap items-center justify-end gap-2">${red.length ? `<div class="mr-auto flex gap-2">${red.map(btn).join('')}</div>` : ''}<button type="button" class="btn" data-ask-no>Anuluj</button>${rest.map(btn).join('')}</div></div>`;
    const q = s => m.querySelector(s), inp = q('#ask-in');
    const show = bad => { const p = q('#ask-info'); p.textContent = bad || input.hint || ''; p.classList.toggle('text-red-400', !!bad); };
    const end = v => {
      window.removeEventListener('keydown', key, true); m.remove(); askOpen = false;
      if (back && back.isConnected) back.focus({ preventScroll:true });
      res(v);
    };
    const pick = v => { if (!inp) return end(v); const bad = input.check ? input.check(inp.value) : ''; if (bad) { show(bad); inp.focus(); } else end(inp.value); };
    // nasłuch na oknie, a nie w samym pytaniu: po kliknięciu w tło fokus znika, a Delete nie może wtedy trafić do płótna
    const key = e => {
      e.stopPropagation();
      const l = [...m.querySelectorAll('button, input')], i = l.indexOf(document.activeElement), go = d => { e.preventDefault(); l[(i + d + l.length) % l.length].focus(); };
      if (e.key === 'Escape') { e.preventDefault(); end(null); }
      else if (e.key === 'Tab') go(e.shiftKey ? -1 : 1);
      else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement !== inp) go(e.key === 'ArrowLeft' ? -1 : 1);
      else if (e.key === 'Enter' && e.repeat) e.preventDefault();   // przytrzymany Enter, który otworzył pytanie, nie może na nie odpowiedzieć
      else if (e.key === 'Enter' && !e.isComposing && inp && document.activeElement === inp) { e.preventDefault(); pick(''); }
    };
    let down = null;   // zaznaczanie tekstu w polu może skończyć się nad tłem – to nie jest rezygnacja
    m.addEventListener('pointerdown', e => { down = e.target; });
    m.addEventListener('click', e => {
      e.stopPropagation(); const b = e.target.closest('[data-ask]');
      if (b) pick(b.dataset.ask); else if (e.target.closest('[data-ask-no]') || (e.target === m && down === m)) end(null);
    });
    if (inp) { inp.value = input.value || ''; inp.addEventListener('input', () => show('')); show(''); }
    window.addEventListener('keydown', key, true); document.body.appendChild(m);
    if (inp) { inp.focus(); inp.select(); } else (q(focus ? `[data-ask="${focus}"]` : '[data-ask-no]')).focus();
  });
}
/* najczęstsze pytania: usunięcie jednej rzeczy i podanie nazwy */
const askDel = (title, name, text) => pbAsk({ title, name, text, buttons:[['del', 'Usuń', 'danger']], focus:'del' });
const askText = (title, label, value, more = {}) => pbAsk({ title, buttons:[['ok', 'OK', 'primary']], input:{ label, value, ...more } });
