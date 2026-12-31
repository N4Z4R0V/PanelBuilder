'use strict';
/* =====================================================================
   DODATKOWE SZABLONY, CZĘŚĆ 4: pytania i odpowiedzi, rejestr faktur, produkt z filmem, dyplom seryjny, quiz.
   Pokazują sekcje zwijane, kolory warunkowe w tabeli, wideo z okładką oraz pola i zdjęcie z arkusza Excela.
   ===================================================================== */
(function () {
  const dict = {};
  const T = (pl, en) => { if (en) dict[pl] = en; return pl; };
  const E = (type, aiId, x, y, w, h, label, extra) => ({ type, aiId, aiNote:'', x, y, w, h, label: label || '', ...(extra || {}) });
  const txt = (id, x, y, w, h, t, o) => E('text', id, x, y, w, h, t, { fontSize:13, textColor:'#334155', ...o });
  const hd = (id, x, y, w, h, t, o) => E('heading', id, x, y, w, h, t, { fontSize:20, ...o });
  const box = (id, x, y, w, h, o) => E('box', id, x, y, w, h, '', { borderWidth:0, radius:0, ...o });
  const P = (title, w, h, bg, o) => ({ title, width:w, height:h, bgColor:bg, mobileMode:'scale', ...(o || {}) });
  const G = (a, b, deg) => `linear-gradient(${deg === undefined ? 90 : deg}deg, ${a} 0%, ${b} 100%)`;
  const out = [];

  /* ======================= PYTANIA I ODPOWIEDZI ======================= */
  out.push({ id:'faq', cat:'Formularze', name:T('Pytania i odpowiedzi', 'Questions and answers'), desc:T('Sekcje zwijane: na zapisanej stronie kliknięcie pytania rozwija odpowiedź. Pod nimi przycisk kontaktu.', 'Collapsible sections: on the saved page, clicking a question opens its answer. A contact button sits below.'),
    panel:P(T('Pytania i odpowiedzi', 'Questions and answers'), 680, 530, '#f0f9ff'), clr:['#075985', '#0369a1', '#334155', '#cbd5e1'], elements:[
      box('hdr', 0, 0, 680, 104, { bgColor:G('#075985', '#0369a1') }), hd('title', 32, 20, 616, 36, T('Pytania i odpowiedzi', 'Questions and answers'), { fontSize:28, textColor:'#ffffff' }),
      txt('lead', 32, 62, 616, 24, T('Kliknij pytanie, aby zobaczyć odpowiedź.', 'Click a question to see the answer.'), { fontSize:14, textColor:'#ffffff' }),
      E('accordion', 'faq', 32, 128, 616, 290, T('Jak złożyć zamówienie?\nWybierz produkt, podaj ilość i adres dostawy, a potem kliknij „Zamów”. Potwierdzenie przyjdzie na Twój adres e-mail.\n\nIle trwa dostawa?\nZwykle 2 dni robocze. Numer przesyłki wyślemy w wiadomości e-mail.\n\nJak mogę zapłacić?\nKartą, szybkim przelewem albo przy odbiorze.\n\nCzy mogę zwrócić towar?\nTak, w ciągu 14 dni od odbioru, bez podania przyczyny.',
        'How do I place an order?\nChoose a product, enter the quantity and delivery address, then click “Order”. A confirmation will arrive at your e-mail address.\n\nHow long does delivery take?\nUsually 2 working days. We will send the tracking number by e-mail.\n\nHow can I pay?\nBy card, instant bank transfer or cash on delivery.\n\nCan I return an item?\nYes, within 14 days of receiving it, without giving a reason.'),
        { accOpen:'first', accOne:true, accent:'#0369a1', borderColor:'#cbd5e1', textColor:'#0f172a', fontSize:15 }),
      txt('more', 32, 450, 400, 46, T('Nie ma tu Twojego pytania? Napisz, odpowiemy tego samego dnia.', 'Is your question not here? Write to us and we will reply the same day.'), { fontSize:14, lineHeight:140 }),
      E('button', 'ask', 468, 452, 180, 42, T('Napisz do nas', 'Write to us'), { action:'mailto', actionUrl:'kontakt@example.com', bgColor:'#075985' })] });

  /* ======================= REJESTR FAKTUR ======================= */
  const PAID = T('Zapłacona', 'Paid'), WAIT = T('Niezapłacona', 'Unpaid'), GARDEN = T('Studio Ogród', 'Garden Studio');
  // terminy liczone od dziś, żeby w każdym dniu było widać wszystkie kolory
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const inv = [[T('Faktura', 'Invoice'), T('Klient', 'Client'), T('Termin', 'Due date'), T('Kwota', 'Amount'), T('Status', 'Status')],
    ['FV 101', GARDEN, day(-20), '4200', PAID], ['FV 102', T('Piekarnia Kłos', 'Golden Bakery'), day(-9), '860', WAIT], ['FV 103', T('Auto-Serwis Nowak', 'Nowak Car Service'), day(-4), '1500', PAID], ['FV 104', T('Biuro Plus', 'Office Plus'), day(3), '2350', WAIT],
    ['FV 105', GARDEN, day(5), '-300', PAID], ['FV 106', T('Hotel Jezioro', 'Lake Hotel'), day(-1), '7800', WAIT], ['FV 107', T('Sklep Rowerowy', 'Bike Shop'), day(21), '1120', WAIT], [T('Razem', 'Total'), '', '', '=SUM(D2:D8)', '']];
  const bold = { b:true }, leg = (id, x, w, bg, fg, t) => E('badge', id, x, 512, w, 28, t, { bgColor:bg, textColor:fg, fontSize:12 });
  out.push({ id:'invoice-register', cat:'Dashboardy', name:T('Rejestr faktur', 'Invoice register'), desc:T('Kolory warunkowe: zapłacone na zielono, po terminie na czerwono, termin w ciągu 7 dni na żółto. Dni liczą się od daty otwarcia strony. Do tego szukanie, sortowanie i suma.', 'Conditional colors: paid in green, overdue in red, due within 7 days in yellow. Days are counted from the date the page is opened. Plus search, sorting and a total.'),
    panel:P(T('Rejestr faktur', 'Invoice register'), 820, 570, '#f8fafc'), clr:['#1e293b', '#334155', '#475569', '#cbd5e1'], elements:[
      box('hdr', 0, 0, 820, 64, { bgColor:'#1e293b' }), hd('title', 28, 15, 480, 34, T('Rejestr faktur', 'Invoice register'), { fontSize:24, textColor:'#ffffff' }),
      E('search', 'find', 28, 84, 320, 36, '', { placeholder:T('Szukaj klienta, faktury lub statusu', 'Search by client, invoice or status'), ariaLabel:T('Szukaj klienta, faktury lub statusu', 'Search by client, invoice or status') }),
      txt('hint', 380, 93, 412, 20, T('Kliknij nagłówek kolumny, aby posortować.', 'Click a column heading to sort.'), { fontSize:12, textColor:'#475569', textAlign:'right' }),
      E('table', 'invoices', 28, 136, 764, 360, '', { rows:inv, colW:[130, 224, 130, 130, 150], colAlign:['left', 'left', 'center', 'right', 'center'], headBg:'#334155', borderColor:'#cbd5e1', borderWidth:1, striped:false, fontSize:14, cellPad:8, sortable:true, searchBy:'find', footRow:true, cells:{ ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(n => [n + ',3', { nf:'cur,2,1,PLN' }])), '8,0':bold, '8,3':{ ...bold, nf:'cur,2,1,PLN' } },
        rules:[{ c:3, op:'lt', v:'0', bg:'', fg:'#b91c1c' }, { c:4, op:'eq', v:PAID, bg:'#dcfce7', fg:'#166534', row:true }, { c:2, op:'past', v:'', bg:'#fee2e2', fg:'#991b1b', row:true }, { c:2, op:'soon', v:'7', bg:'#fef9c3', fg:'#854d0e', row:true }].map(r => ({ row:false, ...r })) }),
      leg('leg1', 28, 130, '#dcfce7', '#166534', PAID), leg('leg2', 170, 130, '#fee2e2', '#991b1b', T('Po terminie', 'Overdue')), leg('leg3', 312, 190, '#fef9c3', '#854d0e', T('Termin w ciągu 7 dni', 'Due within 7 days'))] });

  /* ======================= PRODUKT Z FILMEM ======================= */
  const shelf = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270"><rect width="480" height="270" fill="#e7e5e4"/><rect y="222" width="480" height="48" fill="#d6d3d1"/><g fill="#a16207"><rect x="130" y="34" width="10" height="196"/><rect x="340" y="34" width="10" height="196"/><rect x="130" y="34" width="220" height="9"/><rect x="130" y="92" width="220" height="9"/><rect x="130" y="150" width="220" height="9"/><rect x="130" y="208" width="220" height="9"/></g><g fill="#065f46"><rect x="152" y="54" width="12" height="38"/><rect x="166" y="48" width="14" height="44"/><rect x="292" y="172" width="34" height="36" rx="3"/></g><g fill="#c2410c"><rect x="182" y="58" width="11" height="34"/><rect x="156" y="124" width="60" height="26" rx="3"/></g><g fill="#57534e"><rect x="288" y="66" width="30" height="26" rx="4"/><circle cx="180" cy="190" r="18"/></g></svg>`;
  const plus = (n, x, t, d) => [box('plus' + n, x, 384, 264, 116, { bgColor:'#ffffff', borderWidth:1, borderColor:'#d6d3d1', radius:10 }), hd('plus_t' + n, x + 16, 400, 232, 24, t, { fontSize:16, textColor:'#065f46' }), txt('plus_d' + n, x + 16, 430, 232, 58, d, { lineHeight:145, textColor:'#44403c' })];
  out.push({ id:'product-video', cat:'Cenniki i produkty', name:T('Produkt z filmem', 'Product with a video'), desc:T('Film z YouTube z własną okładką, opis, cena i przycisk. Zaznacz film i wklej swój link albo wczytaj plik.', 'A YouTube video with its own cover, a description, a price and a button. Select the video and paste your link or load a file.'),
    panel:P(T('Produkt z filmem', 'Product with a video'), 880, 530, '#fafaf9'), clr:['#065f46', '#c2410c', '#44403c', '#d6d3d1'], elements:[
      E('media', 'film', 28, 28, 512, 288, T('Montaż regału krok po kroku', 'Assembling the shelf step by step'), { src:'https://www.youtube.com/watch?v=aqz-KE-bpKQ', mediaKind:'video', fit:'cover', radius:12, poster:'data:image/svg+xml,' + encodeURIComponent(shelf) }),
      txt('film_note', 28, 326, 512, 20, T('To przykładowy film. Podmień go na swój w zakładce „Treść”.', 'This is a sample video. Replace it with your own in the “Content” tab.'), { fontSize:12, textColor:'#57534e' }),
      txt('kind', 572, 32, 280, 20, T('Nowość', 'New'), { fontSize:13, fontWeight:'700', textColor:'#c2410c' }), hd('name', 572, 56, 280, 38, T('Regał Dąb 4', 'Oak 4 shelf'), { fontSize:30, textColor:'#1c1917' }),
      txt('desc', 572, 104, 280, 88, T('Cztery półki z litego dębu, 80 × 180 cm. Składasz go bez narzędzi w 10 minut.', 'Four solid oak shelves, 80 × 180 cm. You assemble it without tools in 10 minutes.'), { fontSize:15, lineHeight:150, textColor:'#44403c' }),
      hd('price', 572, 208, 280, 40, T('649 zł', 'PLN 649'), { fontSize:32, textColor:'#065f46' }), E('button', 'ask', 572, 268, 280, 48, T('Zapytaj o produkt', 'Ask about the product'), { action:'mailto', actionUrl:'sklep@example.com', bgColor:'#065f46', fontSize:16 }),
      ...plus(1, 28, T('Lity dąb', 'Solid oak'), T('Drewno olejowane, bez płyt i sztucznych oklein.', 'Oiled wood, no boards or artificial veneers.')), ...plus(2, 308, T('Bez narzędzi', 'No tools'), T('Elementy łączą się na drewniane kliny, bez śrub i kleju.', 'The parts are joined with wooden wedges, no screws or glue.')),
      ...plus(3, 588, T('5 lat gwarancji', '5-year warranty'), T('Uszkodzoną półkę wymienimy bezpłatnie.', 'We replace a damaged shelf free of charge.'))] });

  /* ======================= DYPLOM SERYJNY ======================= */
  const mid = { textAlign:'center' }, line = (id, x) => E('divider', id, x, 663, 260, 12, '', { bgColor:'#64748b', thickness:1 });
  out.push({ id:'sheet-diploma', cat:'Arkusze PDF', name:T('Dyplom seryjny A4', 'Mail-merge diploma A4'), desc:T('Pola w klamrach i zdjęcie wypełnia arkusz Excela: „Zapisz” → „Seryjnie z Excela” tworzy osobny dyplom dla każdej osoby.', 'An Excel sheet fills in the fields in braces and the photo: “Save” → “Mail merge from Excel” makes a separate diploma for each person.'),
    panel:P(T('Dyplom', 'Diploma'), 1123, 794, '#ffffff'), clr:['#1e3a5f', '#92400e', '#334155'], elements:[
      box('frame', 28, 28, 1067, 738, { bgColor:'transparent', borderWidth:3, borderColor:'#1e3a5f', radius:4 }), box('frame2', 40, 40, 1043, 714, { bgColor:'transparent', borderWidth:1, borderColor:'#92400e', radius:2 }),
      hd('title', 90, 78, 943, 76, T('DYPLOM', 'DIPLOMA'), { fontSize:60, textColor:'#1e3a5f', letterSpacing:10, ...mid }), txt('sub', 90, 160, 943, 28, T('ukończenia kursu', 'of course completion'), { fontSize:20, textColor:'#92400e', ...mid }),
      E('image', 'photo', 491, 208, 141, 161, '', { src:'', srcCol:T('Zdjęcie', 'Photo'), fit:'cover', radius:8, borderWidth:2, borderColor:'#92400e', bgColor:'#f1f5f9', textColor:'#475569' }),
      txt('for', 90, 390, 943, 26, T('otrzymuje', 'is awarded to'), { fontSize:17, ...mid }), hd('person', 90, 420, 943, 60, T('{Imię i nazwisko}', '{Full name}'), { fontSize:42, textColor:'#1e3a5f', ...mid }),
      txt('what', 190, 496, 743, 64, T('za ukończenie kursu „{Kurs}” w wymiarze {Godziny} godzin.', 'for completing the course “{Course}”, {Hours} hours in total.'), { fontSize:20, lineHeight:150, ...mid }),
      line('line1', 140), line('line2', 723), txt('date', 140, 638, 260, 26, T('{Data}', '{Date}'), { fontSize:17, ...mid }), txt('l_date', 140, 676, 260, 22, T('data', 'date'), mid), txt('l_sign', 723, 676, 260, 22, T('podpis prowadzącego', 'instructor’s signature'), mid)] });

  /* ======================= QUIZ ======================= */
  out.push({ id:'quiz-knowledge', cat:'Formularze', name:T('Quiz z oceną', 'Graded quiz'), desc:T('Pytania z jedną, kilkoma i wpisywaną odpowiedzią, próg zaliczenia i zapis wyniku. Zapisz jako HTML i wyślij uczestnikom.', 'Questions with one, several and typed answers, a pass mark and saving the result. Save it as HTML and send it to the participants.'),
    panel:P(T('Quiz: Układ Słoneczny', 'Quiz: Solar System'), 640, 640, '#eef2ff', { mobileMode:'stack' }), clr:['#4338ca', '#4f46e5', '#1e293b', '#c7d2fe'], elements:[
      hd('title', 32, 28, 576, 42, T('Układ Słoneczny', 'Solar System'), { fontSize:30, textColor:'#4338ca' }), txt('lead', 32, 74, 576, 26, T('Sprawdź, co wiesz o planetach.', 'Check what you know about the planets.'), { fontSize:15 }),
      E('quiz', 'quiz', 32, 116, 576, 492, T('Która planeta leży najbliżej Słońca?\n- Wenus\n* Merkury\n- Mars\n> Merkury okrąża Słońce w 88 dni.\n\nKtóre planety są gazowymi olbrzymami?\n# 2\n* Jowisz\n- Mars\n* Saturn\n- Ziemia\n> Jowisz i Saturn składają się głównie z wodoru i helu.\n\nIle planet ma Układ Słoneczny?\n= 8 | osiem\n> Pluton od 2006 roku jest planetą karłowatą.\n\nWenus obraca się w przeciwnym kierunku niż Ziemia.\n* Prawda\n- Fałsz\n\nJak nazywa się największy księżyc Saturna?\n- Europa\n- Ganimedes\n* Tytan', 'Which planet is closest to the Sun?\n- Venus\n* Mercury\n- Mars\n> Mercury orbits the Sun in 88 days.\n\nWhich planets are gas giants?\n# 2\n* Jupiter\n- Mars\n* Saturn\n- Earth\n> Jupiter and Saturn are made mostly of hydrogen and helium.\n\nHow many planets are there in the Solar System?\n= 8 | eight\n> Pluto has been a dwarf planet since 2006.\n\nVenus spins in the opposite direction to Earth.\n* True\n- False\n\nWhat is the largest moon of Saturn called?\n- Europa\n- Ganymede\n* Titan'),
        { quizIntro:T('Odpowiedz na 5 pytań. Po każdym zobaczysz poprawną odpowiedź.', 'Answer 5 questions. After each one you will see the correct answer.'), quizName:true, quizPass:60, quizMixA:true, bgColor:'#ffffff', borderColor:'#c7d2fe', borderWidth:1, radius:14, fontSize:16, textColor:'#1e293b', accent:'#4f46e5' })] });

  const NAMES = [T('Główny', 'Primary'), T('Akcent', 'Accent'), T('Etykiety', 'Labels'), T('Ramki', 'Borders')];
  out.forEach(({ clr, ...t }) => PB.examples.push({ ...t, colors:clr.map((c, i) => [NAMES[i], c]) }));
  if (PB.i18n && PB.i18n.register) PB.i18n.register('en', 'English', { dict });
})();
