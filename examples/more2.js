'use strict';
/* =====================================================================
   DODATKOWE SZABLONY, CZĘŚĆ 2: 4 dashboardy, 3 arkusze A4, 2 ceniki, 2 sklepy.
   Zdjęcia to szare makiety do podmiany. Angielskie teksty rejestrowane obok (T(pl, en)).
   ===================================================================== */
(function () {
  const dict = {};
  const T = (pl, en) => { if (en) dict[pl] = en; return pl; };
  const E = (type, aiId, aiNote, x, y, w, h, label, extra) => ({ type, aiId, aiNote, x, y, w, h, label: label || '', ...(extra || {}) });
  const txt = (id, x, y, w, h, t, o) => E('text', id, '', x, y, w, h, t, { fontSize:13, textColor:'#334155', ...o });
  const hd = (id, x, y, w, h, t, o) => E('heading', id, '', x, y, w, h, t, { fontSize:20, ...o });
  const box = (id, x, y, w, h, o) => E('box', id, '', x, y, w, h, '', { borderWidth:0, radius:0, ...o });
  const lab = (id, x, y, t, w) => E('text', id, 'Etykieta', x, y, w || 270, 20, t, { fontSize:12, fontWeight:'600', textColor:'#475569' });
  const line = (id, x, y, w, c, th) => E('divider', id, '', x, y - 5, w, 12, '', { bgColor:c || '#e2e8f0', thickness:th || 2 });
  const card = (id, x, y, w, h, o) => box(id, x, y, w, h, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10, ...o });
  const P = (title, w, h, bg, ai) => ({ title, width:w, height:h, bgColor:bg, aiDescription:ai || '' });
  const G = (a, b, deg) => `linear-gradient(${deg === undefined ? 90 : deg}deg, ${a} 0%, ${b} 100%)`;
  const zl = ' zł', out = [];
  const num = (id, note, x, y, w, v) => E('input', id, note, x, y, w, 34, String(v), { inputType:'number' });
  /* suwak z wartością po prawej */
  const sl = (id, x, y, w, label, v, min, max, suf) => [lab('l_' + id, x, y, label, w), E('slider', id, label, x, y + 22, w - 72, 24, '', { value:v, min, max }),
    E('formula', 'v_' + id, '', x + w - 66, y + 18, 66, 30, '', { formula:'{' + id + '}', precision:0, suffix:suf || '', fontSize:12, bgColor:'transparent', textAlign:'right', group:true })];
  const kpi = (id, x, y, w, h, label, f, acc, o) => E('kpi', id, label, x, y, w, h, label, { kpiValue:f, trend:'', accent:acc, ...o });
  const chart = (id, x, y, w, h, type, data, acc, o) => E('chart', id, id, x, y, w, h, '', { chartType:type, data, accent:acc, radius:10, fontSize:11, ...o });
  const ph = (id, x, y, w, h, o) => E('image', id, 'Zdjęcie produktu – makieta do podmiany', x, y, w, h, '', { bgColor:'#c9d8e1', borderWidth:0, radius:8, ...o });

  /* ======================= DASHBOARDY ======================= */
  const d1 = [
    box('hdr', 0, 0, 800, 56, { bgColor:G('#0f172a', '#be185d') }), hd('title', 20, 11, 600, 34, T('Marketing – wyniki serwisu', 'Marketing – site results'), { fontSize:20, textColor:'#ffffff' }),
    card('card_l', 16, 72, 236, 432),
    ...sl('visits', 32, 86, 204, T('Odwiedziny miesięcznie', 'Monthly visits'), 12000, 0, 50000),
    ...sl('conv', 32, 156, 204, T('Konwersja (%)', 'Conversion (%)'), 3, 0, 10, '%'),
    ...sl('aov', 32, 226, 204, T('Średnie zamówienie (zł)', 'Average order (PLN)'), 150, 10, 500),
    ...sl('ads', 32, 296, 204, T('Wydatki na reklamę (zł)', 'Ad spend (PLN)'), 4000, 0, 20000),
    txt('hint', 32, 372, 204, 60, T('Przesuń suwaki w trybie „Podgląd” – wskaźniki i wykresy przeliczają się na żywo.', 'Move the sliders in “Preview” mode – indicators and charts recalculate live.'), { fontSize:11, textColor:'#64748b' }),
    kpi('k_orders', 268, 72, 108, 92, T('Zamówienia', 'Orders'), '{visits} * {conv} / 100', '#2563eb', { precision:0, suffix:'' }),
    kpi('k_rev', 388, 72, 136, 92, T('Przychód', 'Revenue'), '{visits} * {conv} / 100 * {aov}', '#10b981', { precision:0, suffix:zl }),
    kpi('k_cpo', 536, 72, 120, 92, T('Koszt zamówienia', 'Cost per order'), 'if({visits} * {conv} > 0, {ads} / ({visits} * {conv} / 100), 0)', '#f59e0b', { precision:2, suffix:zl }),
    kpi('k_roi', 668, 72, 116, 92, 'ROI', 'if({ads} > 0, ({visits} * {conv} / 100 * {aov} - {ads}) / {ads} * 100, 0)', '#ec4899', { precision:0, suffix:'%' }),
    chart('ch_src', 268, 180, 252, 324, 'bar', T('Organiczny', 'Organic') + ': {visits} * 0.45\n' + T('Płatny', 'Paid') + ': {visits} * 0.25\nSocial: {visits} * 0.2\nE-mail: {visits} * 0.1', '#2563eb'),
    chart('ch_trend', 532, 180, 252, 324, 'line', T('Tydz. 1', 'Wk 1') + ': {visits} * 0.21\n' + T('Tydz. 2', 'Wk 2') + ': {visits} * 0.24\n' + T('Tydz. 3', 'Wk 3') + ': {visits} * 0.26\n' + T('Tydz. 4', 'Wk 4') + ': {visits} * 0.29', '#ec4899', { grid:false })
  ];
  out.push({ id:'dash-marketing', cat:'Dashboardy', name:T('Dashboard marketingowy', 'Marketing dashboard'), desc:T('Odwiedziny, konwersja, średnie zamówienie i reklama dają zamówienia, przychód, koszt zamówienia i ROI.', 'Visits, conversion, average order and ad spend give orders, revenue, cost per order and ROI.'), panel:P(T('Dashboard marketingowy', 'Marketing dashboard'), 800, 520, '#f1f5f9', 'Dashboard marketingu sterowany suwakami.'), elements:d1 });

  const months = [T('Sty', 'Jan'), T('Lut', 'Feb'), T('Mar', 'Mar'), T('Kwi', 'Apr'), T('Maj', 'May'), T('Cze', 'Jun')], mv = [82, 95, 110, 104, 126, 138];
  const sumM = months.map((_, i) => '{m' + (i + 1) + '}').join(' + ');
  const d2 = [
    box('hdr', 0, 0, 800, 56, { bgColor:G('#064e3b', '#059669') }), hd('title', 20, 11, 600, 34, T('Finanse firmy – półrocze', 'Company finances – half year'), { fontSize:20, textColor:'#ffffff' }),
    card('card_l', 16, 72, 236, 432), txt('l_head', 32, 84, 204, 20, T('Przychód miesięczny (tys. zł)', 'Monthly revenue (k PLN)'), { fontSize:12, fontWeight:'700', textColor:'#0f172a' }),
    ...months.flatMap((m, i) => sl('m' + (i + 1), 32, 108 + i * 52, 204, m, mv[i], 0, 200)),
    ...sl('cost', 32, 424, 204, T('Koszty (% przychodu)', 'Costs (% of revenue)'), 72, 0, 100, '%'),
    kpi('k_rev', 268, 72, 160, 96, T('Przychód', 'Revenue'), sumM, '#059669', { suffix:T(' tys.', ' k'), precision:0 }),
    kpi('k_cost', 440, 72, 160, 96, T('Koszty', 'Costs'), '(' + sumM + ') * {cost} / 100', '#dc2626', { suffix:T(' tys.', ' k'), precision:0 }),
    kpi('k_profit', 612, 72, 172, 96, T('Zysk', 'Profit'), '(' + sumM + ') * (100 - {cost}) / 100', '#2563eb', { suffix:T(' tys.', ' k'), precision:0 }),
    chart('ch_rev', 268, 184, 340, 320, 'bar', months.map((m, i) => m + ': {m' + (i + 1) + '}; {m' + (i + 1) + '} * {cost} / 100').join('\n'), '#059669', { chartSeries:T('Przychód', 'Revenue') + '; ' + T('Koszty', 'Costs'), palette:'theme' }),
    chart('ch_split', 620, 184, 164, 320, 'donut', T('Koszty', 'Costs') + ': {cost}\n' + T('Zysk', 'Profit') + ': 100 - {cost}', '#2563eb', { fontSize:10 })
  ];
  out.push({ id:'dash-finance', cat:'Dashboardy', name:T('Dashboard finansowy', 'Finance dashboard'), desc:T('Sześć suwaków przychodu i udział kosztów: suma, koszty, zysk i podział na wykresach.', 'Six revenue sliders and a cost share: total, costs, profit and a split on charts.'), panel:P(T('Dashboard finansowy', 'Finance dashboard'), 800, 520, '#f0fdf4', 'Dashboard finansów firmy.'), elements:d2 });

  const tasks = [[T('Projekt interfejsu', 'Interface design'), 100], [T('Backend i API', 'Backend and API'), 70], [T('Testy', 'Testing'), 40], [T('Dokumentacja', 'Documentation'), 20], [T('Wdrożenie', 'Deployment'), 0]];
  const avg = tasks.map((_, i) => '{t' + (i + 1) + '}').join(' + ');
  const d3 = [
    box('hdr', 0, 0, 800, 56, { bgColor:G('#4c1d95', '#7c3aed') }), hd('title', 20, 11, 600, 34, T('Projekt – postęp prac', 'Project – progress'), { fontSize:20, textColor:'#ffffff' }),
    card('card_l', 16, 72, 300, 432), txt('l_head', 32, 84, 268, 20, T('Postęp zadań (%)', 'Task progress (%)'), { fontSize:12, fontWeight:'700', textColor:'#0f172a' }),
    ...tasks.flatMap(([n, v], i) => sl('t' + (i + 1), 32, 112 + i * 62, 268, n, v, 0, 100, '%')),
    txt('hint', 32, 432, 268, 56, T('Ustaw procent ukończenia każdego zadania – średnia i liczba zakończonych liczą się same.', 'Set each task’s completion – the average and the number of finished tasks update by themselves.'), { fontSize:11, textColor:'#64748b' }),
    kpi('k_avg', 332, 72, 148, 96, T('Średni postęp', 'Average progress'), '(' + avg + ') / ' + tasks.length, '#7c3aed', { suffix:'%', precision:0 }),
    kpi('k_done', 492, 72, 148, 96, T('Zadania gotowe', 'Finished tasks'), tasks.map((_, i) => 'if({t' + (i + 1) + '} >= 100, 1, 0)').join(' + '), '#10b981', { suffix:' / ' + tasks.length, precision:0 }),
    kpi('k_left', 652, 72, 132, 96, T('Do zrobienia', 'Left to do'), '100 - (' + avg + ') / ' + tasks.length, '#f59e0b', { suffix:'%', precision:0 }),
    chart('ch_tasks', 332, 184, 452, 320, 'bar', tasks.map(([n], i) => n + ': {t' + (i + 1) + '}').join('\n'), '#7c3aed', { legend:false })
  ];
  out.push({ id:'dash-project', cat:'Dashboardy', name:T('Dashboard projektu', 'Project dashboard'), desc:T('Pięć zadań z suwakami postępu, średni postęp, liczba gotowych zadań i wykres słupkowy.', 'Five tasks with progress sliders, average progress, finished tasks and a bar chart.'), panel:P(T('Dashboard projektu', 'Project dashboard'), 800, 520, '#f5f3ff', 'Dashboard postępu projektu.'), elements:d3 });

  const pct = (v, g) => 'min(100, {' + v + '} / ' + g + ' * 100)';
  const d4 = [
    box('hdr', 0, 0, 760, 56, { bgColor:'linear-gradient(90deg, #0284c7 0%, #16a34a 100%)' }), hd('title', 20, 11, 600, 34, T('Zdrowie – dzisiejszy dzień', 'Health – today'), { fontSize:20, textColor:'#ffffff' }),
    card('card_l', 16, 72, 280, 352),
    ...sl('steps', 32, 88, 248, T('Kroki (cel 10 000)', 'Steps (goal 10,000)'), 6500, 0, 20000),
    ...sl('water', 32, 164, 248, T('Woda w ml (cel 2000)', 'Water in ml (goal 2000)'), 1200, 0, 4000),
    ...sl('sleep', 32, 240, 248, T('Sen w godzinach (cel 8)', 'Sleep in hours (goal 8)'), 7, 0, 12),
    txt('hint', 32, 320, 248, 90, T('Wpisz dzisiejsze wartości w trybie „Podgląd”. Wynik dnia to średnia z trzech celów (każdy do 100%).', 'Enter today’s values in “Preview” mode. The day score is the average of the three goals (each up to 100%).'), { fontSize:11, textColor:'#64748b' }),
    kpi('k_steps', 312, 72, 138, 92, T('Kroki', 'Steps'), pct('steps', 10000), '#0284c7', { suffix:'%', precision:0 }),
    kpi('k_water', 462, 72, 138, 92, T('Woda', 'Water'), pct('water', 2000), '#3b82f6', { suffix:'%', precision:0 }),
    kpi('k_sleep', 612, 72, 132, 92, T('Sen', 'Sleep'), pct('sleep', 8), '#8b5cf6', { suffix:'%', precision:0 }),
    kpi('k_score', 312, 180, 432, 96, T('Wynik dnia', 'Day score'), '(' + pct('steps', 10000) + ' + ' + pct('water', 2000) + ' + ' + pct('sleep', 8) + ') / 3', '#16a34a', { suffix:' / 100', precision:0 }),
    chart('ch_goals', 312, 292, 432, 132, 'bar', T('Kroki', 'Steps') + ': ' + pct('steps', 10000) + '\n' + T('Woda', 'Water') + ': ' + pct('water', 2000) + '\n' + T('Sen', 'Sleep') + ': ' + pct('sleep', 8), '#16a34a', { legend:false, grid:false })
  ];
  out.push({ id:'dash-health', cat:'Dashboardy', name:T('Dashboard zdrowia', 'Health dashboard'), desc:T('Kroki, woda i sen względem celów dnia oraz łączny wynik dnia.', 'Steps, water and sleep against the day’s goals and an overall day score.'), panel:P(T('Dashboard zdrowia', 'Health dashboard'), 760, 440, '#f0f9ff', 'Dashboard nawyków zdrowotnych.'), elements:d4 });

  /* ======================= ARKUSZE A4 ======================= */
  const A4 = (title, ai) => P(title, 794, 1123, '#ffffff', ai);
  const orows = [[T('Pakiet', 'Package'), T('Zakres', 'Scope'), T('Ilość', 'Qty'), T('Cena netto', 'Net price'), T('Wartość', 'Value')],
    [T('Audyt', 'Audit'), T('Analiza stanu obecnego i rekomendacje', 'Analysis of the current state and recommendations'), '1', '2400', '=C2*D2'],
    [T('Wdrożenie', 'Implementation'), T('Konfiguracja, integracje, testy', 'Configuration, integrations, tests'), '1', '6800', '=C3*D3'],
    [T('Szkolenie', 'Training'), T('Warsztat dla zespołu (godziny)', 'Team workshop (hours)'), '6', '350', '=C4*D4'],
    [T('Opieka', 'Support'), T('Wsparcie powdrożeniowe (miesiące)', 'Post-launch support (months)'), '3', '900', '=C5*D5'],
    ['', T('Razem netto', 'Total net'), '', '', '=SUM(E2:E5)']];
  const net = '2400 + 6800 + 6 * 350 + 3 * 900';
  const offer = [
    box('banner', 0, 0, 794, 150, { bgColor:'linear-gradient(90deg, #1e3a8a 0%, #2563eb 100%)' }),
    hd('title', 40, 36, 560, 46, T('Oferta handlowa', 'Commercial offer'), { fontSize:34, textColor:'#ffffff' }), txt('ref', 40, 90, 560, 22, T('Nr oferty: 2026/12/014 · ważna do 31.12.2026', 'Offer no.: 2026/12/014 · valid until 31.12.2026'), { fontSize:13, textColor:'#eff6ff' }),
    txt('from', 534, 40, 220, 60, T('Firma Przykładowa Sp. z o.o.\nul. Główna 1, Warszawa', 'Firma Przykładowa Sp. z o.o.\nul. Główna 1, Warsaw'), { fontSize:12, textColor:'#eff6ff', textAlign:'right', lineHeight:160 }),
    hd('h_to', 40, 180, 340, 24, T('Dla', 'For'), { fontSize:15, textColor:'#1e3a8a' }), txt('to', 40, 208, 340, 70, T('Klient Testowy S.A.\nul. Polna 5, 60-001 Poznań\nOsoba kontaktowa: Jan Kowalski', 'Klient Testowy S.A.\nul. Polna 5, 60-001 Poznań\nContact person: Jan Kowalski'), { fontSize:13, lineHeight:160 }),
    hd('h_intro', 40, 300, 714, 24, T('Wstęp', 'Introduction'), { fontSize:15, textColor:'#1e3a8a' }), txt('intro', 40, 330, 714, 70, T('Dziękujemy za zainteresowanie. Poniżej przedstawiamy ofertę obejmującą audyt, wdrożenie, szkolenie i opiekę powdrożeniową, dopasowaną do ustaleń z naszej rozmowy.', 'Thank you for your interest. Below is an offer covering an audit, implementation, training and post-launch support, tailored to our conversation.'), { fontSize:13, lineHeight:150 }),
    E('table', 'items', 'Pozycje oferty; wartości liczone formułą', 40, 420, 714, 230, '', { rows:orows, colW:[116, 326, 82, 95, 95], colAlign:['left', 'left', 'center', 'right', 'right'], headBg:G('#2563eb', '#1e3a8a', 180), cells:{ ...Object.fromEntries([1, 2, 3, 4].flatMap(n => [[n + ',3', { nf:'cur,2,1,PLN' }], [n + ',4', { nf:'cur,2,1,PLN' }]])), '5,1':{ b:true }, '5,4':{ b:true, nf:'cur,2,1,PLN' } }, striped:true, fontSize:12.5, cellPad:9, borderWidth:1 }),
    hd('h_terms', 40, 690, 340, 24, T('Warunki', 'Terms'), { fontSize:15, textColor:'#1e3a8a' }), txt('terms', 40, 720, 360, 130, T('• Płatność: 14 dni od wystawienia faktury\n• Termin realizacji: 6 tygodni od akceptacji\n• Gwarancja: 12 miesięcy\n• Oferta nie stanowi zobowiązania do zawarcia umowy', '• Payment: 14 days from the invoice date\n• Delivery: 6 weeks from acceptance\n• Warranty: 12 months\n• This offer is not a commitment to sign a contract'), { fontSize:12.5, lineHeight:170 }),
    lab('l_vat', 440, 694, T('Stawka VAT', 'VAT rate'), 110), E('select', 'vat', 'Stawka VAT', 560, 688, 194, 34, '23%=23, 8%=8, 0%=0'),
    lab('l_vv', 440, 740, T('Kwota VAT', 'VAT amount'), 110), E('formula', 'vat_v', 'Kwota VAT', 560, 736, 194, 30, '', { formula:'(' + net + ') * {vat} / 100', suffix:zl, precision:2, fontSize:14, textAlign:'right', bgColor:'transparent' }),
    kpi('gross', 440, 780, 314, 90, T('Razem brutto', 'Total gross'), net + ' + {vat_v}', '#1e3a8a', { suffix:zl, precision:2 }),
    E('qrcode', 'qr', 'Adres oferty online – wpisz własny', 40, 866, 110, 110, '', { qrText:'https://example.com/oferta/2026-12-014', codeColor:'#1e3a8a' }),
    txt('qr_t', 164, 866, 230, 110, T('Zeskanuj kod, aby zaakceptować ofertę online.', 'Scan the code to accept the offer online.'), { fontSize:12, textColor:'#64748b', lineHeight:150 }),
    line('sig1', 40, 1020, 260, '#94a3b8', 1), txt('s1', 40, 1028, 260, 20, T('Za Wykonawcę', 'For the Contractor'), { fontSize:11, textColor:'#64748b' }),
    line('sig2', 494, 1020, 260, '#94a3b8', 1), txt('s2', 494, 1028, 260, 20, T('Za Zamawiającego', 'For the Client'), { fontSize:11, textColor:'#64748b' })
  ];
  out.push({ id:'sheet-offer', cat:'Arkusze PDF', name:T('Oferta handlowa A4', 'Commercial offer A4'), desc:T('Baner, dane stron, tabela pakietów z formułami, VAT, warunki i miejsca na podpisy – gotowe do „PDF”.', 'A banner, party details, a package table with formulas, VAT, terms and signature lines – ready for “PDF”.'), panel:A4(T('Oferta handlowa', 'Commercial offer'), 'Oferta handlowa w formacie A4.'), elements:offer });

  const items = [T('Sprawdzono dokumenty', 'Documents checked'), T('Zabezpieczono teren', 'Area secured'), T('Zweryfikowano wyposażenie', 'Equipment verified'), T('Wykonano pomiary', 'Measurements taken'), T('Zrobiono dokumentację zdjęciową', 'Photo documentation done'), T('Poinformowano zespół', 'Team informed'), T('Usunięto odpady', 'Waste removed'), T('Sprawdzono oświetlenie', 'Lighting checked'), T('Zamknięto okna i zawory', 'Windows and valves closed'), T('Przekazano klucze', 'Keys handed over')];
  const chk = [
    box('top', 0, 0, 794, 10, { bgColor:G('#16a34a', '#0d9488') }), E('qrcode', 'qr', 'Karta obiektu – wpisz własny adres', 664, 26, 90, 90, '', { qrText:'https://example.com/obiekt/2', codeColor:'#14532d' }), hd('title', 40, 34, 560, 44, T('Lista kontrolna', 'Checklist'), { fontSize:32 }),
    txt('sub', 40, 82, 560, 22, T('Protokół kontroli – zaznacz wykonane punkty', 'Inspection report – tick the completed items'), { fontSize:13, textColor:'#64748b' }),
    lab('l_obj', 40, 126, T('Obiekt / zadanie', 'Site / task'), 340), E('input', 'obj', 'Nazwa obiektu', 40, 148, 340, 34, '', { placeholder:T('Np. Magazyn nr 2', 'E.g. Warehouse no. 2') }),
    lab('l_who', 414, 126, T('Osoba kontrolująca', 'Inspector'), 224), E('input', 'who', 'Imię i nazwisko', 414, 148, 224, 34, ''),
    lab('l_date', 652, 126, T('Data', 'Date'), 102), E('date', 'date', 'Data kontroli', 652, 148, 102, 34, '', { ariaLabel:T('Data', 'Date'), value:'2026-12-14' }),
    card('list', 40, 206, 714, 608, { radius:8 }),
    ...items.flatMap((t, i) => [E('checkbox', 'c' + (i + 1), t, 62, 226 + i * 58, 440, 30, t, { checked:i < 3 }), E('input', 'n' + (i + 1), 'Uwagi do punktu ' + (i + 1), 512, 224 + i * 58, 222, 34, '', { placeholder:T('Uwagi', 'Notes') }), ...(i < items.length - 1 ? [line('ln' + i, 62, 264 + i * 58, 672, '#f1f5f9', 1)] : [])]),
    kpi('done', 40, 840, 230, 114, T('Wykonane punkty', 'Completed items'), items.map((_, i) => 'if({c' + (i + 1) + '}, 1, 0)').join(' + '), '#16a34a', { suffix:' / ' + items.length, precision:0 }),
    lab('l_cm', 290, 840, T('Uwagi ogólne', 'General notes'), 464), E('textarea', 'cm', 'Uwagi ogólne', 290, 862, 464, 92, ''),
    line('sig1', 40, 1040, 300, '#94a3b8', 1), txt('s1', 40, 1048, 300, 20, T('Podpis kontrolującego', 'Inspector’s signature'), { fontSize:11, textColor:'#64748b' }),
    line('sig2', 454, 1040, 300, '#94a3b8', 1), txt('s2', 454, 1048, 300, 20, T('Podpis odbierającego', 'Recipient’s signature'), { fontSize:11, textColor:'#64748b' })
  ];
  out.push({ id:'sheet-checklist', cat:'Arkusze PDF', name:T('Lista kontrolna A4', 'Checklist A4'), desc:T('Dziesięć punktów ze znacznikami i uwagami, licznik wykonanych, uwagi ogólne i podpisy.', 'Ten items with ticks and notes, a counter of completed ones, general notes and signatures.'), panel:A4(T('Lista kontrolna', 'Checklist'), 'Protokół kontroli z listą punktów do odhaczenia.'), elements:chk });

  const lunch = T('Przerwa obiadowa', 'Lunch break');
  const plan = [[T('Godz.', 'Time'), T('Pon', 'Mon'), T('Wt', 'Tue'), T('Śr', 'Wed'), T('Czw', 'Thu'), T('Pt', 'Fri')],
    ['8:00', T('Matematyka', 'Maths'), T('Język polski', 'Literature'), T('Angielski', 'English'), T('Biologia', 'Biology'), T('Matematyka', 'Maths')],
    ['9:00', T('Fizyka', 'Physics'), T('Matematyka', 'Maths'), T('Historia', 'History'), T('Język polski', 'Literature'), T('Chemia', 'Chemistry')],
    ['10:00', T('Angielski', 'English'), T('Informatyka', 'Computing'), T('Matematyka', 'Maths'), T('Geografia', 'Geography'), T('Język polski', 'Literature')],
    ['11:00', lunch, lunch, lunch, lunch, lunch],
    ['12:00', T('WF', 'PE'), T('Plastyka', 'Art'), T('WF', 'PE'), T('Muzyka', 'Music'), T('Godzina wychowawcza', 'Form period')],
    ['13:00', T('Zajęcia dodatkowe', 'Extra classes'), T('Religia / etyka', 'Religion / ethics'), T('Zajęcia dodatkowe', 'Extra classes'), T('WF', 'PE'), T('Technika', 'Technology')],
    ['14:00', T('Koło szachowe', 'Chess club'), '', T('Chór', 'Choir'), '', T('Basen', 'Swimming')]];
  const week = [
    hd('title', 40, 34, 340, 48, T('Plan tygodnia', 'Weekly timetable'), { fontSize:34, textColor:G('#7c2d12', '#ea580c') }), txt('sub', 40, 86, 714, 22, T('Klasa 7B · semestr zimowy 2026/2027', 'Class 7B · winter term 2026/2027'), { fontSize:13, textColor:'#9a3412' }),
    E('divider', 'bar', '', 40, 112, 120, 12, '', { bgColor:G('#ea580c', '#f59e0b'), thickness:4, radius:2 }),
    E('table', 'plan', 'Plan lekcji', 40, 140, 714, 520, '', { rows:plan, colAlign:['center', 'center', 'center', 'center', 'center', 'center'], headBg:G('#9a3412', '#7c2d12', 180), cells:Object.fromEntries([0, 1, 2, 3, 4, 5].map(c => ['4,' + c, { bg:'#ffedd5', i:c > 0 }])), striped:true, fontSize:13, cellPad:14, borderWidth:1 }),
    hd('h_n', 40, 690, 340, 24, T('Notatki', 'Notes'), { fontSize:15, textColor:'#7c2d12' }), E('textarea', 'notes', 'Notatki do tygodnia', 40, 724, 340, 310, ''),
    hd('h_t', 414, 690, 340, 24, T('Do zrobienia', 'To do'), { fontSize:15, textColor:'#7c2d12' }),
    ...[T('Zadanie z matematyki', 'Maths homework'), T('Referat z historii', 'History presentation'), T('Przygotować strój na WF', 'Pack PE kit'), T('Zwrócić książki do biblioteki', 'Return library books'), T('Podpisać zgodę na wycieczkę', 'Sign the trip consent form'), T('Powtórzyć słówka z angielskiego', 'Revise English vocabulary'), T('Zebrać materiały na biologię', 'Collect materials for biology'), T('Wpłacić składkę klasową', 'Pay the class fund')].map((t, i) => E('checkbox', 'td' + (i + 1), t, 414, 724 + i * 40, 340, 30, t, { checked:i === 2 })),
    txt('foot', 40, 1070, 714, 30, T('Plan może ulec zmianie – aktualne informacje w sekretariacie.', 'The timetable may change – ask the office for the latest information.'), { fontSize:11, textColor:'#78716c' })
  ];
  out.push({ id:'sheet-week', cat:'Arkusze PDF', name:T('Plan tygodnia A4', 'Weekly timetable A4'), desc:T('Tabela lekcji lub zajęć, notatki i lista „Do zrobienia” – gotowe do wydruku.', 'A timetable of lessons or activities, notes and a to-do list – ready to print.'), panel:A4(T('Plan tygodnia', 'Weekly timetable'), 'Tygodniowy plan zajęć w formacie A4.'), elements:week });

  /* ======================= CENNIKI ======================= */
  const crow = [[T('Funkcja', 'Feature'), 'Free', 'Pro', 'Business'], [T('Użytkownicy', 'Users'), '1', '10', T('bez limitu', 'unlimited')], [T('Miejsce na pliki', 'File storage'), '2 GB', '100 GB', '1 TB'], [T('Własna domena', 'Custom domain'), '–', '✓', '✓'], [T('Raporty i eksport', 'Reports and export'), '–', '✓', '✓'], [T('Integracje API', 'API integrations'), '–', '–', '✓'], [T('Wsparcie', 'Support'), 'E-mail', T('Priorytetowe', 'Priority'), T('Opiekun konta', 'Account manager')], [T('Cena / miesiąc', 'Price / month'), '0 zł', '79 zł', '199 zł']];
  const cmp = [
    hd('title', 260, 24, 260, 40, T('Porównaj plany', 'Compare plans'), { fontSize:28, textAlign:'center', textColor:G('#4f46e5', '#0f766e') }), txt('sub', 0, 66, 780, 22, T('Wszystkie plany zawierają 14 dni bezpłatnego okresu próbnego.', 'All plans include a 14-day free trial.'), { fontSize:13, textAlign:'center', textColor:'#64748b' }),
    E('table', 'cmp', 'Tabela porównawcza planów', 30, 110, 720, 352, '', { rows:crow, colAlign:['left', 'center', 'center', 'center'], headBg:G('#334155', '#0f172a', 180), cells:{ '0,2':{ bg:'#4f46e5' }, ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(r => [r + ',2', { bg:'#eef2ff', b:r === 7 }])), '7,1':{ b:true }, '7,3':{ b:true } }, striped:true, fontSize:14, cellPad:12, borderWidth:1 }),
    E('button', 'btn_free', 'Wybierz plan Free', 262, 482, 140, 40, T('Zacznij', 'Start'), { bgColor:'#334155' }),
    E('button', 'btn_pro', 'Wybierz plan Pro', 412, 482, 150, 40, T('Wybierz Pro', 'Choose Pro'), { bgColor:'#4f46e5' }),
    E('button', 'btn_biz', 'Wybierz plan Business', 572, 482, 160, 40, T('Wybierz Business', 'Choose Business'), { bgColor:'#0f766e' })
  ];
  out.push({ id:'pricing-compare', cat:'Cenniki i produkty', name:T('Cennik – tabela porównawcza', 'Pricing – comparison table'), desc:T('Tabela funkcji trzech planów z cenami i przyciskami wyboru pod kolumnami.', 'A feature table for three plans with prices and choice buttons under the columns.'), panel:P(T('Cennik – porównanie', 'Pricing – comparison'), 780, 550, '#f8fafc', 'Cennik w formie tabeli porównawczej planów.'), elements:cmp });

  const pl2 = [['a', 'Starter', 29, '#0369a1', T('✓ 3 projekty\n✓ 5 GB miejsca\n✓ wsparcie e-mail', '✓ 3 projects\n✓ 5 GB storage\n✓ e-mail support')], ['b', 'Team', 79, '#4f46e5', T('✓ 20 projektów\n✓ 100 GB miejsca\n✓ wsparcie priorytetowe', '✓ 20 projects\n✓ 100 GB storage\n✓ priority support')]];
  const tog = [
    hd('title', 180, 22, 280, 40, T('Wybierz rozliczenie', 'Choose your billing'), { fontSize:26, textAlign:'center', textColor:G('#0369a1', '#4f46e5') }),
    E('switch', 'yearly', 'Rozliczenie roczne (-20%)', 190, 76, 280, 30, T('Rozliczenie roczne (−20%)', 'Annual billing (−20%)'), { checked:true }),
    ...pl2.flatMap(([k, n, p, c, f], i) => { const x = 40 + i * 290; return [
      card('card_' + k, x, 128, 270, 330, { radius:12, borderWidth:i ? 2 : 1, borderColor:i ? G('#0369a1', c, 135) : '#e2e8f0', ...(i ? { glow:true, glowC:G('#0369a1', c, 135), glowB:16, glowA:40 } : {}) }), txt('name_' + k, x + 24, 146, 222, 24, n, { fontSize:16, fontWeight:'700', textColor:c }),
      E('formula', 'price_' + k, 'Cena za miesiąc', x + 24, 176, 222, 52, '', { formula:p + ' * (1 - 0.2 * {yearly})', precision:0, suffix:' zł', fontSize:38, fontWeight:'700', bgColor:'transparent', textColor:'#0f172a', group:false }),
      txt('per_' + k, x + 24, 232, 222, 20, T('miesięcznie, na użytkownika', 'per month, per user'), { fontSize:11, textColor:'#64748b' }),
      txt('yl_' + k, x + 24, 256, 110, 22, T('Razem rocznie:', 'Per year:'), { fontSize:12, textColor:'#475569' }), E('formula', 'year_' + k, 'Suma roczna', x + 134, 254, 112, 24, '', { formula:p + ' * (1 - 0.2 * {yearly}) * 12', precision:0, fontSize:12, fontWeight:'600', bgColor:'transparent', textColor:'#475569', group:false, textAlign:'right', suffix:' zł' }),
      line('sep_' + k, x + 24, 292, 222, '#e2e8f0', 1), txt('feat_' + k, x + 24, 304, 222, 90, f, { fontSize:13, lineHeight:170 }),
      E('button', 'btn_' + k, 'Wybierz plan ' + n, x + 24, 402, 222, 38, T('Wybierz ', 'Choose ') + n, { bgColor:i ? G('#0369a1', c) : c })]; })
  ];
  out.push({ id:'pricing-toggle', cat:'Cenniki i produkty', name:T('Cennik – przełącznik roczny', 'Pricing – annual toggle'), desc:T('Przełącznik rozliczenia miesięcznego i rocznego (−20%) przelicza ceny w kartach na żywo.', 'A monthly / annual billing switch (−20%) recalculates the card prices live.'), panel:P(T('Cennik – przełącznik', 'Pricing – toggle'), 640, 480, '#f8fafc', 'Cennik z przełącznikiem rozliczenia rocznego.'), elements:tog });

  /* ======================= SKLEPY ======================= */
  const shop1 = [
    ph('photo', 24, 24, 380, 380), ...[0, 1, 2].map(i => ph('th' + i, 24 + i * 130, 416, 120, 80, { radius:6 })),
    txt('cat', 440, 30, 320, 18, T('OBUWIE · NOWOŚĆ', 'FOOTWEAR · NEW'), { fontSize:11, fontWeight:'700', letterSpacing:2, textColor:'#9a3412' }),
    hd('name', 440, 52, 330, 44, T('Sneakersy miejskie', 'Urban sneakers'), { fontSize:30 }),
    E('rating', 'stars', 'Ocena', 440, 104, 110, 20, '', { ariaLabel:'Ocena produktu', value:4, max:5 }), txt('rev', 556, 104, 200, 20, T('4,6 (212 opinii)', '4.6 (212 reviews)'), { fontSize:12, textColor:'#64748b' }),
    txt('desc', 440, 138, 330, 60, T('Lekkie, oddychające sneakersy na co dzień. Wymienna wkładka i antypoślizgowa podeszwa.', 'Light, breathable everyday sneakers. Replaceable insole and a non-slip sole.'), { fontSize:13, lineHeight:150 }),
    lab('l_size', 440, 216, T('Rozmiar', 'Size'), 150), E('select', 'size', 'Rozmiar buta', 440, 238, 150, 36, '38, 39, 40, 41, 42, 43, 44'),
    lab('l_col', 614, 216, T('Kolor', 'Colour'), 150), E('select', 'col', 'Kolor', 614, 238, 150, 36, T('Biały, Czarny, Szary', 'White, Black, Grey')),
    lab('l_qty', 440, 290, T('Ilość', 'Quantity'), 90), num('qty', 'Liczba sztuk', 440, 312, 90, 1),
    E('formula', 'price', 'Cena do zapłaty', 548, 308, 216, 44, '', { formula:'{qty} * 299', suffix:zl, precision:2, fontSize:26, fontWeight:'700', textAlign:'right', bgColor:'transparent', group:true }),
    E('button', 'buy', 'Dodaj do koszyka', 440, 376, 324, 46, T('Dodaj do koszyka', 'Add to cart'), { bgColor:G('#111827', '#9a3412'), radius:8, fontWeight:'700' }),
    E('alert', 'info', 'Informacja o dostawie', 440, 438, 324, 52, T('Darmowa dostawa od 300 zł · zwrot do 30 dni', 'Free delivery over PLN 300 · returns within 30 days'), { variant:'info' })
  ];
  out.push({ id:'shop-variants', cat:'Sklep', name:T('Sklep – karta z wariantami', 'Shop – product with options'), desc:T('Zdjęcie z miniaturami, ocena, rozmiar, kolor, ilość, cena liczona na żywo i informacja o dostawie.', 'A photo with thumbnails, rating, size, colour, quantity, a live price and delivery info.'), panel:P(T('Sklep – karta z wariantami', 'Shop – product with options'), 800, 520, '#ffffff', 'Strona produktu z wyborem rozmiaru, koloru i ilości.'), elements:shop1 });

  const lines = [[T('Sneakersy miejskie', 'Urban sneakers'), 299, 1], [T('Plecak podróżny', 'Travel backpack'), 189, 2], [T('Skarpety sportowe (3 pary)', 'Sports socks (3 pairs)'), 39, 1]];
  const cart = [
    hd('title', 24, 20, 600, 40, T('Twój koszyk', 'Your cart'), { fontSize:26 }),
    card('card_l', 24, 72, 520, 340), card('card_r', 560, 72, 216, 340),
    txt('h1', 44, 86, 220, 18, T('PRODUKT', 'PRODUCT'), { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:'#64748b' }), txt('h2', 330, 86, 66, 18, T('ILOŚĆ', 'QTY'), { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:'#64748b', textAlign:'center' }), txt('h3', 410, 86, 114, 18, T('WARTOŚĆ', 'VALUE'), { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:'#64748b', textAlign:'right' }),
    ...lines.flatMap(([n, p, q], i) => { const y = 116 + i * 96; return [
      ph('img' + i, 44, y, 72, 72, { radius:6 }), txt('n' + i, 130, y + 6, 190, 22, n, { fontSize:14, fontWeight:'600', textColor:'#0f172a' }), txt('p' + i, 130, y + 32, 190, 20, T(p + ',00 zł / szt.', p + '.00 PLN / pc.'), { fontSize:12, textColor:'#64748b' }),
      num('q' + i, 'Ilość: ' + n, 330, y + 18, 66, q), E('formula', 'v' + i, 'Wartość pozycji', 410, y + 20, 114, 30, '', { formula:'{q' + i + '} * ' + p, suffix:zl, precision:2, fontSize:14, fontWeight:'600', textAlign:'right', bgColor:'transparent', group:true }),
      ...(i < 2 ? [line('ln' + i, 44, y + 84, 480, '#f1f5f9', 1)] : [])]; }),
    txt('sumh', 580, 88, 176, 20, T('Podsumowanie', 'Summary'), { fontSize:14, fontWeight:'700', textColor:'#0f172a' }),
    lab('l_ship', 580, 122, T('Dostawa', 'Delivery'), 176), E('select', 'ship', 'Sposób dostawy; wartość = koszt', 580, 144, 176, 34, T('Kurier=15, Paczkomat=10, Odbiór osobisty=0', 'Courier=15, Parcel locker=10, Pickup=0')),
    lab('l_sub', 580, 196, T('Produkty', 'Products'), 80), E('formula', 'sub', 'Suma produktów', 660, 192, 100, 28, '', { formula:'{v0} + {v1} + {v2}', suffix:zl, precision:2, fontSize:13, textAlign:'right', bgColor:'transparent', group:true }),
    lab('l_sh', 580, 228, T('Koszt dostawy', 'Delivery cost'), 96), E('formula', 'shv', 'Koszt dostawy', 672, 224, 88, 28, '', { formula:'if({sub} >= 300, 0, {ship})', suffix:zl, precision:2, fontSize:13, textAlign:'right', bgColor:'transparent', group:true }),
    line('sep', 580, 270, 176, '#e2e8f0', 1),
    kpi('total', 580, 284, 176, 90, T('Do zapłaty', 'To pay'), '{sub} + {shv}', '#15803d', { suffix:zl, precision:2 }),
    E('button', 'pay', 'Przejdź do płatności', 24, 428, 200, 44, T('Przejdź do płatności', 'Go to checkout'), { bgColor:G('#15803d', '#0f766e'), fontWeight:'700' }),
    txt('free', 240, 438, 400, 24, T('Darmowa dostawa przy zakupach od 300 zł.', 'Free delivery on orders over PLN 300.'), { fontSize:12, textColor:'#64748b' })
  ];
  out.push({ id:'shop-cart', cat:'Sklep', name:T('Sklep – koszyk', 'Shop – cart'), desc:T('Trzy pozycje z ilością, sposób dostawy (darmowa od 300 zł) i suma do zapłaty liczona na żywo.', 'Three lines with quantities, a delivery method (free over PLN 300) and a live total.'), panel:P(T('Sklep – koszyk', 'Shop – cart'), 800, 500, '#f8fafc', 'Koszyk sklepu z wyceną i dostawą.'), elements:cart });

  PB.examples = (PB.examples || []).concat(out);
  /* kolory projektu szablonów: główny, akcent, etykiety, ramki (puste = szablon takiego nie ma); kalkulatory i rysunki mają je w swoich generatorach */
  const CLR = { booking:['#1e3a8a', '#2563eb', '#475569', '#e2e8f0'], cv:['#1e3a8a', '#dbeafe', '#334155', '#93c5fd'], calc:['#6366f1', '#0284c7', '#475569', '#e2e8f0'], dash:['#0f172a', '#2563eb', '#475569', '#e2e8f0'],
    leave:['#6366f1', '#0ea5e9'], contact:['#0f766e', '#0e7490', '#475569', '#e2e8f0'], survey:['#7c3aed', '#be185d', '#475569', '#e2e8f0'], pricing:['#4f46e5', '#db2777', '#334155', '#e2e8f0'], product:['#2563eb', '#7c3aed', '#475569'],
    invoice:['#0f172a', '#2563eb', '#64748b', '#e2e8f0'], 'shop-grid':['#222222', '#b91c1c', '', '#bdbdbd'], 'shop-gallery':['#111111', '#b91c1c'], 'calc-budget':['#4f46e5', '#9333ea', '#475569', '#e2e8f0'],
    'cv-classic':['#111827', '#4b5563'], 'cv-banner':['#0f766e', '#99f6e4', '#334155'], 'cv-creative':['#c2410c', '#7c2d12', '#431407'], 'cv-timeline':['#111827', '#6b7280', '#334155'],
    'cv-simple':['#111827', '#334155'], 'cv-elegant':['#7f1d1d', '#44403c'], 'cv-it':['#0369a1', '#0b1220', '#334155'], 'cv-first':['#6d28d9', '#2e1065', '#334155'], 'cv-manager':['#0f2a4a', '#92400e', '#334155'],
    'dash-marketing':['#0f172a', '#ec4899', '#475569', '#e2e8f0'], 'dash-finance':['#064e3b', '#059669', '#475569', '#e2e8f0'], 'dash-project':['#4c1d95', '#7c3aed', '#475569', '#e2e8f0'], 'dash-health':['#0284c7', '#16a34a', '#475569', '#e2e8f0'],
    'sheet-offer':['#1e3a8a', '#2563eb', '#334155', '#94a3b8'], 'sheet-checklist':['#16a34a', '#0d9488', '#475569', '#94a3b8'], 'sheet-week':['#7c2d12', '#ea580c'], 'pricing-compare':['#4f46e5', '#0f766e', '#334155'],
    'pricing-toggle':['#4f46e5', '#0369a1', '#475569', '#e2e8f0'], 'shop-variants':['#111827', '#9a3412', '#475569'], 'shop-cart':['#15803d', '#0f766e', '#64748b', '#e2e8f0'] };
  const CLR_NAMES = [T('Główny', 'Primary'), T('Akcent', 'Accent'), T('Etykiety', 'Labels'), T('Ramki', 'Borders')];
  PB.examples.forEach(ex => { if (CLR[ex.id]) ex.colors = CLR[ex.id].map((c, i) => [CLR_NAMES[i], c]).filter(([, c]) => c); });
  /* telefony: panele szersze niż ekran skalują się do jego szerokości (bez przewijania w bok); wąskie zostają w stałym rozmiarze */
  PB.examples.forEach(ex => { if (ex.panel && ex.panel.width > 400 && !ex.panel.mobileMode) ex.panel.mobileMode = 'scale'; });
  Object.assign(dict, { 'Umiejętności': 'Skills', 'Języki': 'Languages', 'Kurier': 'Courier', 'Paczkomat': 'Parcel locker', 'Odbiór osobisty': 'Pickup', 'Styczeń: 120\nLuty: {input_1} * 2': 'January: 120\nFebruary: {input_1} * 2' });
  if (PB.i18n && PB.i18n.register) PB.i18n.register('en', 'English', { dict });
})();
