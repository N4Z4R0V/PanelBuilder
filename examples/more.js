'use strict';
/* =====================================================================
   DODATKOWE SZABLONY: sklep (siatka produktów, karta z galerią), kalkulatory codziennych obliczeń (rabat, cena jednostkowa,
   budżet, podróż, przepis, powierzchnia, zarobki) oraz dziewięć kolejnych układów CV. Zdjęcia to tylko szare makiety do podmiany.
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
    fields:[{ id:'price', label:T('Cena początkowa (zł)', 'Original price (PLN)'), value:200 }, { id:'disc', label:T('Zniżka (%)', 'Discount (%)'), value:30 }, { id:'qty', label:T('Liczba sztuk', 'Quantity'), value:1 }],
    rows:[{ id:'saved', label:T('Oszczędzasz', 'You save'), formula:'{price} * {disc} / 100 * {qty}', suffix:zl, precision:2 }, { id:'factor', label:T('Mnożnik ceny', 'Price multiplier'), formula:'1 - {disc} / 100', precision:2 }],
    main:{ label:T('Do zapłaty', 'To pay'), formula:'{price} * (1 - {disc} / 100) * {qty}', suffix:zl, precision:2 }, note:T('Przykład: 200 zł i zniżka 30% = 200 × 0,7 = 140 zł.', 'Example: PLN 200 and a 30% discount = 200 × 0.7 = PLN 140.') }));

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
  const cvQr = (x, y, s, color, o) => E('qrcode', 'qr', 'Wizytówka: telefon po zeskanowaniu zapisze kontakt', x, y, s, s, '', { qrKind:'vcard', qrName:NAME, qrPhone:CONT[1], qrMail:CONT[0], codeColor:color, radius:8, ...o });
  const QR_T = T('Zeskanuj, aby zapisać kontakt', 'Scan to save the contact');

  // punkty listy są w słowniku także osobno, bo miniatura w galerii tłumaczy je pojedynczo
  const list = (id, x, y, w, h, items, o) => items.forEach(i => T(i[0], i[1])) || txt(id, x, y, w, h, T(items.map(i => i[0]).join('\n'), items.map(i => i[1]).join('\n')), { tag:'ul', fontSize:13, lineHeight:145, ...o });
  // zadania w kolejnych pracach; tych samych tekstów używa „Nowoczesne CV” w manifest.js
  const JL = [
    [['Prowadzenie budżetu reklamowego 1,2 mln zł rocznie', 'Managed a yearly advertising budget of PLN 1.2 million'], ['Wzrost sprzedaży z kanałów płatnych o 38%', 'Increased sales from paid channels by 38%'], ['Wdrożenie automatyzacji e-mail', 'Introduced e-mail automation']],
    [['Audyty techniczne i contentowe dla 25 klientów', 'Technical and content audits for 25 clients'], ['Podwojenie ruchu organicznego w serwisach e-commerce', 'Doubled organic traffic for e-commerce websites'], ['Opieka nad blogiem firmowym i planem publikacji', 'Ran the company blog and its publishing plan']],
    [['Obsługa mediów społecznościowych', 'Managed social media'], ['Przygotowanie newsletterów i raportów miesięcznych', 'Prepared newsletters and monthly reports'], ['Współpraca z grafikami i drukarnią', 'Worked with designers and a printing house']]
  ];
  const CERT = [['Google Ads – certyfikat z reklamy w wyszukiwarce, 2024', 'Google Ads – Search certificate, 2024'], ['Analityka internetowa – kurs zaawansowany, 2023', 'Web analytics – advanced course, 2023']];
  const CERT_H = T('Kursy i certyfikaty', 'Certificates'), TOOLS_H = T('NARZĘDZIA', 'TOOLS'), TOOLS_T = 'Google Ads, Canva\nHubSpot, WordPress';

  /* wariant 2: klasyczne, jedna kolumna, szeryfowe */
  const c2h = (id, y, t, x = 48, w = 698) => [hd(id, x, y, w, 26, t, { fontSize:15, fontFamily:'Georgia', fontWeight:'700', uppercase:true, letterSpacing:1.5, textColor:'#111827' }), line(id + '_ln', x, y + 30, w, '#111827', 1)];
  const cv2 = [
    cvQr(648, 32, 98, '#111827'),
    hd('name', 48, 40, 580, 52, NAME, { fontSize:40, fontFamily:'Georgia', fontWeight:'400', textColor:'#111827' }),
    txt('role', 48, 94, 580, 24, ROLE, { fontSize:16, fontFamily:'Georgia', italic:true, textColor:'#4b5563' }),
    txt('contact', 48, 126, 580, 22, jn(CONT, CONT_EN, '  ·  '), { fontSize:12, textColor:'#4b5563' }),
    ...c2h('h_pro', 172, 'Profil'), txt('pro', 48, 210, 698, 70, PROFILE, { fontSize:13.5, lineHeight:155 }),
    ...c2h('h_exp', 296, 'Doświadczenie'),
    ...J.flatMap((j, i) => [txt('jt' + i, 48, 336 + i * 126, 698, 24, j[0], { fontSize:15, fontWeight:'700', textColor:'#111827' }), txt('jm' + i, 48, 360 + i * 126, 698, 20, j[1], { fontSize:12.5, italic:true, textColor:'#6b7280' }), list('jd' + i, 48, 382 + i * 126, 698, 68, JL[i], { fontSize:13.5, lineHeight:150 })]),
    ...c2h('h_edu', 720, 'Wykształcenie'), txt('edu1', 48, 758, 698, 44, EDU[0], { fontSize:13.5 }), txt('edu2', 48, 806, 698, 44, EDU[1], { fontSize:13.5 }),
    ...c2h('h_sk', 868, 'Umiejętności'), txt('sk', 48, 906, 698, 24, jn(SK, SK_EN, '  ·  '), { fontSize:13.5 }),
    ...c2h('h_cert', 950, CERT_H, 48, 430), list('cert', 48, 988, 430, 48, CERT, { fontSize:13.5, lineHeight:150 }),
    ...c2h('h_lang', 950, 'Języki', 510, 236), txt('lang', 510, 988, 236, 48, jn(LANGS, LANGS_EN, '\n'), { fontSize:13.5, lineHeight:150 }),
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
    hd('h_pro', 44, 196, 470, 26, 'Profil', { fontSize:17, textColor:c3 }), txt('pro', 44, 226, 470, 88, PROFILE, { lineHeight:155 }),
    hd('h_exp', 44, 332, 470, 26, 'Doświadczenie', { fontSize:17, textColor:c3 }), line('ln1', 44, 366, 470, G('#0f766e', '#99f6e4'), 2),
    ...J.flatMap((j, i) => [txt('jt' + i, 44, 378 + i * 132, 470, 24, j[0], { fontSize:14, fontWeight:'700', textColor:'#0f172a' }), txt('jm' + i, 44, 402 + i * 132, 470, 20, j[1], { fontSize:12, textColor:'#64748b' }), list('jd' + i, 44, 424 + i * 132, 470, 66, JL[i], { lineHeight:150 })]),
    hd('h_edu', 44, 776, 470, 26, 'Wykształcenie', { fontSize:17, textColor:c3 }), line('ln2', 44, 810, 470, G('#0f766e', '#99f6e4'), 2), txt('edu1', 44, 820, 470, 60, EDU[0]), txt('edu2', 44, 884, 470, 42, EDU[1]),
    hd('h_cert', 44, 946, 470, 26, CERT_H, { fontSize:17, textColor:c3 }), line('ln3', 44, 980, 470, G('#0f766e', '#99f6e4'), 2), list('cert', 44, 990, 470, 46, CERT, { lineHeight:150 }),
    box('side', 548, 170, 246, 953, { bgColor:'#f0fdfa' }),
    txt('h_sk', 572, 196, 200, 18, 'UMIEJĘTNOŚCI', { fontSize:11, fontWeight:'700', textColor:c3, letterSpacing:1 }),
    ...SK.flatMap((s, i) => [txt('sk_l' + i, 572, 224 + i * 52, 200, 20, s, { textColor:'#0f172a' }), E('progress', 'sk_p' + i, 'Poziom umiejętności', 572, 250 + i * 52, 198, 8, '', { value:SKV[i], bgColor:'#ccfbf1', accent:c3, radius:4 })]),
    txt('h_lang', 572, 506, 200, 18, 'JĘZYKI', { fontSize:11, fontWeight:'700', textColor:c3, letterSpacing:1 }), txt('lang', 572, 530, 200, 50, jn(LANGS, LANGS_EN, '\n'), { lineHeight:165 }),
    txt('h_tools', 572, 610, 200, 18, TOOLS_H, { fontSize:11, fontWeight:'700', textColor:c3, letterSpacing:1 }), txt('tools', 572, 634, 200, 50, TOOLS_T, { lineHeight:165 }),
    txt('h_int', 572, 714, 200, 18, 'ZAINTERESOWANIA', { fontSize:11, fontWeight:'700', textColor:c3, letterSpacing:1 }), txt('int', 572, 738, 200, 84, INT, { lineHeight:155 }),
    txt('www', 572, 846, 200, 24, CONT[3], { fontSize:12.5, textColor:c3 }),
    cvQr(572, 894, 140, '#134e4a'), txt('qr_t', 572, 1042, 200, 20, QR_T, { fontSize:11, textColor:c3 }),
    txt('rodo', 44, 1070, 470, 30, RODO, { fontSize:11, textColor:'#64748b' })
  ];
  out.push({ id:'cv-banner', cat:'CV', name:T('CV z banerem', 'CV with a banner'), desc:T('Kolorowy baner z imieniem i zdjęciem, główna kolumna z doświadczeniem i boczna z umiejętnościami.', 'A coloured banner with the name and photo, a main column with experience and a side column with skills.'), panel:cvPanel(3, 'Życiorys A4 z kolorowym banerem i dwiema kolumnami.'), elements:cv3 });

  /* wariant 4: kreatywne – pasek po prawej, plakietki umiejętności */
  const c4 = '#c2410c';
  const cv4 = [
    box('side', 534, 0, 260, 1123, { bgColor:'#fff7ed' }), box('bar', 0, 0, 16, 1123, { bgColor:G(c4, '#7c2d12', 180) }),
    hd('name', 40, 40, 260, 50, NAME, { fontSize:38, textColor:G('#7c2d12', c4) }), txt('role', 40, 92, 470, 24, ROLE, { uppercase:true, fontSize:13, fontWeight:'600', letterSpacing:2, textColor:c4 }),
    hd('h_pro', 40, 150, 470, 24, 'Profil', { fontSize:17, textColor:'#7c2d12' }), txt('pro', 40, 178, 470, 88, PROFILE, { lineHeight:155 }),
    hd('h_exp', 40, 290, 470, 24, 'Doświadczenie', { fontSize:17, textColor:'#7c2d12' }),
    E('shape', 'axis', '', 47, 338, 2, 396, '', { shape:'rect', stroke:'transparent', strokeWidth:0, radius:0, bgColor:G(c4, '#fed7aa', 180) }),
    ...J.flatMap((j, i) => [box('dot' + i, 40, 330 + i * 146, 16, 16, { bgColor:c4, radius:8 }), txt('jt' + i, 64, 326 + i * 146, 446, 24, j[0], { fontSize:14, fontWeight:'700', textColor:'#1f2937' }), txt('jm' + i, 64, 350 + i * 146, 446, 20, j[1], { fontSize:12, textColor:'#9a3412' }), list('jd' + i, 64, 372 + i * 146, 446, 68, JL[i], { lineHeight:155 })]),
    hd('h_edu', 40, 762, 470, 24, 'Wykształcenie', { fontSize:17, textColor:'#7c2d12' }), txt('edu1', 40, 792, 470, 60, EDU[0]), txt('edu2', 40, 858, 470, 42, EDU[1]),
    hd('h_cert', 40, 926, 470, 24, CERT_H, { fontSize:17, textColor:'#7c2d12' }), list('cert', 40, 958, 470, 48, CERT, { lineHeight:155 }),
    E('image', 'avatar', 'Zdjęcie profilowe – makieta', 584, 40, 160, 160, '', { radius:20, borderWidth:0, bgColor:'#fdba74', textColor:'#7c2d12' }),
    txt('h_ct', 560, 226, 210, 18, 'KONTAKT', { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:c4 }), txt('ct', 560, 250, 210, 96, jn(CONT, CONT_EN, '\n'), { lineHeight:170, textColor:'#431407' }),
    txt('h_sk', 560, 374, 210, 18, 'UMIEJĘTNOŚCI', { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:c4 }),
    ...SK.map((s, i) => E('badge', 'sk' + i, 'Umiejętność', 560, 402 + i * 38, 200, 28, s, { bgColor:'#ffedd5', textColor:'#9a3412', radius:14, fontSize:13, fontWeight:'600' })),
    txt('h_lang', 560, 616, 210, 18, 'JĘZYKI', { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:c4 }), txt('lang', 560, 640, 210, 50, jn(LANGS, LANGS_EN, '\n'), { lineHeight:165, textColor:'#431407' }),
    txt('h_tools', 560, 716, 210, 18, TOOLS_H, { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:c4 }), txt('tools', 560, 740, 210, 50, TOOLS_T, { lineHeight:165, textColor:'#431407' }),
    txt('h_int', 560, 816, 210, 18, 'ZAINTERESOWANIA', { fontSize:11, fontWeight:'700', letterSpacing:1, textColor:c4 }), txt('int', 560, 840, 210, 68, INT, { lineHeight:155, textColor:'#431407' }),
    cvQr(560, 934, 126, '#7c2d12'), txt('qr_t', 560, 1068, 210, 20, QR_T, { fontSize:11, textColor:'#9a3412' }),
    txt('rodo', 40, 1070, 470, 30, RODO, { fontSize:11, textColor:'#78716c' })
  ];
  out.push({ id:'cv-creative', cat:'CV', name:T('CV kreatywne – pomarańczowe', 'CV creative – orange'), desc:T('Ciepły pasek po prawej, plakietki umiejętności i oś doświadczenia z punktami.', 'A warm right sidebar, skill badges and an experience timeline with dots.'), panel:cvPanel(4, 'Życiorys A4: kreatywny układ z paskiem po prawej.'), elements:cv4 });

  /* wariant 5: minimalistyczne – oś czasu z lewej, etykiety w kolumnie */
  const c5 = '#111827';
  const cv5 = [
    E('shape', 'rail', '', 149, 318, 2, 336, '', { shape:'rect', stroke:'transparent', strokeWidth:0, radius:0, bgColor:G(c5, '#e5e7eb', 180) }), cvQr(664, 88, 90, c5),
    hd('name', 40, 44, 560, 56, NAME, { fontSize:44, fontWeight:'300', textColor:c5, letterSpacing:1 }), txt('role', 40, 104, 560, 22, ROLE, { fontSize:15, textColor:'#6b7280' }),
    txt('contact', 40, 140, 610, 40, jn(CONT, CONT_EN, '   '), { fontSize:11.5, textColor:'#6b7280' }),
    line('top', 40, 196, 714, G(c5, '#d1d5db'), 2),
    txt('h_pro', 40, 222, 134, 18, 'PROFIL', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }), txt('pro', 176, 216, 578, 68, PROFILE, { lineHeight:155 }),
    txt('h_exp', 40, 290, 134, 18, 'DOŚWIADCZENIE', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }),
    ...J.flatMap((j, i) => [box('dot' + i, 142, 312 + i * 122, 16, 16, { bgColor:c5, radius:8 }), txt('jm' + i, 40, 312 + i * 122, 100, 38, j[1].replace(' · ', '\n'), { fontSize:12, textColor:'#6b7280', textAlign:'left' }), txt('jt' + i, 176, 308 + i * 122, 578, 24, j[0], { fontSize:14.5, fontWeight:'700', textColor:c5 }), list('jd' + i, 176, 334 + i * 122, 578, 68, JL[i], { lineHeight:155 })]),
    txt('h_edu', 40, 682, 134, 18, 'WYKSZTAŁCENIE', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }), txt('edu1', 176, 676, 578, 42, EDU[0]), txt('edu2', 176, 724, 578, 42, EDU[1]),
    txt('h_cert', 40, 796, 134, 18, T('KURSY', 'COURSES'), { fontSize:11, fontWeight:'700', letterSpacing:0.5 }), list('cert', 176, 790, 578, 48, CERT, { lineHeight:155 }),
    txt('h_sk', 40, 870, 134, 18, 'UMIEJĘTNOŚCI', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }),
    ...SK.map((s, i) => E('badge', 'sk' + i, 'Umiejętność', 176 + (i % 3) * 190, 866 + Math.floor(i / 3) * 40, 178, 30, s, { bgColor:'#f3f4f6', textColor:c5, radius:6, fontSize:13 })),
    txt('h_lang', 40, 966, 134, 18, 'JĘZYKI', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }), txt('lang', 176, 963, 578, 24, jn(LANGS, LANGS_EN, '   ·   ')),
    txt('h_int', 40, 1016, 134, 18, 'ZAINTERESOWANIA', { fontSize:11, fontWeight:'700', letterSpacing:0.5 }), txt('int', 176, 1013, 578, 24, INT),
    txt('rodo', 40, 1082, 714, 24, RODO, { fontSize:11, textColor:'#6b7280' })
  ];
  out.push({ id:'cv-timeline', cat:'CV', name:T('CV minimalistyczne – oś czasu', 'CV minimal – timeline'), desc:T('Jasny, oszczędny układ: etykiety sekcji po lewej, oś czasu i plakietki umiejętności.', 'A light, restrained layout: section labels on the left, a timeline and skill badges.'), panel:cvPanel(5, 'Życiorys A4: minimalistyczny z osią czasu.'), elements:cv5 });

  /* ======================= CV – układy na różne okazje ======================= */
  // jedno zatrudnienie: stanowisko, firma z datami i lista zadań; j = [stanowisko, daty, [[pl, en], …]]
  const jobs = (arr, x, y, w, step, h, c, m) => arr.flatMap((j, i) => [txt('jt' + i, x, y + i * step, w, 22, j[0], { fontSize:14, fontWeight:'700', textColor:c }), txt('jm' + i, x, y + 22 + i * step, w, 20, j[1], { fontSize:12, textColor:m }), list('jd' + i, x, y + 44 + i * step, w, h, j[2])]);
  const cvOwn = (name, d) => P(T('CV – ' + name, 'CV – ' + name), 794, 1123, '#ffffff', d);
  const S = { pro:'Profil', exp:'Doświadczenie', edu:'Wykształcenie', sk:'Umiejętności', lang:'Języki', int:T('Zainteresowania', 'Interests'), ct:T('Kontakt', 'Contact'), cert:T('Kursy i certyfikaty', 'Certificates') };

  /* wariant 6: bez grafiki – sam tekst w kolejności czytania, żeby portale poprawnie odczytały dane z pliku */
  const s6 = (id, y, t) => hd(id, 48, y, 698, 26, t, { fontSize:16, fontFamily:'Arial', textColor:'#111827' });
  const cv6 = [
    hd('name', 48, 40, 698, 42, NAME, { fontSize:28, fontFamily:'Arial', level:'h1', textColor:'#111827' }), txt('role', 48, 82, 698, 24, ROLE, { fontSize:15 }),
    txt('contact', 48, 108, 698, 22, jn(CONT, CONT_EN, '  ·  '), { fontSize:12.5 }),
    s6('h_pro', 148, S.pro), txt('pro', 48, 174, 698, 66, PROFILE, { fontSize:13.5, lineHeight:150 }),
    s6('h_exp', 250, S.exp),
    ...jobs([
      ...J.map((j, i) => [j[0], j[1], JL[i]])
    ], 48, 280, 698, 116, 62, '#111827', '#334155'),
    s6('h_edu', 632, S.edu), txt('edu1', 48, 658, 698, 42, EDU[0], { fontSize:13.5 }), txt('edu2', 48, 704, 698, 42, EDU[1], { fontSize:13.5 }),
    s6('h_sk', 758, S.sk), txt('sk', 48, 786, 698, 24, jn(SK, SK_EN, ', '), { fontSize:13.5 }),
    s6('h_cert', 826, S.cert), list('cert', 48, 854, 698, 46, CERT, { fontSize:13.5 }),
    s6('h_lang', 914, S.lang), txt('lang', 48, 942, 698, 24, jn(LANGS, LANGS_EN, ', '), { fontSize:13.5 }),
    s6('h_int', 982, S.int), txt('int', 48, 1010, 698, 24, INT, { fontSize:13.5 }),
    txt('rodo', 48, 1070, 698, 30, RODO, { fontSize:11 })
  ].map(e => ({ ...e, fontFamily:'Arial' }));
  out.push({ id:'cv-simple', cat:'CV', name:T('CV proste – do portali rekrutacyjnych', 'CV plain – for job portals'), desc:T('Jedna kolumna samego tekstu, bez zdjęcia, ikon i kolorowych pól, żeby systemy rekrutacyjne łatwiej odczytały dane.', 'A single column of plain text with no photo, icons or coloured areas, so recruitment systems can read it more easily.'), panel:cvPanel(6, 'Życiorys A4: sam tekst w jednej kolumnie.'), elements:cv6 });

  /* wariant 7: eleganckie – wyśrodkowany nagłówek, szeryfy, bordowe akcenty */
  const c7 = '#7f1d1d', t7 = '#44403c';
  const s7 = (id, x, y, w, t) => hd(id, x, y, w, 28, t, { fontSize:17, fontFamily:'Georgia', textColor:c7 });
  const cv7 = [
    hd('name', 48, 38, 698, 56, NAME, { fontSize:40, fontFamily:'Georgia', fontWeight:'400', letterSpacing:3, textAlign:'center', textColor:c7 }),
    txt('role', 48, 96, 698, 26, ROLE, { fontSize:16, fontFamily:'Georgia', italic:true, textAlign:'center', textColor:t7 }),
    line('top1', 48, 138, 698, c7, 1), txt('contact', 48, 144, 698, 24, jn(CONT, CONT_EN, '   ·   '), { fontSize:12, textAlign:'center', textColor:t7 }), line('top2', 48, 176, 698, c7, 1),
    s7('h_pro', 48, 204, 440, S.pro), txt('pro', 48, 236, 440, 88, PROFILE, { lineHeight:155, textColor:t7 }),
    s7('h_exp', 48, 344, 440, S.exp),
    ...J.flatMap((j, i) => [txt('jt' + i, 48, 378 + i * 134, 440, 24, j[0], { fontSize:14, fontWeight:'700', textColor:'#1c1917' }), txt('jm' + i, 48, 402 + i * 134, 440, 20, j[1], { fontSize:12.5, fontFamily:'Georgia', italic:true, textColor:c7 }), list('jd' + i, 48, 424 + i * 134, 440, 66, JL[i], { lineHeight:150, textColor:t7 })]),
    s7('h_edu', 48, 780, 440, S.edu), txt('edu1', 48, 812, 440, 60, EDU[0], { textColor:t7 }), txt('edu2', 48, 878, 440, 42, EDU[1], { textColor:t7 }),
    s7('h_int', 48, 944, 440, S.int), txt('int', 48, 976, 440, 46, INT, { lineHeight:150, textColor:t7 }),
    E('shape', 'rail', '', 514, 204, 1, 824, '', { shape:'rect', stroke:'transparent', strokeWidth:0, radius:0, bgColor:'#d6d3d1' }),
    E('image', 'avatar', 'Zdjęcie profilowe – makieta', 541, 208, 150, 180, '', { radius:0, borderWidth:1, borderColor:c7, bgColor:'#e7e5e4', textColor:c7 }),
    s7('h_sk', 541, 408, 205, S.sk), txt('sk', 541, 440, 205, 122, jn(SK, SK_EN, '\n'), { lineHeight:180, textColor:t7 }),
    s7('h_lang', 541, 582, 205, S.lang), txt('lang', 541, 614, 205, 52, jn(LANGS, LANGS_EN, '\n'), { lineHeight:180, textColor:t7 }),
    s7('h_tools', 541, 686, 205, T('Narzędzia', 'Tools')), txt('tools', 541, 718, 205, 52, TOOLS_T, { lineHeight:180, textColor:t7 }),
    s7('h_cert', 541, 790, 205, S.cert), txt('cert', 541, 822, 205, 52, T('Google Ads, 2024\nAnalityka internetowa, 2023', 'Google Ads, 2024\nWeb analytics, 2023'), { lineHeight:180, textColor:t7 }),
    cvQr(541, 898, 120, c7),
    line('bottom', 48, 1054, 698, c7, 1), txt('rodo', 48, 1066, 698, 24, RODO, { fontSize:11, textAlign:'center', textColor:t7 })
  ];
  out.push({ id:'cv-elegant', cat:'CV', name:T('CV eleganckie – bordowe', 'CV elegant – burgundy'), desc:T('Wyśrodkowany nagłówek z ozdobnym pismem, cienkie linie, zdjęcie i dwie kolumny.', 'A centred serif header, thin rules, a photo and two columns.'), panel:cvPanel(7, 'Życiorys A4: elegancki, z bordowymi akcentami.'), elements:cv7 });

  /* wariant 8: dla programisty – ciemny nagłówek, technologie w grupach, projekty */
  const c8 = '#0369a1', d8 = '#0b1220';
  const s8 = (id, y, t) => hd(id, 274, y, 480, 26, t, { fontSize:17, textColor:c8 });
  const g8 = (id, y, t) => txt(id, 24, y, 206, 20, t, { fontSize:12, fontWeight:'700', textColor:c8 });
  const tags = (id, y, arr) => arr.map((t, i) => E('badge', id + i, 'Technologia', 24 + (i % 2) * 104, y + Math.floor(i / 2) * 34, 98, 26, t, { bgColor:'#dbeafe', textColor:d8, radius:6, fontSize:12, fontWeight:'600' }));
  const NAME8 = 'Piotr Zieliński';
  const cv8 = [
    box('header', 0, 0, 794, 140, { bgColor:d8 }), box('side', 0, 140, 250, 983, { bgColor:'#f1f5f9' }), box('stripe', 0, 140, 794, 4, { bgColor:c8 }),
    hd('name', 24, 32, 500, 48, NAME8, { fontSize:34, fontFamily:'Courier New', textColor:'#ffffff' }), txt('role', 24, 82, 500, 26, T('Programista aplikacji webowych', 'Web application developer'), { fontSize:16, fontFamily:'Courier New', textColor:'#e0f2fe' }),
    txt('contact', 530, 28, 240, 88, T('piotr.zielinski@example.com\n+48 600 987 654\nWrocław, Polska\ngithub.com/pzielinski', 'piotr.zielinski@example.com\n+48 600 987 654\nWroclaw, Poland\ngithub.com/pzielinski'), { fontSize:12, lineHeight:165, textAlign:'right', textColor:'#ffffff' }),
    g8('g_code', 168, T('Języki programowania', 'Programming languages')), ...tags('code', 194, ['JavaScript', 'TypeScript', 'Python', 'SQL']),
    g8('g_front', 280, 'Front-end'), ...tags('front', 306, ['React', 'HTML', 'CSS', 'Vue']),
    g8('g_back', 392, 'Back-end'), ...tags('back', 418, ['Node.js', 'PostgreSQL', 'REST API', 'Redis']),
    g8('g_tools', 504, T('Narzędzia', 'Tools')), ...tags('tool', 530, ['Git', 'Docker', 'Linux', 'Figma']),
    g8('g_lang', 626, S.lang), txt('lang', 24, 650, 206, 44, T('Angielski – C1\nHiszpański – A2', 'English – C1\nSpanish – A2'), { fontSize:12.5, lineHeight:165 }),
    g8('g_cert', 722, S.cert), txt('cert', 24, 746, 206, 44, T('Administracja Linux, 2024\nBezpieczeństwo aplikacji, 2023', 'Linux administration, 2024\nApplication security, 2023'), { fontSize:12, lineHeight:165 }),
    g8('g_int', 830, S.int), txt('int', 24, 854, 206, 42, T('Elektronika, wspinaczka, gry planszowe.', 'Electronics, climbing, board games.'), { fontSize:12.5, lineHeight:150 }),
    s8('h_pro', 166, S.pro), txt('pro', 274, 196, 480, 62, T('Programista z 6-letnim doświadczeniem w budowie sklepów i paneli administracyjnych. Dbam o szybkość działania, czytelny kod i testy. Lubię pracę blisko użytkownika i krótkie wydania.', 'A developer with 6 years of experience building online shops and admin panels. I care about performance, readable code and tests. I enjoy working close to users and shipping often.'), { fontSize:12.5, lineHeight:150 }),
    s8('h_exp', 296, S.exp),
    ...jobs([
      [T('Starszy programista – Platforma Zakupy', 'Senior developer – Platforma Zakupy'), T('2022 – obecnie · Wrocław', '2022 – present · Wroclaw'), [['Skrócenie czasu ładowania sklepu z 4,2 s do 1,3 s', 'Cut shop loading time from 4.2 s to 1.3 s'], ['Prowadzenie zespołu 4 osób i przeglądów kodu', 'Led a team of 4 and ran code reviews'], ['Wprowadzenie testów automatycznych i codziennych wydań', 'Introduced automated tests and daily releases']]],
      [T('Programista – Studio Aplikacji', 'Developer – Studio Aplikacji'), T('2019 – 2022 · Opole', '2019 – 2022 · Opole'), [['Budowa 12 paneli administracyjnych dla firm usługowych', 'Built 12 admin panels for service companies'], ['Integracje płatności i firm kurierskich', 'Integrated payment and courier services']]]
    ], 274, 328, 480, 122, 64, '#0f172a', '#475569'),
    s8('h_proj', 574, T('Projekty', 'Projects')),
    txt('p1t', 274, 606, 480, 22, T('Planer tras rowerowych', 'Bike route planner'), { fontSize:14, fontWeight:'700', textColor:'#0f172a' }), txt('p1d', 274, 628, 480, 44, T('Aplikacja na telefon i komputer: mapa, profil wysokości i zapis tras bez internetu. Ponad 3000 użytkowników.', 'An app for phones and computers: a map, elevation profile and offline routes. Over 3,000 users.'), { fontSize:12.5, lineHeight:145 }),
    txt('p2t', 274, 688, 480, 22, T('Biblioteka wykresów', 'Chart library'), { fontSize:14, fontWeight:'700', textColor:'#0f172a' }), txt('p2d', 274, 710, 480, 44, T('Otwarty projekt do rysowania lekkich wykresów na stronach. Dokumentacja i przykłady w dwóch językach.', 'An open project for drawing lightweight charts on websites. Documentation and examples in two languages.'), { fontSize:12.5, lineHeight:145 }),
    s8('h_edu', 778, S.edu), txt('edu1', 274, 810, 480, 44, T('Inżynier informatyki – Politechnika Wrocławska\n2015 – 2019', 'BSc in Computer Science – Wroclaw University of Science and Technology\n2015 – 2019'), { fontSize:12.5 }),
    s8('h_out', 878, T('Dodatkowo', 'Additional')), list('extra', 274, 910, 480, 62, [['Prelegent na spotkaniach lokalnej grupy programistów', 'Speaker at local developer meetups'], ['Mentor w programie dla początkujących', 'Mentor in a programme for beginners'], ['Prawo jazdy kat. B', 'Driving licence (category B)']]),
    txt('rodo', 274, 1070, 480, 30, RODO, { fontSize:11, textColor:'#475569' })
  ];
  out.push({ id:'cv-it', cat:'CV', name:T('CV dla programisty', 'CV for a developer'), desc:T('Ciemny nagłówek, technologie w grupach, doświadczenie z listą wyników i miejsce na własne projekty.', 'A dark header, grouped technologies, experience with bullet points and room for your own projects.'), panel:cvOwn(NAME8, 'Życiorys A4 programisty: technologie i projekty.'), elements:cv8 });

  /* wariant 9: pierwsza praca – nauka, praktyki i projekty przed doświadczeniem */
  const c9 = '#6d28d9', d9 = '#2e1065', NAME9 = 'Maja Kowalska';
  const s9 = (id, x, y, w, t) => hd(id, x, y, w, 26, t, { fontSize:17, textColor:c9 });
  const it9 = (id, y, t, m, d, h) => [txt(id + '_t', 40, y, 456, 22, t, { fontSize:14, fontWeight:'700', textColor:d9 }), txt(id + '_m', 40, y + 22, 456, 20, m, { fontSize:12, textColor:c9 }), txt(id + '_d', 40, y + 44, 456, h || 44, d, { fontSize:12.5, lineHeight:145 })];
  const cv9 = [
    box('header', 24, 24, 746, 172, { bgColor:'#ede9fe', radius:20 }), E('image', 'avatar', 'Zdjęcie profilowe – makieta', 48, 46, 128, 128, '', { radius:999, borderWidth:4, borderColor:'#ffffff', bgColor:'#c4b5fd', textColor:d9 }),
    hd('name', 200, 44, 546, 48, NAME9, { fontSize:34, textColor:d9 }), txt('role', 200, 92, 546, 26, T('Studentka logistyki – szukam pierwszej pracy', 'Logistics student – looking for a first job'), { fontSize:16, textColor:c9 }),
    txt('contact', 200, 128, 546, 44, T('maja.kowalska@example.com  ·  +48 600 555 444\nGdańsk, Polska', 'maja.kowalska@example.com  ·  +48 600 555 444\nGdansk, Poland'), { fontSize:12.5, lineHeight:155, textColor:d9 }),
    s9('h_pro', 40, 220, 456, T('O mnie', 'About me')), txt('pro', 40, 250, 456, 62, T('Kończę studia z logistyki. Jestem dokładna, szybko się uczę i dobrze pracuję w grupie. Chcę zdobyć doświadczenie w magazynie lub dziale zamówień.', 'I am about to graduate in logistics. I am thorough, learn fast and work well in a team. I would like to gain experience in a warehouse or an order department.'), { fontSize:12.5, lineHeight:150 }),
    s9('h_edu', 40, 350, 456, S.edu),
    ...it9('e1', 382, T('Logistyka, studia licencjackie', "Logistics, bachelor's degree"), T('2023 – obecnie · Uniwersytet Gdański', '2023 – present · University of Gdansk'), T('Średnia ocen 4,6. Praca dyplomowa o skracaniu czasu kompletowania zamówień.', 'Grade average 4.6. Thesis on shortening order picking times.')),
    ...it9('e2', 482, T('Technik ekonomista', 'Economics technician'), T('2019 – 2023 · Technikum w Tczewie', '2019 – 2023 · Technical secondary school in Tczew'), T('Matura z matematyki rozszerzonej i języka angielskiego.', 'Final exams in advanced mathematics and English.'), 24),
    s9('h_prac', 40, 588, 456, T('Praktyki i wolontariat', 'Internships and volunteering')),
    ...it9('w1', 620, T('Praktykantka w dziale zamówień – Hurtownia Port', 'Order department intern – Hurtownia Port'), T('lipiec – wrzesień 2025', 'July – September 2025'), T('Wprowadzanie zamówień, kontakt z kierowcami i sprawdzanie stanów magazynowych.', 'Entering orders, contacting drivers and checking stock levels.')),
    ...it9('w2', 720, T('Wolontariuszka – Bank Żywności', 'Volunteer – Food Bank'), T('2022 – 2024', '2022 – 2024'), T('Pakowanie paczek i organizacja zbiórek dla ponad 200 rodzin.', 'Packing parcels and organising collections for over 200 families.'), 24),
    s9('h_proj', 40, 826, 456, T('Projekty i osiągnięcia', 'Projects and achievements')), list('proj', 40, 858, 456, 84, [['Drugie miejsce w uczelnianym konkursie logistycznym, 2025', 'Second place in a university logistics contest, 2025'], ['Arkusz do planowania dostaw dla koła naukowego', 'A delivery planning spreadsheet for a student society'], ['Organizacja dnia otwartego dla 300 osób', 'Organised an open day for 300 people']]),
    box('side', 520, 220, 250, 770, { bgColor:'#f5f3ff', radius:20 }),
    s9('h_sk', 544, 240, 202, S.sk), ...[T('Excel i arkusze', 'Excel and spreadsheets'), T('Obsługa klienta', 'Customer service'), T('Praca w zespole', 'Teamwork'), T('Dokładność', 'Attention to detail'), T('Planowanie', 'Planning')].map((s, i) => E('badge', 'sk' + i, 'Umiejętność', 544, 276 + i * 36, 202, 28, s, { bgColor:'#ddd6fe', textColor:d9, radius:14, fontSize:12.5, fontWeight:'600' })),
    s9('h_lang', 544, 480, 202, S.lang), txt('lang', 544, 510, 202, 54, T('Angielski – B2\nSzwedzki – A2', 'English – B2\nSwedish – A2'), { fontSize:12.5, lineHeight:170 }),
    s9('h_cert', 544, 588, 202, T('Kursy', 'Courses')), txt('cert', 544, 618, 202, 64, T('Obsługa programu magazynowego, 2025\nPierwsza pomoc, 2024', 'Warehouse software, 2025\nFirst aid, 2024'), { fontSize:12.5, lineHeight:155 }),
    s9('h_av', 544, 716, 202, T('Dostępność', 'Availability')), txt('av', 544, 746, 202, 44, T('Od zaraz, 30 godzin tygodniowo\nPrawo jazdy kat. B', 'Immediately, 30 hours a week\nDriving licence (category B)'), { fontSize:12.5, lineHeight:155 }),
    s9('h_int', 544, 842, 202, S.int), txt('int', 544, 872, 202, 44, T('Żeglarstwo, siatkówka, podróże pociągiem.', 'Sailing, volleyball, train travel.'), { fontSize:12.5, lineHeight:155 }),
    txt('rodo', 40, 1070, 714, 30, RODO, { fontSize:11, textColor:'#475569' })
  ];
  out.push({ id:'cv-first', cat:'CV', name:T('CV na start – pierwsza praca', 'CV starter – first job'), desc:T('Dla ucznia lub studenta: na początku nauka, praktyki, wolontariat i projekty, obok umiejętności i dostępność.', 'For a pupil or student: education, internships, volunteering and projects come first, with skills and availability on the side.'), panel:cvOwn(NAME9, 'Życiorys A4 na pierwszą pracę: nauka, praktyki, projekty.'), elements:cv9 });

  /* wariant 10: menedżerskie – najważniejsze wyniki w liczbach pod nagłówkiem */
  const c10 = '#0f2a4a', a10 = '#92400e', NAME10 = 'Tomasz Lewandowski';
  const s10 = (id, x, y, w, t) => [hd(id, x, y, w, 26, t, { fontSize:16, textColor:c10 }), line(id + '_ln', x, y + 32, w, a10, 2)];
  const cv10 = [
    box('bar', 0, 0, 794, 10, { bgColor:c10 }), hd('name', 48, 36, 440, 50, NAME10, { fontSize:34, textColor:c10 }), txt('role', 48, 88, 440, 26, T('Dyrektor operacyjny', 'Chief Operating Officer'), { fontSize:17, fontWeight:'600', textColor:a10 }),
    txt('contact', 500, 36, 246, 86, T('tomasz.lewandowski@example.com\n+48 600 222 333\nWarszawa, Polska\nlinkedin.com/in/tlewandowski', 'tomasz.lewandowski@example.com\n+48 600 222 333\nWarsaw, Poland\nlinkedin.com/in/tlewandowski'), { fontSize:12, lineHeight:165, textAlign:'right' }),
    ...[['+42%', T('wzrost przychodów w trzy lata', 'revenue growth in three years')], ['120', T('osób w kierowanych zespołach', 'people in managed teams')], ['−18%', T('niższe koszty operacyjne', 'lower operating costs')], ['5', T('nowych oddziałów w kraju', 'new branches nationwide')]].flatMap(([n, t], i) => [
      box('num_bg' + i, 48 + i * 178, 146, 164, 96, { bgColor:'#eef2f7', radius:8 }), txt('num' + i, 54 + i * 178, 154, 152, 40, n, { fontSize:28, fontWeight:'700', textAlign:'center', textColor:c10 }), txt('num_t' + i, 54 + i * 178, 196, 152, 40, t, { fontSize:12, textAlign:'center' })]),
    ...s10('h_pro', 48, 266, 698, S.pro), txt('pro', 48, 308, 698, 44, T('Menedżer z 15-letnim doświadczeniem w produkcji i dystrybucji. Porządkuję procesy, buduję samodzielne zespoły i przekładam strategię na mierzalne cele. Prowadziłem firmę przez wdrożenie nowego systemu i ekspansję na trzy rynki.', 'A manager with 15 years of experience in manufacturing and distribution. I streamline processes, build independent teams and turn strategy into measurable goals. I led a company through a new system rollout and expansion into three markets.'), { fontSize:12.5, lineHeight:145 }),
    ...s10('h_exp', 48, 386, 698, S.exp),
    ...jobs([
      [T('Dyrektor operacyjny – Grupa Meblowa Olcha', 'Chief Operating Officer – Grupa Meblowa Olcha'), T('2020 – obecnie · Warszawa', '2020 – present · Warsaw'), [['Odpowiedzialność za produkcję, logistykę i zakupy, budżet 85 mln zł', 'Responsible for production, logistics and purchasing, budget of PLN 85 million'], ['Wzrost przychodów o 42% i otwarcie 5 oddziałów', 'Grew revenue by 42% and opened 5 branches'], ['Skrócenie czasu realizacji zamówień z 12 do 5 dni', 'Shortened order lead time from 12 to 5 days']]],
      [T('Kierownik produkcji – Tartak Zachodni', 'Production manager – Tartak Zachodni'), T('2014 – 2020 · Radom', '2014 – 2020 · Radom'), [['Kierowanie zespołem 60 osób na trzech zmianach', 'Managed a team of 60 across three shifts'], ['Obniżenie liczby reklamacji o 35%', 'Reduced the number of complaints by 35%']]],
      [T('Specjalista ds. planowania – Drew-Trans', 'Planning specialist – Drew-Trans'), T('2010 – 2014 · Kielce', '2010 – 2014 · Kielce'), [['Planowanie produkcji i dostaw dla 40 odbiorców', 'Planned production and deliveries for 40 customers'], ['Wdrożenie raportów wydajności', 'Introduced performance reports']]]
    ], 48, 428, 698, 122, 64, '#111827', '#475569'),
    ...s10('h_edu', 48, 810, 334, S.edu), txt('edu', 48, 852, 334, 92, T('Executive MBA – Szkoła Główna Handlowa\n2018 – 2020\nMagister inżynier – Politechnika Świętokrzyska\n2005 – 2010', 'Executive MBA – SGH Warsaw School of Economics\n2018 – 2020\nMSc in Engineering – Kielce University of Technology\n2005 – 2010'), { fontSize:12.5, lineHeight:155 }),
    ...s10('h_sk', 412, 810, 334, S.sk), list('sk', 412, 852, 334, 92, [['Zarządzanie zmianą i procesami', 'Change and process management'], ['Budżetowanie i kontrola kosztów', 'Budgeting and cost control'], ['Negocjacje z dostawcami', 'Supplier negotiations'], ['Rozwój kadry kierowniczej', 'Leadership development']], { lineHeight:155 }),
    ...s10('h_lang', 48, 966, 334, S.lang), txt('lang', 48, 1008, 334, 24, T('Angielski – C1  ·  Niemiecki – B2', 'English – C1  ·  German – B2'), { fontSize:12.5 }),
    ...s10('h_cert', 412, 966, 334, S.cert), txt('cert', 412, 1008, 334, 24, T('Lean Six Sigma Black Belt, 2019', 'Lean Six Sigma Black Belt, 2019'), { fontSize:12.5 }),
    txt('rodo', 48, 1070, 698, 30, RODO, { fontSize:11, textColor:'#475569' })
  ];
  out.push({ id:'cv-manager', cat:'CV', name:T('CV menedżerskie – z wynikami', 'CV for managers – with results'), desc:T('Cztery najważniejsze wyniki w liczbach pod nagłówkiem, potem doświadczenie z listą osiągnięć.', 'Four key results in numbers below the header, followed by experience with achievements.'), panel:cvOwn(NAME10, 'Życiorys A4 menedżera: wyniki w liczbach i osiągnięcia.'), elements:cv10 });

  /* ======================= rejestracja ======================= */
  PB.examples = (PB.examples || []).concat(out);
  PB.exampleCats = ['Formularze', 'Cenniki i produkty', 'Sklep', 'CV', 'Kalkulatory', 'Dashboardy', 'Arkusze PDF'];
  Object.assign(dict, { 'Sklep': 'Shop', 'Nasze produkty': 'Our products', 'KUP TERAZ': 'BUY NOW', 'DOŚWIADCZENIE': 'EXPERIENCE', 'WYKSZTAŁCENIE': 'EDUCATION' });
  J.forEach(j => { dict[j[1].replace(' · ', '\n')] = j[1].replace('obecnie', 'present').replace(' · ', '\n'); });
  if (PB.i18n && PB.i18n.register) PB.i18n.register('en', 'English', { dict });
})();
