'use strict';
/* =====================================================================
   SZABLONY RYSUNKU TECHNICZNEGO: arkusze A3 i A4 (poziomo i pionowo) z ramką, oznaczeniami stref, tabliczką rysunkową
   oraz przykładową płytą z wymiarami (narzędzia „Wymiar”, „Kąt” i „Promień”; skala w panelu – liczby pokazują prawdziwe milimetry).
   ===================================================================== */
(function () {
  const dict = {};
  const T = (pl, en) => { if (en) dict[pl] = en; return pl; };
  const E = (type, aiId, aiNote, x, y, w, h, label, extra) => ({ type, aiId, aiNote, x, y, w, h, label: label || '', ...(extra || {}) });
  const txt = (id, x, y, w, h, t, o) => E('text', id, '', x, y, w, h, t, { fontSize:13, textColor:'#111827', ...o });
  const box = (id, x, y, w, h, o) => E('box', id, '', x, y, w, h, '', { borderWidth:0, radius:0, bgColor:'transparent', ...o });
  const tick = (id, x, y, w, h) => E('shape', id, '', x, y, w, h, '', { shape:'rect', stroke:'transparent', strokeWidth:0, bgColor:'#111827', radius:0 });
  const INK = '#111827';
  /* wymiary liniowe / kątowe / promienia z punktów (te same obliczenia co narzędzia rysowania: margines linii = 10 px) */
  const D = (id, x1, y1, x2, y2, o) => E('dim', id, 'Wymiar', Math.min(x1, x2) - 10, Math.min(y1, y2) - 10, Math.abs(x2 - x1) + 20, Math.abs(y2 - y1) + 20, '',
    { fx:x1 > x2, fy:y1 > y2, stroke:INK, strokeWidth:1.5, dash:'solid', fontSize:14, fontFamily:'Arial', ext:40, ah:10, side:1, dec:0, ...o });
  const A = (id, x1, y1, x2, y2, ang) => E('dimang', id, 'Wymiar kąta', Math.min(x1, x2) - 10, Math.min(y1, y2) - 10, Math.abs(x2 - x1) + 20, Math.abs(y2 - y1) + 20, '',
    { fx:x1 > x2, fy:y1 > y2, stroke:INK, strokeWidth:1.5, dash:'solid', fontSize:14, fontFamily:'Arial', ext:45, ah:10, ang, dec:0 });
  const R = (id, x1, y1, x2, y2, o) => E('dimrad', id, 'Wymiar promienia', Math.min(x1, x2) - 10, Math.min(y1, y2) - 10, Math.abs(x2 - x1) + 20, Math.abs(y2 - y1) + 20, '',
    { fx:x1 > x2, fy:y1 > y2, stroke:INK, strokeWidth:1.5, dash:'solid', fontSize:14, fontFamily:'Arial', ext:25, ah:10, dia:false, dec:0, ...o });

  /* Arkusz: w, h w px (96 DPI: A3 = 1587 × 1123, A4 = 1123 × 794); scale = „1:n”; płyta pw × ph mm, otwory ⌀hd w odległości ho mm od lewej, prawej i dolnej krawędzi */
  function sheet(cfg) {
    const { id, fmt, w: W, h: H, scale, pw, ph, ho, hd, px0, py0 } = cfg, den = +scale.split(':')[1], MM = 0.26458333 * den;   // 1 px = MM mm rzeczywistych
    const px = mm => +(mm / MM).toFixed(3);
    const FX = 76, FY = 19, FW = W - FX - 19, FH = H - 2 * FY;   // ramka: 20 mm z lewej, 5 mm pozostałe
    const els = [box('frame', FX, FY, FW, FH, { borderWidth:2, borderColor:INK })];

    /* strefy: cyfry u góry i na dole, litery po bokach (co ok. 185 px) */
    const cols = Math.max(2, Math.round(FW / 186)), rows = Math.max(2, Math.round(FH / 181)), cw = FW / cols, rh = FH / rows;
    for (let i = 0; i < cols; i++) {
      const cx = FX + i * cw;
      ['t', 'b'].forEach(s => els.push(txt('z' + s + i, cx, s === 't' ? 3 : FY + FH + 3, cw, 14, String(i + 1), { fontSize:11, textAlign:'center', textColor:'#475569' })));
      if (i) ['t', 'b'].forEach(s => els.push(tick('k' + s + i, Math.round(cx), s === 't' ? FY : FY + FH - 12, 1, 12)));
    }
    for (let i = 0; i < rows; i++) {
      const cy = FY + i * rh, L = String.fromCharCode(65 + i);
      [['l', FX - 24], ['r', FX + FW + 3]].forEach(([s, x]) => els.push(txt('zz' + s + i, x, Math.round(cy + rh / 2 - 8), s === 'l' ? 20 : 14, 16, L, { fontSize:11, textAlign:'center', textColor:'#475569' })));
      if (i) [['l', FX], ['r', FX + FW - 12]].forEach(([s, x]) => els.push(tick('kk' + s + i, x, Math.round(cy), 12, 1)));
    }

    /* przykładowa płyta z dwoma otworami */
    const PX = px0, PY = py0, PW = px(pw), PH = px(ph), PB_ = PY + PH, PR = PX + PW, HD = px(hd);
    const hole = (hid, mm) => { const cx = PX + px(mm), cy = PB_ - px(ho); return { cx, cy, el:E('shape', hid, 'Otwór', cx - HD / 2, cy - HD / 2, HD, HD, '', { shape:'ellipse', stroke:INK, strokeWidth:2, bgColor:'transparent' }) }; };
    const h1 = hole('hole1', ho), h2 = hole('hole2', pw - ho), k = Math.SQRT1_2;
    els.push(E('shape', 'plate', 'Płyta', PX, PY, PW, PH, '', { shape:'rect', stroke:INK, strokeWidth:2.5, bgColor:'transparent', radius:0 }), h1.el, h2.el,
      E('shape', 'axis1', '', h1.cx - HD, h1.cy - 1, HD * 2, 2, '', { shape:'rect', stroke:'transparent', strokeWidth:0, bgColor:'#94a3b8' }),
      // wymiary: łańcuch u dołu, wymiar całkowity, wysokość, położenie otworu, średnica, promień, kąt w rogu
      D('d_a', h1.cx, PB_, PX, PB_, { ext:46 }), D('d_b', h2.cx, PB_, h1.cx, PB_, { ext:46 }), D('d_c', PR, PB_, h2.cx, PB_, { ext:46 }),
      D('d_total', PR, PB_, PX, PB_, { ext:100 }),
      D('d_h', PR, PY, PR, PB_, { ext:70 }),
      D('d_y', PX, PB_, PX, h1.cy, { ext:60 }),
      D('d_dia', h2.cx - HD / 2, h2.cy, h2.cx + HD / 2, h2.cy, { ext:60, prefix:'⌀' }),
      R('d_rad', h1.cx, h1.cy, h1.cx - HD / 2 * k, h1.cy - HD / 2 * k),
      A('d_ang', PR, PY, PR - 130, PY, -90));

    /* tabliczka rysunkowa w prawym dolnym rogu (180 × 45 mm) */
    const TW = 680, LW = 390, RW = TW - LW, TX = FX + FW - TW, TY = FY + FH - 170, MW = 225;
    const cell = (cid, x, y, cwid, chei, label, value, big) => [
      box(cid + '_c', x, y, cwid, chei, { borderWidth:1, borderColor:INK }),
      txt(cid + '_l', x + 4, y + 2, cwid - 8, 12, label, { fontSize:9, textColor:'#64748b' }),
      txt(cid + '_v', x + 6, y + 14, cwid - 12, chei - 16, value, { fontSize:big ? 26 : 15, fontWeight:big ? '700' : '400', vMid:true })];
    els.push(box('tb', TX, TY, TW, 170, { borderWidth:2, borderColor:INK, bgColor:'#ffffff' }),
      ...cell('t_name', TX, TY, LW, 68, T('Nazwa', 'Title'), T('Płyta z otworami', 'Plate with holes'), true),
      ...cell('t_no', TX, TY + 68, LW, 34, T('Numer rysunku', 'Drawing number'), 'PB-001'),
      ...cell('t_mat', TX, TY + 102, MW, 34, T('Materiał', 'Material'), 'S235JR'),
      ...cell('t_qty', TX + MW, TY + 102, LW - MW, 34, T('Ilość', 'Quantity'), T('1 szt.', '1 pc.')),
      ...cell('t_note', TX, TY + 136, LW, 34, T('Uwagi', 'Notes'), T('Wymiary w mm', 'Dimensions in mm')),
      ...cell('t_au', TX + LW, TY, RW, 34, T('Opracował', 'Drawn by'), T('Imię i nazwisko', 'Name')),
      ...cell('t_ck', TX + LW, TY + 34, RW, 34, T('Sprawdził', 'Checked by'), T('Imię i nazwisko', 'Name')),
      ...cell('t_dt', TX + LW, TY + 68, RW, 34, T('Data', 'Date'), T('RRRR-MM-DD', 'YYYY-MM-DD')),
      ...cell('t_sc', TX + LW, TY + 102, RW / 2, 34, T('Skala', 'Scale'), scale),
      ...cell('t_sh', TX + LW + RW / 2, TY + 102, RW / 2, 34, T('Arkusz', 'Sheet'), '1/1'),
      ...cell('t_fm', TX + LW, TY + 136, RW, 34, T('Format', 'Format'), fmt));

    const orient = W >= H;
    return {
      id, cat:'Arkusze PDF', colors:[[T('Linie rysunku', 'Drawing lines'), INK], [T('Opisy', 'Captions'), '#64748b'], [T('Strefy arkusza', 'Sheet zones'), '#475569']],
      name:T(`Rysunek techniczny ${fmt} ${orient ? 'poziomo' : 'pionowo'}`, `Technical drawing ${fmt} ${orient ? 'landscape' : 'portrait'}`),
      desc:T(`Arkusz ${fmt} ${orient ? 'poziomo' : 'pionowo'}: ramka ze strefami, tabliczka rysunkowa oraz przykładowa płyta z wymiarami liniowymi, średnicą, promieniem i kątem w skali ${scale}.`,
        `${fmt} ${orient ? 'landscape' : 'portrait'} sheet: a frame with zones, a title block and a sample plate with linear dimensions, a diameter, a radius and an angle at ${scale}.`),
      panel:{ title:T('Rysunek techniczny', 'Technical drawing'), width:W, height:H, bgColor:'#ffffff', drawScale:scale, mobileMode:'scale', aiDescription:`Arkusz rysunku technicznego ${fmt} z tabliczką rysunkową i wymiarami.` },
      elements:els
    };
  }

  PB.examples = (PB.examples || []).concat([
    sheet({ id:'drawing-a3',   fmt:'A3', w:1587, h:1123, scale:'1:5', pw:1200, ph:500, ho:150, hd:40, px0:330, py0:250 }),
    sheet({ id:'drawing-a3-p', fmt:'A3', w:1123, h:1587, scale:'1:5', pw:600,  ph:900, ho:100, hd:40, px0:276, py0:250 }),
    sheet({ id:'drawing-a4',   fmt:'A4', w:1123, h:794,  scale:'1:2', pw:400,  ph:160, ho:50,  hd:20, px0:196, py0:130 }),
    sheet({ id:'drawing-a4-p', fmt:'A4', w:794,  h:1123, scale:'1:2', pw:240,  ph:300, ho:40,  hd:20, px0:186, py0:140 })
  ]);
  if (PB.i18n && PB.i18n.register) PB.i18n.register('en', 'English', { dict });
})();
