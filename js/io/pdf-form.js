'use strict';
/* =====================================================================
   FORMULARZ W PDF: pola tekstowe, listy i pola zaznaczane działają w czytniku PDF, a wypełniony plik da się zapisać.
   Ramka pola jest zwykłym rysunkiem strony (svg-export.js), a na niej leży pole PDF z samą wartością. Czego PDF nie zna
   (suwak, gwiazdki, podpis, plik), zostaje narysowane.
   ===================================================================== */
const FORM_TYPES = new Set(['input', 'textarea', 'select', 'checkbox', 'radio', 'switch', 'date', 'time', 'password', 'search', 'checklist', 'radiogroup']);
const formCards = all => (all ? tabs : [{ id:activeTab }]).map(t => t.id === activeTab ? elements : t.elements);
const formAny = all => formCards(all).some(l => l.some(e => FORM_TYPES.has(e.type) && !isOut(e)));
const PF_PAD = 8 / 3;   // czytniki PDF same odsuwają tekst od brzegu pola o 2 punkty

/* zbiera pola w czasie rysowania karty; pole pod zasłoną, zdjęciem lub oknem zostaje rysunkiem, bo pola PDF leżą zawsze na wierzchu */
function pdfFields(list) {
  const solid = e => e.type === 'blur' || e.type === 'image' || (['box', 'window'].includes(e.type) && e.bgColor && !/^transparent$|^#[0-9a-f]{6}00$/i.test(e.bgColor));
  const over = (a, b) => { const x = a.x + a.w / 2, y = a.y + a.h / 2; return x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; };
  const free = e => !(+e.rot % 360) && !e.tiltX && !e.tiltY, ok = new Set(list.filter((e, i) => FORM_TYPES.has(e.type) && free(e) && !list.slice(i + 1).some(b => solid(b) && over(e, b))));
  return { out:[], on:e => ok.has(e), reset:list.filter(e => e.type === 'button' && e.action === 'reset' && free(e)), missed() { const got = new Set(this.out.map(f => f.el)); return list.some(e => SUBMIT_TYPES.has(e.type) && !got.has(e)); } };
}
/* zapis daty z przeglądarki (np. 24.12.2026) jako wzór dla czytnika; '' = nietypowy, wtedy pole przyjmuje dowolny tekst */
const formDate = () => { const s = new Intl.DateTimeFormat(undefined, { timeZone:'UTC' }).formatToParts(new Date(Date.UTC(2026, 0, 2))).map(p => ({ day:'d', month:'m' })[p.type] ? ({ day:'d', month:'m' })[p.type].repeat(p.value.length) : p.type === 'year' ? 'y'.repeat(p.value.length) : p.value).join(''); return /^[dmy./ -]+$/.test(s) ? s : ''; };

/* krój do wpisywania ma 8-bitowe kody, bo tylko taki przyjmują wszystkie czytniki: litery zachodnie i polskie albo cyrylica, zależnie od języka panelu */
function pdfFormCodes(loc) {
  const map = new Map(), cyr = /^(uk|ru|be|bg|sr|mk)/i.test(loc), dec = new TextDecoder('windows-1252'); for (let c = 32; c < 256; c++) if (c !== 127) map.set(c, dec.decode(new Uint8Array([c])));
  const rare = '¤¦¨ª¬¯´¸¹º¶ƒˆ˜†‡¼¾¢¥ÐðÞþ', free = [0x81, 0x8d, 0x8f, 0x90, 0x9d, ...[...map].filter(([, s]) => rare.includes(s)).map(([c]) => c)], pl = 'ąćęłńśźżĄĆĘŁŃŚŹŻ';
  if (cyr) for (let c = 0xc0; c < 256; c++) if (!free.includes(c)) free.push(c);
  const diff = [...(cyr ? 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдежзийклмнопрстуфхцчшщъыьэюяЁёІіЇїЄєҐґЈјЉљЊњЂђЋћЏџ' : pl + 'čďěňřťůőűČŘŮŐ')].slice(0, free.length).map((s, i) => [free[i], s]); diff.forEach(([c, s]) => map.set(c, s));
  return { map, diff:diff.sort((a, b) => a[0] - b[0]), code:new Map([...map].map(([c, s]) => [s, c])) };
}
const PF_MARK = { '\u0328':'ogonek', '\u0301':'acute', '\u0307':'dotaccent', '\u030c':'caron', '\u030a':'ring', '\u030b':'hungarumlaut' };
const pfGlyph = s => { const n = s.normalize('NFD'); return s === 'ł' ? 'lslash' : s === 'Ł' ? 'Lslash' : n.length === 2 && /[a-z]/i.test(n[0]) && PF_MARK[n[1]] ? n[0] + PF_MARK[n[1]] : 'uni' + s.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'); };

/* pola całego pliku: nazwy, wspólne wartości i kroje */
function pdfForm(file, W, book, loc) {
  const fields = [], names = new Set(), byKey = new Map(), fonts = new Map(), codes = pdfFormCodes(loc), hex = (v, n) => v.toString(16).padStart(n, '0');
  const uniq = s => { const b = String(s || '').trim().replace(/[.\s]+/g, '_') || 'pole'; let n = b; for (let i = 2; names.has(n); i++) n = b + '_' + i; names.add(n); return n; };   // kropka w nazwie pola oznacza w PDF pole w polu
  /* wygląd wartości: ten sam rysunek co na panelu */
  const look = async (svg, [x, y, w, h], mc) => { const c = svg ? await W.draw(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" font-family="'Segoe UI',Arial,sans-serif">${svg}</svg>`, [1, 0, 0, -1, -x, y + h]) : ''; return file.add(`<</Type/XObject/Subtype/Form/BBox[0 0 ${pfN(w)} ${pfN(h)}]/Resources ${file.R} 0 R>>`, mc ? `/Tx BMC\n${c}\nEMC` : c); };
  const font = async cs => {
    for (const { fd } of book ? book.stack(cs.family, cs.weight, cs.italic) : []) { const f = await book.load(fd); if (!f || !f.ttf || (f.vari && !f.regular) || !f.glyph(97)) continue; if (!fonts.has(f)) fonts.set(f, 'PB' + (fonts.size + 1)); return fonts.get(f); }
    return 'Helv';
  };
  const embed = f => {
    const list = [...codes.map].map(([c, s]) => [c, s.charCodeAt(0), f.glyph(s.charCodeAt(0))]).filter(k => k[2]), uni = [...new Map(list.map(k => [k[1], k[2]]))].sort((a, b) => a[0] - b[0]).concat([[65535, 0]]), n = uni.length, e = Math.floor(Math.log2(n)), len = 16 + n * 8, cm = new DataView(new ArrayBuffer(12 + len));
    // tabela znaków: czytnik znajduje w niej literę po jej nazwie
    [0, 1, 3, 1, 0, 12, 4, len, 0, n * 2, 2 << e, e, n * 2 - (2 << e)].forEach((v, i) => cm.setUint16(i * 2, v)); uni.forEach(([c, g], i) => { cm.setUint16(26 + i * 2, c); cm.setUint16(28 + n * 2 + i * 2, c); cm.setUint16(28 + n * 4 + i * 2, c === 65535 ? 1 : (g - c) & 65535); });
    const data = pdfSubset(f, list.map(k => k[2]), new Uint8Array(cm.buffer)), ff = file.add(`<</Length1 ${data.length}>>`, data), nm = '/PBFORM+' + f.name.replace(/[^\w-]/g, ''), wd = new Map(list.map(k => [k[0], f.width(k[2])]));
    const de = file.add(`<</Type/FontDescriptor/FontName${nm}/Flags 32/FontBBox[${f.bbox.map(Math.round).join(' ')}]/ItalicAngle ${pfN(f.angle)}/Ascent ${Math.round(f.asc)}/Descent ${Math.round(f.desc)}/CapHeight ${Math.round(f.asc * .75)}/StemV 80/FontFile2 ${ff} 0 R>>`);
    const all = [...codes.map].sort((a, b) => a[0] - b[0]), part = []; for (let i = 0; i < all.length; i += 100) { const p = all.slice(i, i + 100); part.push(`${p.length} beginbfchar\n${p.map(([c, s]) => `<${hex(c, 2)}><${hex(s.charCodeAt(0), 4)}>`).join('\n')}\nendbfchar`); }
    const tu = file.add('<<>>', `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CMapName/PB-Form def\n/CMapType 2 def\n1 begincodespacerange\n<00><ff>\nendcodespacerange\n${part.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`);
    return file.add(`<</Type/Font/Subtype/TrueType/BaseFont${nm}/FirstChar 32/LastChar 255/Widths[${[...Array(224).keys()].map(i => pfN(wd.get(i + 32) || 0)).join(' ')}]/FontDescriptor ${de} 0 R/Encoding<</Type/Encoding/BaseEncoding/WinAnsiEncoding/Differences[${codes.diff.map(([c, s]) => `${c}/${pfGlyph(s)}`).join(' ')}]>>/ToUnicode ${tu} 0 R>>`);
  };
  const field = (key, name, dict) => { let f = key && byKey.get(key); if (!f) { f = { name:uniq(name), dict, kids:[], opts:[], on:-1 }; fields.push(f); if (key) byKey.set(key, f); } return f; };
  const rect = (m, [x, y, w, h]) => { const [x0, y1] = pmPt(m, x, y), [x1, y0] = pmPt(m, x + w, y + h); return `/Rect[${[x0, y0, x1, y1].map(pfN).join(' ')}]`; };
  const widget = (f, page, dict) => { const id = file.add(''); f.kids.push({ id, dict:`/Type/Annot/Subtype/Widget/F 4/P ${page} 0 R${dict}` }); return id; };
  const js = s => `<</S/JavaScript/JS(${s.replace(/[()\\]/g, '\\$&')})>>`;
  return {
    get count() { return fields.length; },
    /* pola jednej karty; zwraca numery pól do listy na stronie */
    async page(card, got, m, page) {
      const ids = [], here = new Set(), nth = new Map();
      for (const q of got.out) {
        const el = q.el, i = nth.get(el) || 0, req = el.required ? 2 : 0; nth.set(el, i + 1); let f;
        const key = el.shared ? `s|${el.shared}|${el.type}|` : '';   // wspólny element na kilku kartach to jedno pole: wpisana wartość pojawia się wszędzie
        if (q.kind === 'radio') {
          const one = el.type === 'radio'; f = field(key && !one ? key : `r|${card}|${one ? 'g' + (el.group || 'grupa1') : el.id}`, one ? el.group || 'grupa1' : el.aiId, `/FT/Btn/Ff ${(1 << 15) + (1 << 14) + req}`);
          const again = key && !one && f.card !== undefined && f.card !== card, n = again ? i : f.opts.length; if (!again) { f.card = card; f.radio = true; f.opts.push(q.label); if (q.on) f.on = n; }
          ids.push(widget(f, page, `${rect(m, q.box)}/TU ${pfHex(q.label)}/AP<</N<</${n} ${await look(q.svg[1], q.box)} 0 R/Off ${await look(q.svg[0], q.box)} 0 R>>>>`)); f.kids[f.kids.length - 1].n = n;
        } else if (q.kind === 'check') {
          const st = q.on ? '/Yes' : '/Off', many = el.type === 'checklist'; f = field(key && key + i, many ? `${el.aiId}_${i + 1}` : el.aiId, `/FT/Btn/Ff ${many ? 0 : req}/V${st}/DV${st}/TU ${pfHex(el.ariaLabel && !many ? el.ariaLabel : q.label)}`);
          ids.push(widget(f, page, `${rect(m, q.box)}/AS${st}/AP<</N<</Yes ${await look(q.svg[1], q.box)} 0 R/Off ${await look(q.svg[0], q.box)} 0 R>>>>`));
        } else {
          const v = pfHex(q.value), tip = el.ariaLabel || q.hint || el.aiId, flag = req + (q.kind === 'area' ? 1 << 12 : q.kind === 'secret' ? 1 << 13 : 0), size = q.cs.size * Math.abs(m[3]), fmt = q.kind === 'date' ? formDate() : '';
          const aa = fmt ? `/AA<</F ${js(`AFDate_FormatEx("${fmt}");`)}/K ${js(`AFDate_KeystrokeEx("${fmt}");`)}>>` : q.kind === 'time' ? `/AA<</F ${js('AFTime_FormatEx("HH:MM");')}/K ${js('AFTime_KeystrokeEx("HH:MM");')}>>` : '';
          f = field(key, el.aiId, q.kind === 'select' ? `/FT/Ch/Ff ${(1 << 17) + req}/Opt[${q.opts.map(pfHex).join('')}]/V ${v}/DV ${v}/TU ${pfHex(tip)}` : `/FT/Tx/Ff ${flag}${q.kind === 'secret' ? '' : `/V ${v}/DV ${v}`}/TU ${pfHex(tip)}${aa}`);
          const c = pdfColor(q.cs.color); ids.push(widget(f, page, `${rect(m, q.box)}/DA(/${await font(q.cs)} ${pfN(size)} Tf ${(c ? c.rgb : [0, 0, 0]).map(pfN).join(' ')} rg)/Q ${q.align}/AP<</N ${await look(q.kind === 'secret' ? '' : q.svg, q.box, true)} 0 R>>`));
        }
        here.add(f);
      }
      for (const el of got.reset) {
        const box = [el.x, el.y, el.w, el.h], f = field('', el.aiId, () => `/FT/Btn/Ff ${1 << 16}/TU ${pfHex(el.ariaLabel || el.label || '')}`); f.push = true;
        const id = widget(f, page, ''), k = f.kids[0], ap = await look('', box), base = k.dict; k.dict = () => `${base}${rect(m, box)}/H/N/AP<</N ${ap} 0 R>>/A<</S/ResetForm${el.allCards ? '' : `/Fields[${[...here].map(x => pfHex(x.name)).join('')}]`}>>`; ids.push(id);
      }
      return ids;
    },
    /* domyka pola na końcu, gdy wiadomo już, ile miejsc ma każde z nich */
    finish() {
      if (!fields.length) return ''; const val = v => typeof v === 'function' ? v() : v, roots = fields.map(f => {
        const st = f.on < 0 ? '/Off' : '/' + f.on, d = `/T ${pfHex(f.name)}${val(f.dict)}${f.radio ? `/V${st}/DV${st}/Opt[${f.opts.map(pfHex).join('')}]` : ''}`;
        if (f.kids.length === 1 && !f.radio) { file.objs[f.kids[0].id - 1].dict = `<<${d}${val(f.kids[0].dict)}>>`; return f.kids[0].id; }
        const id = file.add(`<<${d}/Kids[${f.kids.map(k => k.id + ' 0 R').join(' ')}]>>`); f.kids.forEach(k => { file.objs[k.id - 1].dict = `<</Parent ${id} 0 R${val(k.dict)}${f.radio ? `/AS${k.n === f.on ? '/' + k.n : '/Off'}` : ''}>>`; }); return id;
      });
      const own = [...fonts].map(([f, n]) => `/${n} ${embed(f)} 0 R`).join('');
      return `/AcroForm<</Fields[${roots.map(i => i + ' 0 R').join(' ')}]/DA(/Helv 0 Tf 0 g)/DR<</Font<</Helv<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>${own}>>>>>>`;
    }
  };
}
