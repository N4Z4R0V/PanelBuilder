'use strict';
/* =====================================================================
   NARZĘDZIA
   ===================================================================== */
const KEY = 'panelbuilder_tw_v2', OLD_KEY = 'panelbuilder_pro_autosave_v1';
let GRID = 8;
try { const g = +localStorage.getItem('panelbuilder_grid'); if (g >= 1 && g <= 100) GRID = g; } catch {}
// zgłasza nieoczekiwany błąd w konsoli zamiast go połykać (puste catch zostają tylko tam, gdzie błąd jest normalny: zablokowany localStorage, schowek)
const pbWarn = (where, e) => console.warn('[PanelBuilder] ' + where, e);
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* Język i format panelu (dotyczy eksportu i podglądu): nazwy w kalendarzu, zapis liczb, komunikaty wbudowane w pola */
const PANEL_LOCALES = [['pl-PL', 'Polski (1 234,5)'], ['en-US', 'English – US (1,234.5)'], ['en-GB', 'English – UK (1,234.5)'], ['de-DE', 'Deutsch (1.234,5)'], ['fr-FR', 'Français (1 234,5)'],
  ['es-ES', 'Español (1234,5)'], ['it-IT', 'Italiano (1.234,5)'], ['cs-CZ', 'Čeština (1 234,5)'], ['ru-RU', 'Русский (1 234,5)'], ['uk-UA', 'Українська (1 234,5)']];
const panelLoc = () => { const l = String((typeof panel === 'object' && panel && panel.locale) || 'pl-PL'); return /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(l) ? l : 'pl-PL'; };
const PX = {
  pl: { nofile: 'Nie wybrano pliku', showhide: 'Pokaż / ukryj', ok: 'Dziękujemy – formularz został wysłany.', err: 'Nie udało się wysłać formularza. Spróbuj ponownie.', req:'To pole jest wymagane', f_email:'Podaj poprawny adres e-mail', f_url:'Podaj poprawny adres www (https://…)', f_tel:'Podaj poprawny numer telefonu', f_number:'Podaj liczbę', f_range:'Wartość poza dozwolonym zakresem' },
  en: { nofile: 'No file chosen', showhide: 'Show / hide', ok: 'Thank you – the form has been sent.', err: 'The form could not be sent. Please try again.', req:'This field is required', f_email:'Enter a valid e-mail address', f_url:'Enter a valid web address (https://…)', f_tel:'Enter a valid phone number', f_number:'Enter a number', f_range:'The value is outside the allowed range' },
  de: { nofile: 'Keine Datei ausgewählt', showhide: 'Anzeigen / verbergen', ok: 'Danke – das Formular wurde gesendet.', err: 'Das Formular konnte nicht gesendet werden. Bitte erneut versuchen.', req:'Dieses Feld ist erforderlich', f_email:'Bitte eine gültige E-Mail-Adresse eingeben', f_url:'Bitte eine gültige Webadresse eingeben (https://…)', f_tel:'Bitte eine gültige Telefonnummer eingeben', f_number:'Bitte eine Zahl eingeben', f_range:'Der Wert liegt außerhalb des zulässigen Bereichs' },
  fr: { nofile: 'Aucun fichier choisi', showhide: 'Afficher / masquer', ok: 'Merci – le formulaire a été envoyé.', err: 'Le formulaire n’a pas pu être envoyé. Veuillez réessayer.', req:'Ce champ est obligatoire', f_email:'Saisissez une adresse e-mail valide', f_url:'Saisissez une adresse web valide (https://…)', f_tel:'Saisissez un numéro de téléphone valide', f_number:'Saisissez un nombre', f_range:'La valeur est hors de la plage autorisée' },
  es: { nofile: 'Ningún archivo seleccionado', showhide: 'Mostrar / ocultar', ok: 'Gracias: el formulario se ha enviado.', err: 'No se pudo enviar el formulario. Inténtalo de nuevo.', req:'Este campo es obligatorio', f_email:'Introduce un correo electrónico válido', f_url:'Introduce una dirección web válida (https://…)', f_tel:'Introduce un número de teléfono válido', f_number:'Introduce un número', f_range:'El valor está fuera del rango permitido' },
  it: { nofile: 'Nessun file selezionato', showhide: 'Mostra / nascondi', ok: 'Grazie – il modulo è stato inviato.', err: 'Impossibile inviare il modulo. Riprova.', req:'Questo campo è obbligatorio', f_email:'Inserisci un indirizzo e-mail valido', f_url:'Inserisci un indirizzo web valido (https://…)', f_tel:'Inserisci un numero di telefono valido', f_number:'Inserisci un numero', f_range:'Il valore è fuori dall’intervallo consentito' },
  cs: { nofile: 'Nebyl vybrán žádný soubor', showhide: 'Zobrazit / skrýt', ok: 'Děkujeme – formulář byl odeslán.', err: 'Formulář se nepodařilo odeslat. Zkuste to znovu.', req:'Toto pole je povinné', f_email:'Zadejte platnou e-mailovou adresu', f_url:'Zadejte platnou webovou adresu (https://…)', f_tel:'Zadejte platné telefonní číslo', f_number:'Zadejte číslo', f_range:'Hodnota je mimo povolený rozsah' },
  ru: { nofile: 'Файл не выбран', showhide: 'Показать / скрыть', ok: 'Спасибо – форма отправлена.', err: 'Не удалось отправить форму. Попробуйте ещё раз.', req:'Это поле обязательно', f_email:'Введите корректный адрес электронной почты', f_url:'Введите корректный веб-адрес (https://…)', f_tel:'Введите корректный номер телефона', f_number:'Введите число', f_range:'Значение вне допустимого диапазона' },
  uk: { nofile: 'Файл не вибрано', showhide: 'Показати / сховати', ok: 'Дякуємо – форму надіслано.', err: 'Не вдалося надіслати форму. Спробуйте ще раз.', req:'Це поле обов’язкове', f_email:'Введіть коректну адресу електронної пошти', f_url:'Введіть коректну веб-адресу (https://…)', f_tel:'Введіть коректний номер телефону', f_number:'Введіть число', f_range:'Значення поза допустимим діапазоном' }
};
const pxt = k => (PX[panelLoc().slice(0, 2)] || PX.en)[k];
/* typy elementów, których wartości wysyła przycisk z akcją „wyślij formularz” */
const SUBMIT_TYPES = new Set(['input', 'textarea', 'select', 'checkbox', 'radio', 'switch', 'slider', 'date', 'time', 'calendar', 'password', 'search', 'colorpick', 'fileinput', 'range', 'rating', 'checklist', 'radiogroup', 'formula']);
/* walidacja przy wysyłce: które pola mogą być wymagane i które mają format (e-mail, telefon…) */
const VALIDATABLE = new Set(['input', 'textarea', 'password', 'search', 'checkbox', 'radio', 'switch', 'date', 'time', 'fileinput', 'checklist', 'radiogroup', 'rating']);
const FORMAT_TYPES = new Set(['input', 'textarea', 'search']);
const pbTypeAttr = (el, exp) => {
  if (!exp || !SUBMIT_TYPES.has(el.type)) return '';
  let s = ` data-pbtype="${el.type}"`;
  if (VALIDATABLE.has(el.type)) {
    const m = String(el.vmsg || '').trim();
    if (el.required) s += ` data-pbreq="${esc(m || pxt('req'))}"`;
    if (FORMAT_TYPES.has(el.type) && ['email', 'url', 'tel', 'number'].includes(el.validate))
      s += ` data-pbfmt="${el.validate}" data-pbfmsg="${esc(m || pxt('f_' + el.validate))}"` + (el.validate === 'number' ? ` data-pbmin="${esc(String(el.vmin ?? '').trim())}" data-pbmax="${esc(String(el.vmax ?? '').trim())}" data-pbrng="${esc(pxt('f_range'))}"` : '');
  }
  return s;
};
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
const safeUrl = u => /^(javascript:|vbscript:|data:text\/html)/i.test(String(u || '').replace(/[\u0000-\u0020\u00a0]+/g, '')) ? '' : String(u || '').trim();   // białe i sterujące znaki w schemacie (java\tscript:) też są odrzucane
const toHex = c => {
  c = String(c || '').trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + [...c.slice(1)].map(x => x + x).join('');
  return '#ffffff';
};
