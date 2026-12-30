'use strict';
/* =====================================================================
   WŁASNE KROJE PISMA
   Element wskazuje krój tylko nazwą (fontFamily). Nazwa spoza listy FONTS oznacza własny krój, a jego pliki leżą tam gdzie zdjęcia:
   imgs['font:Nazwa'] = JSON [{ w:'400' lub '100 900', i:0|1, d:'data:font/…;base64,…' }]. Dzięki temu autozapis, kopie zapasowe,
   szablony, komponenty i pliki projektu obejmują kroje tą samą drogą co zdjęcia.
   ===================================================================== */
const FONT_KEY = 'panelbuilder_fonts', FONT_MAX = 8 * 1024 * 1024, FONT_PRE = 'font:';
const FONT_FILES = /\.(ttf|otf|woff2?)$/i, FONT_DATA = /^data:font\/(ttf|otf|woff2?);base64,[A-Za-z0-9+/]+=*$/;
const fontData = new Map(), fontLive = new Map();   // nazwa → odmiany; nazwa → FontFace dodane do strony
const fontIs = k => String(k).startsWith(FONT_PRE);
const fontSafe = s => String(s).replace(/[^\w\s-]/g, '');   // tak samo nazwę czyści textCss
const fontNames = list => [...new Set(list.map(e => e.fontFamily).filter(n => typeof n === 'string' && n && !FONTS.includes(n)))];
const fontKeys = list => fontNames(list).map(n => FONT_PRE + n);
const fontSaved = () => { try { const l = JSON.parse(localStorage.getItem(FONT_KEY)); return Array.isArray(l) ? l.filter(n => typeof n === 'string' && n && !FONTS.includes(n)) : []; } catch { return []; } };
const fontStoreList = l => { try { localStorage.setItem(FONT_KEY, JSON.stringify([...new Set(l)])); } catch {} };
// lista w inspektorze: wczytane przez użytkownika i te, które przyszły z projektem
const fontMine = () => [...new Set([...fontSaved().filter(n => fontData.has(n)), ...fontNames(allElements())])].sort((a, b) => a.localeCompare(b));
const fontBytes = d => { const b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const fontUrl = (buf, kind) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return `data:font/${kind};base64,` + btoa(s); };

/* zapisuje krój w pamięci programu; replace = plik wybrany przez użytkownika zastępuje tę samą odmianę, dane z projektu tylko dokładają brakujące */
function fontReg(key, json, replace) {
  const name = key.slice(FONT_PRE.length); let add; try { add = JSON.parse(json); } catch { return; }
  // dane z cudzego projektu trafiają potem do stylów strony, więc przechodzi tylko dokładnie taki zapis
  add = (Array.isArray(add) ? add : []).filter(f => f && /^\d{1,4}( \d{1,4})?$/.test(f.w) && FONT_DATA.test(f.d)).map(f => ({ w:String(f.w), i:f.i ? 1 : 0, d:f.d }));
  const old = fontData.get(name) || [], same = (a, b) => a.w === b.w && a.i === b.i, fresh = add.filter(f => { const o = old.find(x => same(x, f)); return !o || (replace && o.d !== f.d); });
  if (!name || !fresh.length) return;
  const all = [...old.filter(o => !fresh.some(f => same(o, f))), ...fresh].sort((a, b) => a.i - b.i || parseInt(a.w) - parseInt(b.w));
  fontData.set(name, all); imgs[key] = JSON.stringify(all); imgSaved.delete(key);
  (fontLive.get(name) || []).forEach(f => document.fonts.delete(f));
  fontLive.set(name, all.map(f => { try { const x = new FontFace(fontSafe(name), fontBytes(f.d), { weight:f.w, style:f.i ? 'italic' : 'normal' }); document.fonts.add(x); x.load().catch(() => {}); return x; } catch (err) { pbWarn('krój', err); return null; } }).filter(Boolean));
}
const addImg = (k, v) => { if (fontIs(k)) fontReg(k, v); else if (!imgs[k]) regImg(k, v); };

/* ---------- style dołączane do zapisywanych plików ---------- */
const fontRule = n => (fontData.get(n) || []).map(f => `@font-face{font-family:'${fontSafe(n)}';font-weight:${f.w};font-style:${f.i ? 'italic' : 'normal'};src:url(${f.d})}`).join('\n');
const fontCss = list => fontNames(list).map(fontRule).filter(Boolean).join('\n');
const fontTag = list => { const c = fontCss(list); return c ? `\n<style id="pb-fonts">\n${c}\n</style>` : ''; };
const fontSvg = list => fontNames(list).map(fontRule).filter(Boolean).map(c => `<style data-pbfont="">${c}</style>`).join('');
// kilka ekranów w jednym SVG: każdy krój tylko raz
const fontOnce = svg => { const seen = new Set(); return svg.replace(/<style data-pbfont="">[^<]*<\/style>/g, s => seen.has(s) ? '' : (seen.add(s), s)); };
// zapisana strona ma kroje w stylach, a nie w danych projektu – przy wczytywaniu wracają stąd
function fontFromPage(doc) {
  const st = doc.getElementById('pb-fonts'); if (!st) return;
  for (const m of st.textContent.matchAll(/@font-face\{font-family:'([^']+)';font-weight:([\d ]+);font-style:(\w+);src:url\(([^)]+)\)\}/g)) fontReg(FONT_PRE + m[1], JSON.stringify([{ w:m[2], i:m[3] === 'italic' ? 1 : 0, d:m[4] }]));
}

/* ---------- odczyt pliku ---------- */
const fontClean = s => fontSafe(String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L')).replace(/\s+/g, ' ').trim().slice(0, 60);
/* WOFF i WOFF2 mają tabele spakowane, więc nazwa i odmiana pochodzą z nazwy pliku, np. Lato-BoldItalic lub lato-v24-latin-700italic */
function fontFromName(file) {
  const base = file.replace(/\.\w+$/, ''), cut = base.search(/[-_ ]v\d+[-_ ]|[-_ ]?\[|[-_ ]?(variable|vf)\b|[-_ ]((extra|ultra|semi|demi)?[-_ ]?(light|bold)|thin|hairline|regular|normal|book|medium|black|heavy|italic|oblique|[1-9]00)/i), rest = cut > 0 ? base.slice(cut) : '', n = /[1-9]00/.exec(rest);
  const name = (cut > 0 ? base.slice(0, cut) : base).replace(/[-_]+/g, ' ').trim();
  return { name:name.charAt(0).toUpperCase() + name.slice(1), w:/\[|variable|vf\b/i.test(rest) ? '100 900' : n ? n[0] : String(pdfWeight(rest)), i:/italic|oblique/i.test(rest) ? 1 : 0 };
}
function fontMeta(buf, file) {
  const v = new DataView(buf), tag = p => String.fromCharCode(...new Uint8Array(buf, p, 4)), sig = tag(0), byName = fontFromName(file);
  if (sig === 'wOFF' || sig === 'wOF2') return { ...byName, kind:sig === 'wOFF' ? 'woff' : 'woff2' };
  if (sig !== 'OTTO' && sig !== 'true' && v.getUint32(0) !== 0x10000) return null;
  const t = {}; for (let i = 0; i < v.getUint16(4); i++) { const q = 12 + i * 16; t[tag(q)] = v.getUint32(q + 8); }
  const o2 = t['OS/2'], head = t.head; if (o2 && (v.getUint16(o2 + 8) & 15) === 2) return { locked:true };
  const names = {}; if (t.name) {
    const p = t.name, s = p + v.getUint16(p + 4);
    for (let i = 0; i < v.getUint16(p + 2); i++) {
      const q = p + 6 + i * 12, id = v.getUint16(q + 6); if ((id !== 1 && id !== 16) || v.getUint16(q) !== 3) continue;
      const en = v.getUint16(q + 4) === 0x409; if (names[id] && !en) continue;
      let o = ''; for (let j = 0; j < v.getUint16(q + 8); j += 2) o += String.fromCharCode(v.getUint16(s + v.getUint16(q + 10) + j)); names[id] = o;
    }
  }
  let w = String(clamp(o2 ? v.getUint16(o2 + 4) : 400, 1, 1000)); const i = (o2 && v.getUint16(o2 + 62) & 1) || (head && v.getUint16(head + 44) & 2) ? 1 : 0;
  if (t.fvar) { const p = t.fvar, a = p + v.getUint16(p + 4), z = v.getUint16(p + 10); for (let k = 0; k < v.getUint16(p + 8); k++) if (tag(a + k * z) === 'wght') w = `${v.getInt16(a + k * z + 4)} ${v.getInt16(a + k * z + 12)}`; }
  return { name:names[16] || names[1] || byName.name, w, i, kind:sig === 'OTTO' ? 'otf' : 'ttf' };
}
/* Krój o nazwie z listy programu (np. Roboto) dostaje dopisek, bo sama nazwa oznacza krój zainstalowany na komputerze czytelnika */
function fontNameFor(raw) {
  let n = fontClean(raw) || 'Kroj'; const low = n.toLowerCase(); if (FONTS.some(f => f.toLowerCase() === low)) n += ' Web';
  return [...fontData.keys()].find(k => k.toLowerCase() === n.toLowerCase()) || n;
}
async function fontAdd(files) {
  const names = new Set(), bad = []; let locked = false, big = false;
  for (const f of files) {
    try {
      if (f.size > FONT_MAX) { big = true; throw new Error('rozmiar'); }
      const buf = await f.arrayBuffer(), m = fontMeta(buf, f.name); if (m && m.locked) { locked = true; throw new Error('licencja'); } if (!m) throw new Error('format');
      await new FontFace('pbcheck', buf.slice(0)).load();   // uszkodzony plik odrzuca sama przeglądarka
      const name = fontNameFor(m.name); fontReg(FONT_PRE + name, JSON.stringify([{ w:m.w, i:m.i, d:fontUrl(buf, m.kind) }]), true); names.add(name);
    } catch (err) { pbWarn('krój', err); bad.push(f.name); }
  }
  const why = () => big ? 'Plik kroju jest za duży – limit to 8 MB' : locked ? 'Twórca tego kroju zabronił dołączania go do plików' : 'Nie udało się wczytać kroju – wybierz plik TTF, OTF, WOFF lub WOFF2';
  if (!names.size) { if (bad.length) toast(why()); return; }
  fontStoreList([...fontSaved(), ...names]); const first = [...names][0], els = ui.live ? [] : selected().filter(e => HAS_TEXT.includes(e.type) && !isLock(e));
  if (els.length) { els.forEach(e => { e.fontFamily = first; }); commit(); }
  refresh(); toast(bad.length ? why() : 'Wczytano krój: ' + [...names].join(', '));
  try { await imgStore([...names].map(n => FONT_PRE + n)); } catch { if (!els.length) toast('Przeglądarka nie zapamięta tego kroju – zostanie tylko w pliku projektu'); }
}
function fontPick() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.ttf,.otf,.woff,.woff2'; inp.multiple = true;
  inp.onchange = () => { if (inp.files.length) fontAdd([...inp.files]); }; inp.click();
}
/* Dane zostają w pamięci i w bazie do zwykłego sprzątania, żeby działało cofanie, a szablony i kopie nie straciły kroju */
async function fontDrop(name) {
  if (!await askDel('Usunąć ten krój z listy?', name, 'Teksty, które go używają, dostaną krój Segoe UI.')) return;
  fontStoreList(fontSaved().filter(n => n !== name)); stashTab(); const swap = l => l.filter(e => e.fontFamily === name).map(e => { e.fontFamily = 'Segoe UI'; }).length;
  tabs.filter(t => t.id !== activeTab).forEach(t => { if (swap(t.elements) && t.hist[t.hi]) t.hist[t.hi] = JSON.stringify({ panel:t.panel, elements:t.elements, nextId:t.nextId }); });
  swap(elements); commit(); autosave(); refresh();
}
/* pola pod listą krojów w inspektorze */
function fontHtml(e) {
  const n = e.fontFamily, own = typeof n === 'string' && n && !FONTS.includes(n);
  return `<div class="flex gap-2"><button class="btn flex-1" data-act="fontadd" title="Pliki TTF, OTF, WOFF lub WOFF2. Możesz wybrać od razu kilka odmian, np. zwykłą i pogrubioną.">Wczytaj krój z pliku</button>${own ? `<button class="btn" data-act="fontdel" title="Usuń krój z listy" aria-label="Usuń krój z listy">${ic('trash', 'w-3.5 h-3.5')}</button>` : ''}</div>` +
    (own && !fontData.has(n) ? '<p class="text-[10px] leading-snug text-amber-400">⚠ Brakuje pliku tego kroju – wczytaj go, inaczej tekst będzie miał krój zastępczy.</p>' : '');
}

/* ---------- PDF: te same pola, które oddaje queryLocalFonts ---------- */
const fontStyle = f => { const w = / /.test(f.w) ? 400 : +f.w, s = { 1:'Thin', 2:'ExtraLight', 3:'Light', 4:'Regular', 5:'Medium', 6:'SemiBold', 7:'Bold', 8:'ExtraBold', 9:'Black' }[clamp(Math.round(w / 100), 1, 9)]; return f.i ? (s === 'Regular' ? 'Italic' : s + ' Italic') : s; };
const fontBook = () => [...fontData].map(([n, l]) => [fontSafe(n), l.map(f => { const style = fontStyle(f); return { own:true, packed:/^data:font\/woff/.test(f.d), family:fontSafe(n), style, fullName:n + ' ' + style, postscriptName:n + '-' + style, blob:async () => new Blob([fontBytes(f.d)]) }; })]);
