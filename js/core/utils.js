'use strict';
/* =====================================================================
   NARZĘDZIA
   ===================================================================== */
const KEY = 'panelbuilder_tw_v2', OLD_KEY = 'panelbuilder_pro_autosave_v1';
let GRID = 8;
try { const g = +localStorage.getItem('panelbuilder_grid'); if (g >= 1 && g <= 100) GRID = g; } catch {}
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* Język i format panelu (dotyczy eksportu i podglądu): nazwy w kalendarzu, zapis liczb, komunikaty wbudowane w pola */
const PANEL_LOCALES = [['pl-PL', 'Polski (1 234,5)'], ['en-US', 'English – US (1,234.5)'], ['en-GB', 'English – UK (1,234.5)'], ['de-DE', 'Deutsch (1.234,5)'], ['fr-FR', 'Français (1 234,5)'],
  ['es-ES', 'Español (1234,5)'], ['it-IT', 'Italiano (1.234,5)'], ['cs-CZ', 'Čeština (1 234,5)'], ['ru-RU', 'Русский (1 234,5)'], ['uk-UA', 'Українська (1 234,5)']];
const panelLoc = () => { const l = String((typeof panel === 'object' && panel && panel.locale) || 'pl-PL'); return /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(l) ? l : 'pl-PL'; };
const PX = {
  pl: { nofile: 'Nie wybrano pliku', showhide: 'Pokaż / ukryj', ok: 'Dziękujemy – formularz został wysłany.', err: 'Nie udało się wysłać formularza. Spróbuj ponownie.' },
  en: { nofile: 'No file chosen', showhide: 'Show / hide', ok: 'Thank you – the form has been sent.', err: 'The form could not be sent. Please try again.' },
  de: { nofile: 'Keine Datei ausgewählt', showhide: 'Anzeigen / verbergen', ok: 'Danke – das Formular wurde gesendet.', err: 'Das Formular konnte nicht gesendet werden. Bitte erneut versuchen.' },
  fr: { nofile: 'Aucun fichier choisi', showhide: 'Afficher / masquer', ok: 'Merci – le formulaire a été envoyé.', err: 'Le formulaire n’a pas pu être envoyé. Veuillez réessayer.' },
  es: { nofile: 'Ningún archivo seleccionado', showhide: 'Mostrar / ocultar', ok: 'Gracias: el formulario se ha enviado.', err: 'No se pudo enviar el formulario. Inténtalo de nuevo.' },
  it: { nofile: 'Nessun file selezionato', showhide: 'Mostra / nascondi', ok: 'Grazie – il modulo è stato inviato.', err: 'Impossibile inviare il modulo. Riprova.' },
  cs: { nofile: 'Nebyl vybrán žádný soubor', showhide: 'Zobrazit / skrýt', ok: 'Děkujeme – formulář byl odeslán.', err: 'Formulář se nepodařilo odeslat. Zkuste to znovu.' },
  ru: { nofile: 'Файл не выбран', showhide: 'Показать / скрыть', ok: 'Спасибо – форма отправлена.', err: 'Не удалось отправить форму. Попробуйте ещё раз.' },
  uk: { nofile: 'Файл не вибрано', showhide: 'Показати / сховати', ok: 'Дякуємо – форму надіслано.', err: 'Не вдалося надіслати форму. Спробуйте ще раз.' }
};
const pxt = k => (PX[panelLoc().slice(0, 2)] || PX.en)[k];
/* typy elementów, których wartości wysyła przycisk z akcją „wyślij formularz” */
const SUBMIT_TYPES = new Set(['input', 'textarea', 'select', 'checkbox', 'radio', 'switch', 'slider', 'date', 'time', 'calendar', 'password', 'search', 'colorpick', 'fileinput', 'range', 'rating', 'checklist', 'radiogroup', 'formula']);
const pbTypeAttr = (el, exp) => exp && SUBMIT_TYPES.has(el.type) ? ` data-pbtype="${el.type}"` : '';
/* Gradienty CSS: parsujemy ściśle (tylko liczby, kolory #hex / nazwa / rgb() / hsl() i %), a na zewnątrz oddajemy
   WYŁĄCZNIE ponownie zbudowany z tych tokenów napis – nic z wejścia nie trafia do CSS / SVG bez walidacji. */
const GRAD_STOP = /^(#[0-9a-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d\s.,%/]+\))(?:\s+(-?\d+(?:\.\d+)?)%)?$/i;
function parseGradient(s) {
  const m = /^(linear|radial)-gradient\(([\s\S]*)\)$/i.exec(String(s || '').trim()); if (!m) return null;
  const parts = []; let d = 0, cur = '';
  for (const ch of m[2]) { if (ch === '(') d++; if (ch === ')') d--; if (d < 0) return null; if (ch === ',' && d === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; }
  if (d !== 0) return null; parts.push(cur.trim());
  const type = m[1].toLowerCase(); let angle = 180, i = 0;
  if (type === 'linear' && /^-?\d+(\.\d+)?deg$/i.test(parts[0])) { angle = parseFloat(parts[0]); i = 1; }
  else if (type === 'radial' && /^(circle|ellipse)$/i.test(parts[0])) i = 1;
  const stops = [];
  for (; i < parts.length; i++) { const sm = GRAD_STOP.exec(parts[i]); if (!sm) return null; stops.push({ c: sm[1], p: sm[2] == null ? null : clampN(parseFloat(sm[2]), 0, 100) }); }
  if (stops.length < 2 || stops.length > 8) return null;
  stops.forEach((s, k) => { if (s.p == null) s.p = Math.round(k / (stops.length - 1) * 100); });
  return { type, angle: ((angle % 360) + 360) % 360, stops };
}
function clampN(v, a, b) { return Math.min(b, Math.max(a, v)); }
const gradStr = g => { const st = g.stops.map(s => `${s.c} ${s.p}%`).join(', '); return g.type === 'linear' ? `linear-gradient(${g.angle}deg, ${st})` : `radial-gradient(circle, ${st})`; };
const isGradient = c => !!parseGradient(c);
const safeColor = (c, fb = 'transparent') => {
  c = String(c || '').trim();
  if (/^(#[0-9a-f]{3,8}|[a-z]+|(rgb|hsl)a?\([\d\s.,%/]+\))$/i.test(c)) return c;
  const g = /gradient\(/i.test(c) ? parseGradient(c) : null;
  return g ? gradStr(g) : fb;
};
/* gradient → SVG (<defs>) z unikalnym id, żeby działał także w SVG / PNG; zwraca { fill, defs } */
function svgGradient(c, id) {
  const g = parseGradient(c); if (!g) return null;
  const sid = String(id).replace(/[^\w-]/g, '_'), stops = g.stops.map(s => `<stop offset="${s.p}%" stop-color="${s.c}"/>`).join('');
  if (g.type === 'radial') return { fill: `url(#${sid})`, defs: `<defs><radialGradient id="${sid}" cx="50%" cy="50%" r="70%">${stops}</radialGradient></defs>` };
  const a = g.angle * Math.PI / 180, dx = Math.sin(a) / 2, dy = -Math.cos(a) / 2, f = v => +(v * 100).toFixed(2) + '%';
  return { fill: `url(#${sid})`, defs: `<defs><linearGradient id="${sid}" x1="${f(.5 - dx)}" y1="${f(.5 - dy)}" x2="${f(.5 + dx)}" y2="${f(.5 + dy)}">${stops}</linearGradient></defs>` };
}
const safeUrl = u => /^\s*(javascript|vbscript):/i.test(u || '') ? '' : String(u || '').trim();
const toHex = c => {
  c = String(c || '').trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + [...c.slice(1)].map(x => x + x).join('');
  return '#ffffff';
};
