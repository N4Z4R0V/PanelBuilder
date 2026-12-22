'use strict';
/* =====================================================================
   DODATKOWE SZABLONY: sklep (siatka produktów, karta z galerią), kalkulatory codziennych obliczeń (rabat, cena jednostkowa,
   budżet, podróż, przepis, powierzchnia, zarobki) oraz cztery kolejne układy CV. Zdjęcia to tylko szare makiety do podmiany.
   Angielskie teksty są rejestrowane obok (T(pl, en)), więc szablony tłumaczą się razem z interfejsem.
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
  const P = (title, w, h, bg, ai) => ({ title, width:w, height:h, bgColor:bg, aiDescription:ai || '' });
  const G = (a, b, deg) => `linear-gradient(${deg === undefined ? 90 : deg}deg, ${a} 0%, ${b} 100%)`;
  const out = [];

  /* ======================= SKLEP ======================= */
  const ph = (id, x, y, w, h, o) => E('image', id, 'Zdjęcie produktu – makieta do podmiany', x, y, w, h, '', { bgColor:'#c9d8e1', borderWidth:0, radius:0, ...o });
  const shopBtn = (id, x, y, w, h, o) => E('button', id, 'Przycisk zakupu', x, y, w, h, T('KUP TERAZ', 'BUY NOW'), { bgColor:'transparent', textColor:'#222222', borderWidth:1, borderColor:'#bdbdbd', radius:0, fontSize:11, fontWeight:'600', textAlign:'center', letterSpacing:1, ...o });
  const products = [
    [T('Letni kapelusz', 'Summer hat'), '25,00 zł', '19,00 zł'], [T('Skórzane rękawiczki', 'Leather gloves'), '25,00 zł', '20,00 zł'], [T('Klapki', 'Flip-flops'), '10,00 zł', '7,00 zł'],
    [T('Spódnica dziewczęca', "Girls' skirt"), '175,00 zł', '150,00 zł'], [T('Buty damskie', "Women's shoes"), '20,00 zł', '17,00 zł'], [T('T-shirt męski', "Men's T-shirt"), '300,00 zł', '245,00 zł']
  ];
  const grid = [hd('title', 0, 18, 900, 44, T('Nasze produkty', 'Our products'), { fontSize:28, textAlign:'center', textColor:'#222222' })];
  products.forEach(([name, old, now], i) => {
    const cx = (i % 3) * 300, cy = 84 + Math.floor(i / 3) * 420, mid = cx + 150, k = 'p' + (i + 1);
    grid.push(ph('img_' + k, cx + 30, cy + 10, 240, 240));
    grid.push(txt('name_' + k, cx + 10, cy + 266, 280, 28, name, { fontSize:17, textAlign:'center', textColor:'#222222' }));
    grid.push(txt('old_' + k, mid - 92, cy + 308, 84, 22, old, { fontSize:12, strike:true, textAlign:'right', textColor:'#333333' }));
    grid.push(txt('new_' + k, mid - 4, cy + 304, 100, 26, now, { fontSize:16, fontWeight:'700', textAlign:'left', textColor:'#b91c1c' }));
    grid.push(shopBtn('buy_' + k, mid - 52, cy + 350, 104, 36));
  });
  out.push({ id:'shop-grid', cat:'Sklep', name:T('Sklep – siatka produktów', 'Shop – product grid'), desc:T('Sześć kart produktów (zdjęcie, nazwa, cena przed i po, przycisk) w trzech kolumnach.', 'Six product cards (photo, name, old and new price, button) in three columns.'),
    panel:P(T('Sklep – siatka produktów', 'Shop – product grid'), 900, 930, '#ffffff', 'Siatka produktów sklepu: szare makiety zdjęć do podmiany, nazwy, ceny i przyciski zakupu.'), elements:grid });

  const thumbs = [0, 1, 2].map(i => ph('thumb_' + (i + 1), 0, i * 140, 98, 130));
  const gallery = [
    ...thumbs,
    ph('photo_main', 108, 0, 408, 410),
    E('button', 'prev', 'Poprzednie zdjęcie', 108, 187, 36, 36, '‹', { bgColor:'#ffffff', textColor:'#333333', borderWidth:0, radius:0, fontSize:22, textAlign:'center', opacity:80 }),
    E('button', 'next', 'Następne zdjęcie', 480, 187, 36, 36, '›', { bgColor:'#ffffff', textColor:'#333333', borderWidth:0, radius:0, fontSize:22, textAlign:'center', opacity:80 }),
    hd('name', 572, 70, 460, 56, T('Buty damskie', "Women's shoes"), { fontSize:42, fontWeight:'400', textColor:'#111111' }),
    txt('old', 572, 168, 70, 24, '20,00 zł', { fontSize:14, strike:true, textColor:'#333333' }),
    txt('new', 648, 160, 200, 36, '17,00 zł', { fontSize:28, fontWeight:'700', textColor:'#b91c1c' }),
    txt('desc', 572, 222, 460, 56, T('Przykładowy tekst. Lorem ipsum dolor sit amet, consectetur adipiscing elit nullam nunc justo sagittis suscipit.', 'Sample text. Lorem ipsum dolor sit amet, consectetur adipiscing elit nullam nunc justo sagittis suscipit.'), { fontSize:14, lineHeight:150, textColor:'#222222' }),
    shopBtn('buy', 572, 306, 172, 44, { borderWidth:2, borderColor:'#111111', fontSize:13, fontWeight:'700', letterSpacing:2 })
  ];
  out.push({ id:'shop-gallery', cat:'Sklep', name:T('Sklep – karta z galerią', 'Shop – product page with gallery'), desc:T('Miniatury po lewej, duże zdjęcie ze strzałkami, tytuł, cena przed i po, opis i przycisk.', 'Thumbnails on the left, a large photo with arrows, title, old and new price, description and a button.'),
    panel:P(T('Sklep – karta z galerią', 'Shop – product page with gallery'), 1040, 410, '#ffffff', 'Strona produktu: galeria zdjęć (makiety), tytuł, cena z przekreśloną starą ceną, opis i przycisk zakupu.'), elements:gallery });

  /* ======================= KALKULATORY ======================= */
  /* generator: lewa karta = pola, prawa karta = wyniki + wynik główny (KPI) + uwaga */
  function calcT(o) {
    const el = [], fh = o.fields.length * 62 + 36, rh = o.rows.length * 38 + 124 + (o.note ? 56 : 0), ch = Math.max(fh, rh), H = 80 + ch + 16;
    el.push(box('hdr', 0, 0, 640, 64, { bgColor:G(o.accent, o.accent2) }));
    el.push(hd('title', 24, 14, 580, 34, o.title, { fontSize:22, textColor:'#ffffff' }));
    el.push(box('card_l', 16, 80, 300, ch, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10 }));
    el.push(box('card_r', 332, 80, 292, ch, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10 }));
    o.fields.forEach((f, i) => {
      const y = 94 + i * 62;
      el.push(lab('l_' + f.id, 32, y, f.label, 268));
      if (f.opts) el.push(E('select', f.id, f.label, 32, y + 22, 268, 34, f.opts));
      else el.push(E('input', f.id, f.label, 32, y + 22, 268, 34, String(f.value), { inputType:'number' }));
    });
    o.rows.forEach((r, i) => {
      const y = 94 + i * 38;
      el.push(lab('r_' + r.id, 348, y + 4, r.label, 150));
      el.push(E('formula', r.id, r.label, 470, y, 138, 28, '', { formula:r.formula, suffix:r.suffix || '', precision:r.precision, fontSize:r.big ? 17 : 15, fontWeight:r.big ? '700' : '400', textAlign:'right', bgColor:'transparent', textColor:r.big ? o.accent : '#0f172a' }));
    });
    const ky = 94 + o.rows.length * 38 + 6;
    el.push(line('sep', 348, ky, 260, '#e2e8f0', 1));
    el.push(E('kpi', 'main', o.main.label, 348, ky + 14, 260, 90, o.main.label, { kpiValue:o.main.formula, trend:'', suffix:o.main.suffix || '', precision:o.main.precision, accent:o.accent }));
    if (o.note) el.push(txt('note', 348, ky + 112, 260, 50, o.note, { fontSize:11, textColor:'#64748b' }));
    return { id:o.id, colors:[['Główny', o.accent], ['Akcent', o.accent2], ['Etykiety', '#475569'], ['Ramki', '#e2e8f0']], cat:'Kalkulatory', name:o.name, desc:o.desc, panel:P(o.name, 640, H, '#f8fafc', o.ai), elements:el };
  }
  const zl = T(' zł', ' zł');

  out.push(calcT({ id:'calc-discount', name:T('Kalkulator rabatu', 'Discount calculator'), title:T('Cena po zniżce', 'Price after discount'), accent:'#e11d48', accent2:'#9333ea',
    desc:T('Cena po zniżce = cena × (1 − rabat). Pokazuje, ile oszczędzasz.', 'Price after discount = price × (1 − discount). Shows how much you save.'),
    ai:'Kalkulator rabatu: cena początkowa i procent zniżki dają cenę końcową i oszczędność.',
    fields:[{ id:'price', label:T('Cena początkowa (zł)', 'Original price (PLN)'), value:200 }, { id:'disc', label:T('Zniżka (%)', 'Discount (%)'), value:30 }],
    rows:[{ id:'saved', label:T('Oszczędzasz', 'You save'), formula:'{price} * {disc} / 100', suffix:zl, precision:2 }, { id:'factor', label:T('Mnożnik ceny', 'Price multiplier'), formula:'1 - {disc} / 100', precision:2 }],
    main:{ label:T('Do zapłaty', 'To pay'), formula:'{price} * (1 - {disc} / 100)', suffix:zl, precision:2 }, note:T('Przykład: 200 zł i zniżka 30% = 200 × 0,7 = 140 zł.', 'Example: PLN 200 and a 30% discount = 200 × 0.7 = PLN 140.') }));

  out.push(calcT({ id:'calc-unit', name:T('Porównanie cen jednostkowych', 'Unit price comparison'), title:T('Która oferta jest tańsza?', 'Which offer is cheaper?'), accent:'#0d9488', accent2:'#0369a1',
    desc:T('Cena za kilogram dla dwóch opakowań i wskazanie korzystniejszej oferty.', 'Price per kilogram for two packages and a pick of the better offer.'),
    ai:'Porównanie cen jednostkowych dwóch ofert na podstawie ceny i wagi.',
    fields:[{ id:'pa', label:T('Oferta A – cena (zł)', 'Offer A – price (PLN)'), value:25 }, { id:'wa', label:T('Oferta A – waga (g)', 'Offer A – weight (g)'), value:500 }, { id:'pb', label:T('Oferta B – cena (zł)', 'Offer B – price (PLN)'), value:14 }, { id:'wb', label:T('Oferta B – waga (g)', 'Offer B – weight (g)'), value:250 }],
    rows:[{ id:'ua', label:T('Oferta A – za kg', 'Offer A – per kg'), formula:'{pa} / {wa} * 1000', suffix:zl, precision:2 }, { id:'ub', label:T('Oferta B – za kg', 'Offer B – per kg'), formula:'{pb} / {wb} * 1000', suffix:zl, precision:2 }, { id:'dif', label:T('Różnica za kg', 'Difference per kg'), formula:'abs({ua} - {ub})', suffix:zl, precision:2 }],
    main:{ label:T('Tańsza oferta (nr)', 'Cheaper offer (no.)'), formula:'if({ua} <= {ub}, 1, 2)', precision:0 }, note:T('1 = oferta A, 2 = oferta B. Cena za jednostkę = cena całkowita / waga.', '1 = offer A, 2 = offer B. Unit price = total price / weight.') }));

  /* budżet domowy – własny układ z wykresem */
  const bud = [
    box('hdr', 0, 0, 700, 64, { bgColor:G('#4f46e5', '#9333ea') }), hd('title', 24, 14, 600, 34, T('Budżet domowy – miesiąc', 'Household budget – month'), { fontSize:22, textColor:'#ffffff' }),
    box('card_l', 16, 80, 320, 372, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10 }), box('card_r', 352, 80, 332, 372, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10 }),
    ...[['inc', T('Przychody (zł)', 'Income (PLN)'), 6500], ['rent', T('Czynsz i rachunki (zł)', 'Rent and bills (PLN)'), 2200], ['food', T('Jedzenie (zł)', 'Food (PLN)'), 1400], ['trans', T('Transport (zł)', 'Transport (PLN)'), 500], ['oth', T('Pozostałe wydatki (zł)', 'Other expenses (PLN)'), 900]].flatMap(([id, l, v], i) => [lab('l_' + id, 32, 94 + i * 70, l, 288), E('input', id, l, 32, 116 + i * 70, 288, 34, String(v), { inputType:'number' })]),
    lab('r_exp', 368, 98, T('Wydatki razem', 'Total expenses'), 160), E('formula', 'exp', 'Suma wydatków', 530, 94, 138, 28, '', { formula:'{rent} + {food} + {trans} + {oth}', suffix:zl, precision:2, fontSize:15, textAlign:'right', bgColor:'transparent' }),
    lab('r_rate', 368, 136, T('Stopa oszczędności', 'Savings rate'), 160), E('formula', 'rate', 'Procent przychodów odłożony', 530, 132, 138, 28, '', { formula:'if({inc} > 0, ({inc} - {exp}) / {inc} * 100, 0)', suffix:'%', precision:1, fontSize:15, textAlign:'right', bgColor:'transparent' }),
    line('sep', 368, 176, 300, '#e2e8f0', 1),
    E('kpi', 'save', 'Oszczędności = przychody − wydatki', 368, 190, 300, 90, T('Oszczędności', 'Savings'), { kpiValue:'{inc} - {exp}', trend:'', suffix:zl, precision:2, accent:'#4f46e5' }),
    E('chart', 'ch', 'Struktura wydatków', 368, 294, 300, 146, '', { chartType:'donut', data:T('Czynsz', 'Rent') + ': {rent}\n' + T('Jedzenie', 'Food') + ': {food}\n' + T('Transport', 'Transport') + ': {trans}\n' + T('Pozostałe', 'Other') + ': {oth}', fontSize:11, borderWidth:0, accent:'#4f46e5' })
  ];
  out.push({ id:'calc-budget', cat:'Kalkulatory', name:T('Budżet domowy', 'Household budget'), desc:T('Przychody − wydatki = oszczędności, stopa oszczędności i wykres struktury wydatków.', 'Income − expenses = savings, savings rate and an expense breakdown chart.'),
    panel:P(T('Budżet domowy', 'Household budget'), 700, 468, '#f8fafc', 'Budżet domowy: przychody i cztery kategorie wydatków dają oszczędności, stopę oszczędności i wykres.'), elements:bud });

  out.push(calcT({ id:'calc-trip', name:T('Czas dojazdu i koszt paliwa', 'Travel time and fuel cost'), title:T('Podróż samochodem', 'Car trip'), accent:'#0284c7', accent2:'#4338ca',
    desc:T('Czas = droga / prędkość oraz koszt = dystans/100 × spalanie × cena litra.', 'Time = distance / speed and cost = distance/100 × consumption × price per litre.'),
    ai:'Kalkulator podróży: czas dojazdu i koszt paliwa na trasie.',
    fields:[{ id:'dist', label:T('Dystans (km)', 'Distance (km)'), value:300 }, { id:'speed', label:T('Średnia prędkość (km/h)', 'Average speed (km/h)'), value:60 }, { id:'cons', label:T('Spalanie (l / 100 km)', 'Consumption (l / 100 km)'), value:6 }, { id:'fuel', label:T('Cena litra (zł)', 'Price per litre (PLN)'), value:6.5 }],
    rows:[{ id:'hrs', label:T('Czas (godziny)', 'Time (hours)'), formula:'{dist} / {speed}', precision:2 }, { id:'hm', label:T('Czas (g:min)', 'Time (h:min)'), formula:'concat(floor({hrs}), " h ", round(({hrs} - floor({hrs})) * 60), " min")' }, { id:'litres', label:T('Zużycie paliwa (l)', 'Fuel used (l)'), formula:'{dist} / 100 * {cons}', precision:1 }],
    main:{ label:T('Koszt paliwa', 'Fuel cost'), formula:'{dist} / 100 * {cons} * {fuel}', suffix:zl, precision:2 }, note:T('Przykład: 300 km, 6 l/100 km, 6,50 zł = 117 zł; przy 60 km/h to 5 godzin.', 'Example: 300 km, 6 l/100 km, PLN 6.50 = PLN 117; at 60 km/h that is 5 hours.') }));

  out.push(calcT({ id:'calc-recipe', name:T('Skalowanie przepisu', 'Recipe scaler'), title:T('Przepis na inną liczbę porcji', 'Recipe for a different number of portions'), accent:'#ea580c', accent2:'#be123c',
    desc:T('Nowa ilość = ilość z przepisu × (docelowe porcje / porcje w przepisie).', 'New amount = recipe amount × (target portions / recipe portions).'),
    ai:'Skalowanie przepisu: przelicza składniki na docelową liczbę porcji.',
    fields:[{ id:'p0', label:T('Porcje w przepisie', 'Portions in the recipe'), value:4 }, { id:'p1', label:T('Docelowa liczba porcji', 'Target portions'), value:6 }, { id:'i1', label:T('Makaron (g)', 'Pasta (g)'), value:200 }, { id:'i2', label:T('Sos pomidorowy (ml)', 'Tomato sauce (ml)'), value:300 }],
    rows:[{ id:'k', label:T('Współczynnik', 'Scale factor'), formula:'{p1} / {p0}', precision:2 }, { id:'o1', label:T('Makaron', 'Pasta'), formula:'{i1} * {p1} / {p0}', suffix:' g', precision:0 }, { id:'o2', label:T('Sos pomidorowy', 'Tomato sauce'), formula:'{i2} * {p1} / {p0}', suffix:' ml', precision:0 }],
    main:{ label:T('Makaron na całość', 'Pasta in total'), formula:'{i1} * {p1} / {p0}', suffix:' g', precision:0 }, note:T('Przykład: 200 g na 4 osoby, a gotujesz dla 6: 200 × 6/4 = 300 g.', 'Example: 200 g for 4 people and you cook for 6: 200 × 6/4 = 300 g.') }));

  out.push(calcT({ id:'calc-area', name:T('Powierzchnia i materiał', 'Area and materials'), title:T('Remont – ile paneli kupić?', 'Renovation – how many packs to buy?'), accent:'#65a30d', accent2:'#15803d',
    desc:T('Pole = długość × szerokość, z zapasem na odpady i liczbą paczek.', 'Area = length × width, with a waste allowance and the number of packs.'),
    ai:'Kalkulator powierzchni: pole pokoju, zapas materiału i liczba paczek.',
    fields:[{ id:'len', label:T('Długość (m)', 'Length (m)'), value:5 }, { id:'wid', label:T('Szerokość (m)', 'Width (m)'), value:4 }, { id:'waste', label:T('Zapas na odpady (%)', 'Waste allowance (%)'), value:10 }, { id:'pack', label:T('Powierzchnia paczki (m²)', 'Area per pack (m²)'), value:2.2 }],
    rows:[{ id:'area', label:T('Powierzchnia', 'Area'), formula:'{len} * {wid}', suffix:' m²', precision:2 }, { id:'need', label:T('Z zapasem', 'With allowance'), formula:'{len} * {wid} * (1 + {waste} / 100)', suffix:' m²', precision:2 }],
    main:{ label:T('Paczek do kupienia', 'Packs to buy'), formula:'ceil({len} * {wid} * (1 + {waste} / 100) / {pack})', precision:0 }, note:T('Przykład: pokój 4 m × 5 m = 20 m² paneli podłogowych.', 'Example: a 4 m × 5 m room needs 20 m² of floor panels.') }));

  out.push(calcT({ id:'calc-wage', name:T('Zarobki godzinowe', 'Hourly earnings'), title:T('Stawka × godziny', 'Rate × hours'), accent:'#7c3aed', accent2:'#be185d',
    desc:T('Zarobek = stawka × godziny, z nadgodzinami według mnożnika.', 'Earnings = rate × hours, with overtime at a multiplier.'),
    ai:'Kalkulator zarobków: stawka godzinowa, godziny podstawowe i nadgodziny.',
    fields:[{ id:'rate', label:T('Stawka godzinowa (zł)', 'Hourly rate (PLN)'), value:35 }, { id:'hours', label:T('Godziny podstawowe', 'Regular hours'), value:160 }, { id:'ot', label:T('Nadgodziny', 'Overtime hours'), value:10 }, { id:'mult', label:T('Mnożnik nadgodzin', 'Overtime multiplier'), opts:'×1.5=1.5, ×2=2, ×1=1' }],
    rows:[{ id:'base', label:T('Podstawa', 'Base pay'), formula:'{rate} * {hours}', suffix:zl, precision:2 }, { id:'otp', label:T('Dopłata za nadgodziny', 'Overtime pay'), formula:'{rate} * {ot} * {mult}', suffix:zl, precision:2 }],
    main:{ label:T('Razem', 'Total'), formula:'{rate} * {hours} + {rate} * {ot} * {mult}', suffix:zl, precision:2 }, note:T('Przykład: szybkie przeliczenie, ile przyniesie dodatkowy dyżur lub nadgodziny.', 'Example: a quick check of what an extra shift or overtime brings.') }));

  /* ======================= CV – cztery kolejne układy ======================= */
  const NAME = 'Anna Nowak', ROLE = 'Specjalistka ds. marketingu';
  const J = [
    ['Starsza specjalistka ds. marketingu – Sklep Online S.A.', '2021 – obecnie · Poznań', 'Prowadzenie budżetu 1,2 mln zł rocznie, wzrost sprzedaży z kanałów płatnych o 38%, wdrożenie automatyzacji e-mail.'],
    ['Specjalistka ds. SEO – Agencja Wzrost', '2018 – 2021 · Warszawa', 'Audyty techniczne i contentowe dla 25 klientów, podwojenie ruchu organicznego w serwisach e-commerce.'],
    ['Młodsza specjalistka – Studio Reklamy', '2016 – 2018 · Poznań', 'Obsługa social mediów, przygotowanie newsletterów i raportów miesięcznych.']
  ];
  const PROFILE = 'Marketerka z 7-letnim doświadczeniem w e-commerce i SaaS. Prowadzę kampanie płatne i organiczne, buduję lejki sprzedażowe oraz raporty oparte na danych. Szukam roli, w której połączę strategię z praktycznym działaniem.';
  const EDU = ['Magister zarządzania, specjalność marketing – Uniwersytet Ekonomiczny w Poznaniu\n2014 – 2016', 'Licencjat ekonomii – Uniwersytet Ekonomiczny w Poznaniu\n2011 – 2014'];
  const SK = ['Marketing cyfrowy', 'SEO / SEM', 'Analityka (GA4)', 'Copywriting', 'Zarządzanie projektami'], SKV = [92, 85, 78, 88, 80];
  const LANGS = ['Angielski – C1', 'Niemiecki – B1'], INT = 'Fotografia podróżnicza, bieganie, planszówki, wolontariat w schronisku.';
  const RODO = 'Wyrażam zgodę na przetwarzanie moich danych osobowych dla potrzeb rekrutacji.';
  const CONT = ['anna.nowak@example.com', '+48 600 123 456', 'Poznań, Polska', 'linkedin.com/in/annanowak'];
  const CONT_EN = ['anna.nowak@example.com', '+48 600 123 456', 'Poznań, Poland', 'linkedin.com/in/annanowak'], LANGS_EN = ['English – C1', 'German – B1'], SK_EN = ['Digital marketing', 'SEO / SEM', 'Analytics (GA4)', 'Copywriting', 'Project management'];
  const jn = (arr, en, sep) => { const s = arr.join(sep); dict[s] = en.join(sep); return s; };   // złożone teksty: tłumaczenie składane z tych samych części
  const cvPanel = (n, d) => P(T('CV – ', 'CV – ') + NAME, 794, 1123, '#ffffff', d);

  // wizytówka w kodzie QR: telefon po zeskanowaniu proponuje zapisanie kontaktu
  const cvQr = (x, y, s, color, o) => E('qrcode', 'qr', 'Wizytówka: telefon po zeskanowaniu zapisze kontakt', x, y, s, s, '', { qrKind:'vcard', qrName:NAME, qrPhone:CONT[1], qrMail:CONT[0], codeColor:color, bgColor:'transparent', ...o });
  const QR_T = T('Zeskanuj, aby zapisać kontakt', 'Scan to save the contact');

  /* wariant 2: klasyczne, jedna kolumna, szeryfowe */
  const c2h = (id, y, t) => [hd(id, 48, y, 698, 26, t, { fontSize:15, fontFamily:'Georgia', fontWeight:'700', uppercase:true, letterSpacing:1.5, textColor:'#111827' }), line(id + '_ln', 48, y + 30, 698, '#111827', 1)];
  const cv2 = [
    cvQr(648, 32, 98, '#111827'),
    hd('name', 48, 40, 580, 52, NAME, { fontSize:40, fontFamily:'Georgia', fontWeight:'400', textColor:'#111827' }),
    txt('role', 48, 94, 580, 24, ROLE, { fontSize:16, fontFamily:'Georgia', italic:true, textColor:'#4b5563' }),
    txt('contact', 48, 126, 580, 22, jn(CONT, CONT_EN, '  ·  '), { fontSize:12, textColor:'#4b5563' }),
    ...c2h('h_pro', 172, 'Profil'), txt('pro', 48, 214, 698, 80, PROFILE, { fontSize:13, lineHeight:150 }),
    ...c2h('h_exp', 310, 'Doświadczenie'),
    ...J.flatMap((j, i) => [txt('jt' + i, 48, 354 + i * 132, 698, 22, j[0], { fontSize:14, fontWeight:'700', textColor:'#111827' }), txt('jm' + i, 48, 376 + i * 132, 698, 18, j[1], { fontSize:12, italic:true, textColor:'#6b7280' }), txt('jd' + i, 48, 398 + i * 132, 698, 70, j[2], { fontSize:13, lineHeight:145 })]),
    ...c2h('h_edu', 756, 'Wykształcenie'), txt('edu1', 48, 800, 698, 40, EDU[0], { fontSize:13 }), txt('edu2', 48, 850, 698, 40, EDU[1], { fontSize:13 }),
    ...c2h('h_sk', 912, 'Umiejętności'), txt('sk', 48, 954, 698, 24, jn(SK, SK_EN, '  ·  '), { fontSize:13 }),
    ...c2h('h_lang', 996, 'Języki'), txt('lang', 48, 1038, 698, 24, jn(LANGS, LANGS_EN, '  ·  '), { fontSize:13 }),
    txt('rodo', 48, 1078, 698, 30, RODO, { fontSize:11, textColor:'#6b7280' })
  ];
  out.push({ id:'cv-classic', cat:'CV', name:T('CV klasyczne – jedna kolumna', 'CV classic – single column'), desc:T('Spokojny układ A4 z szeryfowym nagłówkiem, liniami sekcji i czytelnym tekstem – do wydruku.', 'A calm A4 layout with a serif heading, section rules and readable text – made for printing.'), panel:cvPanel(2, 'Życiorys A4, układ jednokolumnowy.'), elements:cv2 });

  /* wariant 3: baner na górze + dwie kolumny */
  const c3 = '#0f766e';
  const cv3 = [
    box('banner', 0, 0, 794, 170, { bgColor:'linear-gradient(90deg, #0f766e 0%, #0e7490 100%)' }),
    E('image', 'avatar', 'Zdjęcie profilowe – makieta', 622, 24, 124, 124, '', { radius:14, borderWidth:3, borderColor:'#ffffff', bgColor:'#99f6e4', textColor:'#0f766e' }),
    hd('name', 44, 38, 540, 52, NAME, { fontSize:38, textColor:'#ffffff' }), txt('role', 44, 94, 540, 24, ROLE, { fontSize:16, textColor:'#ccfbf1' }),
    txt('contact', 44, 128, 560, 20, jn(CONT.slice(0, 3), CONT_EN.slice(0, 3), '  ·  '), { fontSize:12, textColor:'#ccfbf1' }),
    hd('h_pro', 44, 196, 470, 26, 'Profil', { fontSize:17, textColor:c3 }), txt('pro', 44, 228, 470, 96, PROFILE, { fontSize:12.5, lineHeight:150 }),
    hd('h_exp', 44, 344, 470, 26, 'Doświadczenie', { fontSize:17, textColor:c3 }), line('ln1', 44, 378, 470, G('#0f766e', '#99f6e4'), 2),
    ...J.flatMap((j, i) => [txt('jt' + i, 44, 392 + i * 138, 470, 22, j[0], { fontSize:13.5, fontWeight:'700', textColor:'#0f172a' }), txt('jm' + i, 44, 414 + i * 138, 470, 18, j[1], { fontSize:11.5, textColor:'#64748b' }), txt('jd' + i, 44, 436 + i * 138, 470, 70, j[2], { fontSize:12.5, lineHeight:145 })]),
    hd('h_edu', 44, 812, 470, 26, 'Wykształcenie', { fontSize:17, textColor:c3 }), line('ln2', 44, 846, 470, G('#0f766e', '#99f6e4'), 2), txt('edu1', 44, 858, 470, 46, EDU[0], { fontSize:12.5 }), txt('edu2', 44, 908, 470, 40, EDU[1], { fontSize:12.5 }),
    box('side', 548, 170, 246, 953, { bgColor:'#f0fdfa' }),
    txt('h_sk', 572, 196, 200, 18, 'UMIEJĘTNOŚCI', { fontSize:11, fontWeight:'700', textColor:c3, letterSpacing:1 }),
    ...SK.flatMap((s, i) => [txt('sk_l' + i, 572, 224 + i * 48, 200, 18, s, { fontSize:12, textColor:'#0f172a' }), E('progress', 'sk_p' + i, 'Poziom umiejętności', 572, 248 + i * 48, 198, 8, '', { value:SKV[i], bgColor:'#ccfbf1', accent:c3, radius:4 })]),
    txt('h_lang', 572, 474, 200, 18, 'JĘZYKI', { fontSize:11, fontWeight:'700', textColor:c3, letterSpacing:1 }), txt('lang', 572, 500, 200, 50, jn(LANGS, LANGS_EN, '\n'), { fontSize:12, lineHeight:160 }),
    txt('h_int', 572, 580, 200, 18, 'ZAINTERESOWANIA', { fontSize:11, fontWeight:'700', textColor:c3, letterSpacing:1 }), txt('int', 572, 606, 200, 80, INT, { fontSize:12, lineHeight:150 }),
    txt('www', 572, 706, 200, 36, CONT[3], { fontSize:11.5, textColor:c3 }),
    cvQr(572, 770, 130, '#134e4a'), txt('qr_t', 572, 906, 200, 20, QR_T, { fontSize:11, textColor:c3 }),
    txt('rodo', 44, 1070, 470, 30, RODO, { fontSize:11, textColor:'#64748b' })
  ];
  out.push({ id:'cv-banner', cat:'CV', name:T('CV z banerem', 'CV with a banner'), desc:T('Kolorowy baner z imieniem i zdjęciem, główna kolumna z doświadczeniem i boczna z umiejętnościami.', 'A coloured banner with the name and photo, a main column with experience and a side column with skills.'), panel:cvPanel(3, 'Życiorys A4 z kolorowym banerem i dwiema kolumnami.'), elements:cv3 });

  /* wariant 4: kreatywne – pasek po prawej, plakietki umiejętności */
  const c4 = '#c2410c';
  const cv4 = [
    box('side', 534, 0, 260, 1123, { bgColor:'#fff7ed' }), box('bar', 0, 0, 16, 1123, { bgColor:G(c4, '#7c2d12', 180) }),
    hd('name', 40, 40, 260, 50, NAME, { fontSize:38, textColor:G('#7c2d12', c4) }), txt('role', 40, 92, 470, 24, ROLE, { uppercase:true, fontSize:13, fontWeight:'600', letterSpacing:2, textColor:c4 }),
    hd('h_pro', 40, 150, 470, 24, 'Profil', { fontSize:17, textColor:'#7c2d12' }), txt('pro', 40, 182, 470, 96, PROFILE, { fontSize:12.5, lineHeight:150 }),
    hd('h_exp', 40, 304, 470, 24, 'Doświadczenie', { fontSize:17, textColor:'#7c2d12' }),
    E('shape', 'axis', '', 47, 350, 2, 370, '', { shape:'rect', stroke:'transparent', strokeWidth:0, radius:0, bgColor:G(c4, '#fed7aa', 180) }),
    ...J.flatMap((j, i) => [box('dot' + i, 40, 342 + i * 150, 16, 16, { bgColor:c4, radius:8 }), txt('jt' + i, 64, 342 + i * 150, 446, 22, j[0], { fontSize:13.5, fontWeight:'700', textColor:'#1f2937' }), txt('jm' + i, 64, 364 + i * 150, 446, 18, j[1], { fontSize:11.5, textColor:'#9a3412' }), txt('jd' + i, 64, 386 + i * 150, 446, 70, j[2], { fontSize:12.5, lineHeight:145 })]),
    hd('h_edu', 40, 806, 470, 24, 'Wykształcenie', { fontSize:17, textColor:'#7c2d12' }), txt('edu1', 40, 844, 470, 46, EDU[0], { fontSize:12.5 }), txt('edu2', 40, 894, 470, 40, EDU[1], { fontSize:12.5 }),
    E('image', 'avatar', 'Zdjęcie profilowe – makieta', 584, 40, 160, 160, '', { radius:20, borderWidth:0, bgColor:'#fdba74', textColor:'#7c2d12' }),
    txt('h_ct', 560, 236, 210, 18, 'KONTAKT', { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:c4 }), txt('ct', 560, 260, 210, 100, jn(CONT, CONT_EN, '\n'), { fontSize:12, lineHeight:170, textColor:'#431407' }),
    txt('h_sk', 560, 396, 210, 18, 'UMIEJĘTNOŚCI', { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:c4 }),
    ...SK.map((s, i) => E('badge', 'sk' + i, 'Umiejętność', 560, 424 + i * 36, 200, 26, s, { bgColor:'#ffedd5', textColor:'#9a3412', radius:13, fontSize:12, fontWeight:'600' })),
    txt('h_lang', 560, 626, 210, 18, 'JĘZYKI', { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:c4 }), txt('lang', 560, 652, 210, 50, jn(LANGS, LANGS_EN, '\n'), { fontSize:12, lineHeight:170, textColor:'#431407' }),
    txt('h_int', 560, 726, 210, 18, 'ZAINTERESOWANIA', { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:c4 }), txt('int', 560, 752, 210, 80, INT, { fontSize:12, lineHeight:150, textColor:'#431407' }),
    cvQr(560, 856, 130, '#7c2d12'), txt('qr_t', 560, 992, 210, 20, QR_T, { fontSize:11, textColor:'#9a3412' }),
    txt('rodo', 40, 1070, 470, 30, RODO, { fontSize:11, textColor:'#78716c' })
  ];
  out.push({ id:'cv-creative', cat:'CV', name:T('CV kreatywne – pomarańczowe', 'CV creative – orange'), desc:T('Ciepły pasek po prawej, plakietki umiejętności i oś doświadczenia z punktami.', 'A warm right sidebar, skill badges and an experience timeline with dots.'), panel:cvPanel(4, 'Życiorys A4: kreatywny układ z paskiem po prawej.'), elements:cv4 });

  /* wariant 5: minimalistyczne – oś czasu z lewej, etykiety w kolumnie */
  const c5 = '#111827';
  const cv5 = [
    E('shape', 'rail', '', 149, 347, 2, 350, '', { shape:'rect', stroke:'transparent', strokeWidth:0, radius:0, bgColor:G(c5, '#e5e7eb', 180) }), cvQr(664, 88, 90, c5),
    hd('name', 40, 44, 560, 56, NAME, { fontSize:44, fontWeight:'300', textColor:c5, letterSpacing:1 }), txt('role', 40, 104, 560, 22, ROLE, { fontSize:15, textColor:'#6b7280' }),
    txt('contact', 40, 140, 610, 40, jn(CONT, CONT_EN, '   '), { fontSize:11.5, textColor:'#6b7280' }),
    line('top', 40, 196, 714, G(c5, '#d1d5db'), 2),
    txt('h_pro', 40, 222, 134, 18, 'PROFIL', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }), txt('pro', 176, 218, 578, 90, PROFILE, { fontSize:12.5, lineHeight:150 }),
    txt('h_exp', 40, 304, 134, 18, 'DOŚWIADCZENIE', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }),
    ...J.flatMap((j, i) => [box('dot' + i, 142, 339 + i * 140, 16, 16, { bgColor:c5, radius:8 }), txt('jm' + i, 40, 338 + i * 140, 100, 36, j[1].replace(' · ', '\n'), { fontSize:11, textColor:'#6b7280', textAlign:'left' }), txt('jt' + i, 176, 336 + i * 140, 578, 22, j[0], { fontSize:13.5, fontWeight:'700', textColor:c5 }), txt('jd' + i, 176, 360 + i * 140, 578, 70, j[2], { fontSize:12.5, lineHeight:145 })]),
    txt('h_edu', 40, 770, 134, 18, 'WYKSZTAŁCENIE', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }), txt('edu1', 176, 766, 578, 40, EDU[0], { fontSize:12.5 }), txt('edu2', 176, 816, 578, 40, EDU[1], { fontSize:12.5 }),
    txt('h_sk', 40, 900, 134, 18, 'UMIEJĘTNOŚCI', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }),
    ...SK.map((s, i) => E('badge', 'sk' + i, 'Umiejętność', 176 + (i % 3) * 190, 896 + Math.floor(i / 3) * 38, 178, 28, s, { bgColor:'#f3f4f6', textColor:c5, radius:6, fontSize:12 })),
    txt('h_lang', 40, 990, 134, 18, 'JĘZYKI', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }), txt('lang', 176, 986, 578, 24, jn(LANGS, LANGS_EN, '   ·   '), { fontSize:12.5 }),
    txt('h_int', 40, 1030, 134, 18, 'ZAINTERESOWANIA', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }), txt('int', 176, 1026, 578, 24, INT, { fontSize:12.5 }),
    txt('rodo', 40, 1082, 714, 24, RODO, { fontSize:11, textColor:'#6b7280' })
  ];
  out.push({ id:'cv-timeline', cat:'CV', name:T('CV minimalistyczne – oś czasu', 'CV minimal – timeline'), desc:T('Jasny, oszczędny układ: etykiety sekcji po lewej, oś czasu i plakietki umiejętności.', 'A light, restrained layout: section labels on the left, a timeline and skill badges.'), panel:cvPanel(5, 'Życiorys A4: minimalistyczny z osią czasu.'), elements:cv5 });

  /* ======================= rejestracja ======================= */
  PB.examples = (PB.examples || []).concat(out);
  PB.exampleCats = ['Formularze', 'Cenniki i produkty', 'Sklep', 'CV', 'Kalkulatory', 'Dashboardy', 'Arkusze PDF'];
  Object.assign(dict, { 'Sklep': 'Shop', 'Nasze produkty': 'Our products', 'KUP TERAZ': 'BUY NOW', 'DOŚWIADCZENIE': 'EXPERIENCE', 'WYKSZTAŁCENIE': 'EDUCATION' });
  J.forEach(j => { dict[j[1].replace(' · ', '\n')] = j[1].replace('obecnie', 'present').replace(' · ', '\n'); });
  if (PB.i18n && PB.i18n.register) PB.i18n.register('en', 'English', { dict });
})();
