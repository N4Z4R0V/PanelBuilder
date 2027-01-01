'use strict';
/* =====================================================================
   DODATKOWE SZABLONY, CZĘŚĆ 4: pytania i odpowiedzi, rejestr faktur, produkt z filmem, dyplom seryjny, quiz, karta czasu pracy, ekran w recepcji.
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

  /* ======================= KARTA CZASU PRACY ======================= */
  const monday = 1 - (new Date().getDay() || 7), WD = [T('Poniedziałek', 'Monday'), T('Wtorek', 'Tuesday'), T('Środa', 'Wednesday'), T('Czwartek', 'Thursday'), T('Piątek', 'Friday'), T('Sobota', 'Saturday'), T('Niedziela', 'Sunday')];
  const shift = [['8:00', '16:30', '0:30'], ['7:45', '17:00', '0:30'], ['8:15', '16:15', '0:30'], ['7:00', '16:30', '0:30'], ['22:00', '6:30', '0:30'], ['', '', ''], ['', '', '']];
  // timediff, a nie odejmowanie: zmiana nocna kończy się następnego dnia
  const hrs = [[T('Dzień', 'Day'), T('Od', 'From'), T('Do', 'To'), T('Przerwa', 'Break'), T('Czas pracy', 'Hours worked'), T('Nadgodziny', 'Overtime')],
    ...WD.map((d, i) => [d, ...shift[i], `=timediff(C${i + 2}; B${i + 2})-D${i + 2}`, `=max(E${i + 2}-8:00; 0:00)`]),
    [T('Razem', 'Total'), '', '', '', '=sum(E2:E8)', '=sum(F2:F8)'], [T('Stawka za godzinę', 'Hourly rate'), '', '', '', '32.50', ''], [T('Dodatek za nadgodziny', 'Overtime bonus'), '', '', '', '50%', ''], [T('Do wypłaty', 'Pay'), '', '', '', '=E9*E10+F9*E10*E11', '']];
  const cap = (id, x, y, w, t) => txt(id, x, y, w, 20, t, { fontSize:12, textColor:'#475569' }), sum = { bg:'#ccfbf1', b:true };
  out.push({ id:'timesheet', cat:'Arkusze PDF', name:T('Karta czasu pracy A4', 'Timesheet A4'), desc:T('Tydzień pracy od–do z przerwami i zmianą nocną. Formuły liczą godziny, nadgodziny powyżej 8 godzin i wypłatę według stawki. Tabelę zapiszesz też do Excela.', 'A working week from–to with breaks and a night shift. Formulas count the hours, overtime above 8 hours and pay at the hourly rate. You can also save the table to Excel.'),
    panel:P(T('Karta czasu pracy', 'Timesheet'), 794, 1123, '#ffffff'), clr:['#115e59', '#0f766e', '#475569', '#cbd5e1'], elements:[
      box('hdr', 0, 0, 794, 96, { bgColor:G('#115e59', '#0f766e') }), hd('title', 40, 28, 714, 40, T('Karta czasu pracy', 'Timesheet'), { fontSize:30, textColor:'#ffffff' }),
      cap('l_who', 40, 124, 340, T('Imię i nazwisko', 'Full name')), E('input', 'who', 40, 146, 340, 36, '', { placeholder:T('Np. Anna Nowak', 'E.g. Anna Nowak'), ariaLabel:T('Imię i nazwisko', 'Full name') }),
      cap('l_week', 414, 124, 160, T('Tydzień od', 'Week from')), E('date', 'week', 414, 146, 160, 36, '', { value:day(monday), ariaLabel:T('Tydzień od', 'Week from') }),
      cap('l_end', 594, 124, 160, T('Tydzień do', 'Week to')), E('formula', 'week_end', 594, 146, 160, 36, '', { formula:'{week} + 6', suffix:'', fontSize:15, fontWeight:'600', bgColor:'#f1f5f9', radius:6 }),
      E('table', 'hours', 40, 212, 714, 560, '', { rows:hrs, merges:[[8, 0, 1, 4], [9, 0, 1, 4], [10, 0, 1, 4], [11, 0, 1, 4]], colW:[126, 72, 72, 84, 180, 180], colAlign:['left', 'center', 'center', 'center', 'right', 'right'], headBg:'#115e59', borderColor:'#cbd5e1', borderWidth:1, striped:false, fontSize:14, cellPad:10,
        cells:{ '8,0':sum, '8,4':sum, '8,5':sum, '9,4':{ nf:'cur,2,1,PLN' }, '11,0':sum, '11,4':{ ...sum, nf:'cur,2,1,PLN' }, '11,5':sum },
        rules:[{ c:5, op:'gt', v:'0:00', bg:'#fef3c7', fg:'#92400e' }, { c:4, op:'eq', v:'0:00', bg:'#f8fafc', fg:'#64748b', row:true }].map(r => ({ row:false, ...r })) }),
      txt('hint', 40, 786, 714, 40, T('Kliknij dwukrotnie komórkę, aby wpisać swoje godziny. Dzień wolny zostaw pusty. Stawkę i dodatek zmienisz pod tabelą godzin.', 'Double-click a cell to enter your hours. Leave a day off empty. Change the rate and the bonus below the hours.'), { fontSize:12, lineHeight:150, textColor:'#475569' }),
      E('signature', 'sig_emp', 40, 880, 330, 120, '', { ariaLabel:T('Podpis pracownika', 'Employee’s signature') }), cap('l_emp', 40, 1008, 330, T('Podpis pracownika', 'Employee’s signature')), E('signature', 'sig_boss', 424, 880, 330, 120, '', { ariaLabel:T('Podpis przełożonego', 'Manager’s signature') }), cap('l_boss', 424, 1008, 330, T('Podpis przełożonego', 'Manager’s signature'))] });

  /* ======================= EKRAN W RECEPCJI ======================= */
  // telewizor ogląda się z kilku metrów, więc najmniejszy tekst ma tu ponad 20 px; kart nie ma w menu, żeby nie zasłaniało ekranu
  const SCR = title => P(title, 1280, 720, '#f1f5f9', { siteAuto:'15', siteFit:true, inMenu:false }), FIRM = T('Przychodnia Lipa', 'Linden Clinic');
  const top = (title, icon) => [box('hdr', 0, 0, 1280, 130, { bgColor:G('#0f3d5c', '#0e7490') }), E('icon', 'ico', 60, 35, 60, 60, '', { iconName:icon, fontSize:60, textColor:'#ffffff' }), hd('title', 144, 32, 700, 66, title, { fontSize:48, textColor:'#ffffff' }),
    E('clock', 'clock', 880, 11, 340, 108, '', { clockDate:'day', fontSize:58, textAlign:'right', textColor:'#ffffff' }), box('ftr', 0, 650, 1280, 70, { bgColor:'#0f3d5c' }), txt('foot', 60, 664, 1160, 42, T('Przychodnia Lipa  ·  tel. 61 000 00 00  ·  recepcja@example.com', 'Linden Clinic  ·  tel. 61 000 00 00  ·  reception@example.com'), { fontSize:24, textColor:'#ffffff', textAlign:'center' })];
  const big = (id, y, h, rows, o) => E('table', id, 80, y, 1120, h, '', { rows, headBg:'#0e7490', borderColor:'#cbd5e1', borderWidth:1, gridMode:'rows', striped:true, fontSize:28, cellPad:20, bgColor:'#ffffff', radius:12, ...o });
  const open = [[T('Dzień', 'Day'), T('Recepcja', 'Front desk'), T('Gabinety', 'Doctors')], [T('Poniedziałek – czwartek', 'Monday – Thursday'), T('7:30 – 19:00', '7:30 AM – 7:00 PM'), T('8:00 – 19:00', '8:00 AM – 7:00 PM')], [T('Piątek', 'Friday'), T('7:30 – 17:00', '7:30 AM – 5:00 PM'), T('8:00 – 16:00', '8:00 AM – 4:00 PM')],
    [T('Sobota', 'Saturday'), T('9:00 – 13:00', '9:00 AM – 1:00 PM'), T('9:00 – 13:00', '9:00 AM – 1:00 PM')], [T('Niedziela i święta', 'Sundays and holidays'), T('nieczynne', 'closed'), T('nieczynne', 'closed')]];
  const fees = [[T('Usługa', 'Service'), T('Cena', 'Price')], [T('Konsultacja internisty', 'General consultation'), '180'], [T('Konsultacja specjalisty', 'Specialist consultation'), '250'], [T('Badanie USG', 'Ultrasound scan'), '220'], [T('EKG z opisem', 'ECG with a report'), '90'], [T('Szczepienie (bez szczepionki)', 'Vaccination (vaccine not included)'), '60']];
  out.push({ id:'reception', cat:'Dashboardy', name:T('Ekran w recepcji', 'Reception screen'), desc:T('Cztery karty na telewizor: powitanie z zegarem, godziny otwarcia, cennik i odliczanie do wydarzenia. Zapisz jako HTML ze wszystkimi kartami i otwórz na cały ekran (F11): karty zmieniają się co 15 sekund.', 'Four tabs for a TV: a welcome with a clock, opening hours, a price list and a countdown to an event. Save as HTML with all tabs and open it in full screen (F11): the tabs change every 15 seconds.'),
    panel:SCR(T('Powitanie', 'Welcome')), clr:['#0f3d5c', '#0e7490', '#475569', '#cbd5e1'], elements:[
      box('bg', 0, 0, 1280, 720, { bgColor:G('#0f3d5c', '#0e7490', 135) }), txt('firm', 80, 60, 900, 50, FIRM, { fontSize:32, fontWeight:'600', textColor:'#ffffff' }), hd('title', 80, 150, 760, 110, T('Dzień dobry!', 'Welcome!'), { fontSize:88, textColor:'#ffffff' }),
      txt('lead', 80, 276, 700, 100, T('Zgłoś się do rejestracji albo zajmij miejsce. Zaprosimy Cię do gabinetu.', 'Please check in at the front desk or take a seat. We will call you in.'), { fontSize:30, lineHeight:150, textColor:'#ffffff' }),
      E('clock', 'clock', 70, 420, 640, 234, '', { textAlign:'left', fontSize:54, textColor:'#ffffff' }),
      box('wifi_bg', 860, 170, 340, 430, { bgColor:'#ffffff', borderColor:'#cbd5e1', borderWidth:1, radius:24 }), E('qrcode', 'wifi', 910, 210, 240, 240, '', { qrKind:'wifi', qrSsid:'Lipa-Goscie', qrPass:'zdrowie2027', codeColor:'#0f3d5c', ariaLabel:T('Kod QR do sieci Wi-Fi dla gości', 'QR code for the guest Wi-Fi') }),
      txt('wifi_t', 880, 470, 300, 100, T('Wi-Fi dla gości:\nzeskanuj kod telefonem', 'Guest Wi-Fi:\nscan with your phone'), { fontSize:22, fontWeight:'600', lineHeight:145, textAlign:'center', textColor:'#475569' })],
    cards:[{ panel:SCR(T('Godziny otwarcia', 'Opening hours')), elements:[...top(T('Godziny otwarcia', 'Opening hours'), 'clock'), big('hours', 180, 420, open, { colW:[480, 320, 320], colAlign:['left', 'center', 'center'] })] },
      { panel:SCR(T('Cennik', 'Price list')), elements:[...top(T('Cennik', 'Price list'), 'tag'), big('fees', 166, 450, fees, { colW:[820, 300], colAlign:['left', 'right'], cells:Object.fromEntries(fees.slice(1).map((_, i) => [i + 1 + ',1', { nf:'cur,0,1,PLN', b:true }])) })] },
      { panel:SCR(T('Dzień otwarty', 'Open day')), elements:[...top(T('Dzień otwarty', 'Open day'), 'calendar'), txt('what', 80, 176, 1120, 50, T('Bezpłatne pomiary ciśnienia i cukru oraz porady dietetyka', 'Free blood pressure and sugar checks, and advice from a dietitian'), { fontSize:32, fontWeight:'600', textAlign:'center', textColor:'#0f3d5c' }),
        E('clock', 'countdown', 140, 256, 1000, 270, T('Zaczynamy za', 'Starting in'), { clockKind:'left', clockTo:day(30) + 'T10:00', clockDone:T('Zapraszamy!', 'Come and join us!'), fontSize:44, textColor:'#0e7490', bgColor:'#ffffff', borderWidth:1, borderColor:'#cbd5e1', radius:24 }),
        txt('where', 80, 558, 1120, 44, T('Zapisy w rejestracji. Liczba miejsc jest ograniczona.', 'Sign up at the front desk. Places are limited.'), { fontSize:26, textAlign:'center', textColor:'#475569' })] }] });

  const NAMES = [T('Główny', 'Primary'), T('Akcent', 'Accent'), T('Etykiety', 'Labels'), T('Ramki', 'Borders')];
  out.forEach(({ clr, ...t }) => PB.examples.push({ ...t, colors:clr.map((c, i) => [NAMES[i], c]) }));
  if (PB.i18n && PB.i18n.register) PB.i18n.register('en', 'English', { dict });
})();
