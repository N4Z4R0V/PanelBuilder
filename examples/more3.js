'use strict';
/* =====================================================================
   DODATKOWE SZABLONY, CZĘŚĆ 3: protokół odbioru z podpisami, zamówienie na kilka kart, cennik z wyszukiwarką i zakładkami.
   Pokazują działania na stronie: podpis, warunki, przejścia między kartami, zakładki, sortowanie i szukanie w tabeli.
   Szablon z kilku kart ma pierwszą kartę w panel + elements, a następne w cards: [{ panel, elements }].
   ===================================================================== */
(function () {
  const dict = {};
  const T = (pl, en) => { if (en) dict[pl] = en; return pl; };
  const E = (type, aiId, x, y, w, h, label, extra) => ({ type, aiId, aiNote:'', x, y, w, h, label: label || '', ...(extra || {}) });
  const txt = (id, x, y, w, h, t, o) => E('text', id, x, y, w, h, t, { fontSize:13, textColor:'#334155', ...o });
  const hd = (id, x, y, w, h, t, o) => E('heading', id, x, y, w, h, t, { fontSize:20, ...o });
  const box = (id, x, y, w, h, o) => E('box', id, x, y, w, h, '', { borderWidth:0, radius:0, ...o });
  const card = (id, x, y, w, h) => box(id, x, y, w, h, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10 });
  const lab = (id, x, y, t, w, o) => E('text', id, x, y, w || 264, 20, t, { fontSize:12, fontWeight:'600', textColor:'#475569', ...o });
  const inp = (id, x, y, w, ph, o) => E('input', id, x, y, w, 34, '', { placeholder:ph || '', ...o });
  const P = (title, w, h, bg, o) => ({ title, width:w, height:h, bgColor:bg, ...(w > 400 ? { mobileMode:'scale' } : {}), ...(o || {}) });
  const G = (a, b, deg) => `linear-gradient(${deg === undefined ? 90 : deg}deg, ${a} 0%, ${b} 100%)`;
  // „@id” w odnośniku do zakładek lub warunku zamienia się na identyfikator, który element dostanie przy wczytaniu (kolejność na liście)
  const link = l => { l.forEach(e => ['actTo', 'tabOf', 'ifId'].forEach(k => { if (e[k]) e[k] = e[k].replace(/^@(\w+)/, (_, id) => 'el_' + (l.findIndex(x => x.aiId === id) + 1)); })); return l; };
  // pole bez własnej nazwy dostaje ją z etykiety stojącej na liście tuż przed nim (czytniki ekranu)
  const named = l => l.map((e, i) => ['input', 'select', 'textarea'].includes(e.type) && !e.ariaLabel && l[i - 1].type === 'text' ? { ...e, ariaLabel:l[i - 1].label } : e);
  const out = [];

  /* ======================= PROTOKÓŁ ODBIORU ======================= */
  const rows = [[T('Lp.', 'No.'), T('Pozycja', 'Item'), T('Ilość', 'Qty'), T('Stan', 'Condition'), T('Uwagi', 'Notes')],
    [T('Sprzęt', 'Equipment'), '', '', '', ''], ['1', T('Laptop z zasilaczem', 'Laptop with charger'), '2', T('Nowy', 'New'), ''], ['2', T('Monitor 27 cali', '27-inch monitor'), '2', T('Nowy', 'New'), ''], ['3', T('Drukarka', 'Printer'), '1', T('Używany', 'Used'), T('Toner w komplecie', 'Toner included')],
    [T('Dokumenty i klucze', 'Documents and keys'), '', '', '', ''], ['4', T('Instrukcja obsługi', 'User manual'), '3', T('Kompletna', 'Complete'), ''], ['5', T('Klucze do biura', 'Office keys'), '2', T('Kompletne', 'Complete set'), ''],
    [T('Razem sztuk', 'Total pieces'), '', '=SUM(C3:C8)', '', '']];
  const sect = { b:true, bg:'#ccfbf1', c:'#134e4a' }, cells = { '8,0':{ b:true }, '8,2':{ b:true } };
  [1, 5].forEach(r => { for (let c = 0; c < 5; c++) cells[r + ',' + c] = sect; });
  const ifBad = { ifId:'@defects', ifOp:'on' };
  const prot = [
    box('hdr', 0, 0, 794, 96, { bgColor:G('#134e4a', '#0f766e') }), hd('title', 40, 24, 480, 46, T('Protokół odbioru', 'Handover report'), { fontSize:32, textColor:'#ffffff' }),
    txt('ref', 534, 38, 220, 22, T('Nr 12/2026', 'No. 12/2026'), { fontSize:14, textColor:'#ffffff', textAlign:'right' }),
    lab('l_from', 40, 124, T('Przekazujący', 'Handed over by'), 264), inp('from', 40, 146, 264, T('Imię i nazwisko lub firma', 'Full name or company'), { required:true }),
    lab('l_to', 324, 124, T('Odbierający', 'Received by'), 264), inp('to', 324, 146, 264, T('Imię i nazwisko lub firma', 'Full name or company'), { required:true }),
    lab('l_date', 608, 124, T('Data odbioru', 'Handover date'), 146), E('date', 'date', 608, 146, 146, 34, '', { ariaLabel:T('Data odbioru', 'Handover date'), value:'2026-12-22' }),
    hd('h_items', 40, 212, 714, 26, T('Przedmiot odbioru', 'Items handed over'), { fontSize:16, textColor:'#134e4a' }),
    E('table', 'items', 40, 246, 714, 360, '', { rows, merges:[[1, 0, 1, 5], [5, 0, 1, 5], [8, 0, 1, 2], [8, 3, 1, 2]], cells, colW:[56, 250, 112, 116, 180], colAlign:['center', 'left', 'center', 'left', 'left'], headBg:'#134e4a', striped:false, fontSize:13, cellPad:10, borderWidth:1 }),
    lab('l_notes', 40, 630, T('Uwagi', 'Notes'), 340), E('textarea', 'notes', 40, 652, 340, 104, ''),
    E('checkbox', 'defects', 414, 626, 340, 28, T('Stwierdzono usterki lub braki', 'Defects or missing items were found'), { checked:false, fontSize:14 }),
    lab('l_def', 414, 664, T('Opis usterek i termin ich usunięcia', 'Description of defects and repair deadline'), 340, ifBad), E('textarea', 'defects_text', 414, 686, 340, 70, '', { required:true, ...ifBad }),
    txt('decl', 40, 780, 714, 44, T('Strony potwierdzają zgodność powyższych danych. Protokół sporządzono w dwóch egzemplarzach, po jednym dla każdej ze stron.', 'The parties confirm that the information above is correct. The report was drawn up in two copies, one for each party.'), { lineHeight:150 }),
    lab('l_s1', 40, 860, T('Podpis przekazującego', 'Signature of the person handing over'), 340), E('signature', 'sign_from', 40, 882, 340, 130, T('Podpisz tutaj', 'Sign here'), { accent:'#134e4a' }),
    lab('l_s2', 414, 860, T('Podpis odbierającego', 'Signature of the recipient'), 340), E('signature', 'sign_to', 414, 882, 340, 130, T('Podpisz tutaj', 'Sign here'), { accent:'#134e4a' }),
    txt('foot', 40, 1056, 714, 20, T('Podpisz myszą lub palcem na zapisanej stronie HTML albo ręcznie po wydrukowaniu.', 'Sign with a mouse or finger on the saved HTML page, or by hand after printing.'), { fontSize:11, textColor:'#64748b', textAlign:'center' })
  ];
  out.push({ id:'sheet-handover', cat:'Arkusze PDF', name:T('Protokół odbioru A4', 'Handover report A4'), desc:T('Tabela ze scalonymi komórkami, opis usterek widoczny po zaznaczeniu pola i dwa miejsca na podpis.', 'A table with merged cells, a defect description shown after ticking a box, and two signature fields.'),
    panel:P(T('Protokół odbioru', 'Handover report'), 794, 1123, '#ffffff'), elements:prot, clr:['#134e4a', '#0f766e', '#475569'] });

  /* ======================= ZAMÓWIENIE NA KILKA KART ======================= */
  const step = (n, title, items, last) => [
    box('hdr', 0, 0, 640, 56, { bgColor:G('#4338ca', '#6d28d9') }), hd('title', 24, 11, 590, 34, title, { textColor:'#ffffff' }),
    E('steps', 'progress', 40, 72, 560, 64, T('Produkt, Dostawa, Potwierdzenie', 'Product, Delivery, Confirmation'), { value:n, accent:'#4338ca' }), card('card', 24, 148, 592, 292), ...items,
    ...(n > 1 ? [E('button', 'back', 24, 460, 120, 40, T('Wstecz', 'Back'), { action:'card', goTo:'prev', bgColor:'#ffffff', textColor:'#4338ca', borderWidth:1, borderColor:'#4338ca' })] : []), last || E('button', 'next', 496, 460, 120, 40, T('Dalej', 'Next'), { action:'card', goTo:'next', bgColor:'#4338ca' })];
  const ifEng = { ifId:'@engrave', ifOp:'on' }, ifInv = { ifId:'@invoice', ifOp:'on' };
  const s1 = step(1, T('Zamówienie – wybierz produkt', 'Order – choose a product'), [
    lab('l_prod', 44, 166, T('Produkt', 'Product')), E('select', 'product', 44, 188, 300, 34, T('Kubek=45, Koszulka=79, Torba=39', 'Mug=45, T-shirt=79, Bag=39')), lab('l_qty', 364, 166, T('Ilość', 'Qty'), 100), E('input', 'qty', 364, 188, 232, 34, '1', { inputType:'number', required:true }),
    E('checkbox', 'engrave', 44, 246, 552, 28, T('Dodaj własny napis (+15 zł za sztukę)', 'Add your own text (+PLN 15 per item)'), { checked:false, fontSize:14 }),
    lab('l_eng', 44, 290, T('Treść napisu', 'Your text'), 340, ifEng), inp('engrave_text', 44, 312, 340, T('Np. Najlepszy zespół', 'E.g. Best team'), { required:true, ...ifEng }),
    // lista przekazuje dalej cenę, nie nazwę – w wysłanym zamówieniu nazwę produktu podaje to podsumowanie
    lab('l_sum', 44, 366, T('Twój wybór', 'Your choice'), 340), E('formula', 'summary', 44, 388, 340, 32, '', { formula:'{product$} & " × " & {qty} & " = " & text(({product} + if({engrave}, 15, 0)) * {qty}, 2) & " zł"', fontSize:14, fontWeight:'600', textColor:'#334155', bgColor:'transparent' }),
    E('kpi', 'total', 424, 330, 172, 90, T('Do zapłaty', 'To pay'), { kpiValue:'({product} + if({engrave}, 15, 0)) * {qty}', trend:'', suffix:' zł', precision:2, accent:'#4338ca' })
  ]);
  const s2 = step(2, T('Zamówienie – dane do dostawy', 'Order – delivery details'), [
    lab('l_name', 44, 166, T('Imię i nazwisko', 'Full name')), inp('name', 44, 188, 264, '', { required:true }), lab('l_mail', 332, 166, T('Adres e-mail', 'E-mail address')), inp('mail', 332, 188, 264, 'jan@example.com', { inputType:'email', required:true }),
    lab('l_addr', 44, 236, T('Adres dostawy', 'Delivery address')), inp('address', 44, 258, 264, T('Ulica, kod, miasto', 'Street, postcode, city'), { required:true }), lab('l_ship', 332, 236, T('Sposób dostawy', 'Delivery method')), E('select', 'ship', 332, 258, 264, 34, T('Kurier, Paczkomat, Odbiór osobisty', 'Courier, Parcel locker, Pickup')),
    E('checkbox', 'invoice', 44, 312, 552, 28, T('Chcę otrzymać fakturę', 'I want an invoice'), { checked:false, fontSize:14 }),
    lab('l_comp', 44, 352, T('Nazwa firmy', 'Company name'), 264, ifInv), inp('company', 44, 374, 264, '', { required:true, ...ifInv }), lab('l_nip', 332, 352, T('NIP', 'Tax ID'), 264, ifInv), inp('nip', 332, 374, 264, '', { required:true, ...ifInv })
  ]);
  const s3 = step(3, T('Zamówienie – potwierdzenie', 'Order – confirmation'), [
    lab('l_notes', 44, 166, T('Uwagi do zamówienia (niewymagane)', 'Order notes (optional)'), 552), E('textarea', 'notes', 44, 188, 552, 110, ''),
    E('checkbox', 'terms', 44, 322, 552, 28, T('Akceptuję regulamin i politykę prywatności', 'I accept the terms and the privacy policy'), { checked:false, required:true, fontSize:14 }),
    txt('info', 44, 368, 552, 50, T('Po kliknięciu „Wyślij zamówienie” otworzy się gotowa wiadomość z danymi ze wszystkich kroków. Adres odbiorcy zmienisz w ustawieniach przycisku.', 'Clicking “Send order” opens a ready message with the data from all steps. You can change the recipient address in the button settings.'), { fontSize:12, textColor:'#475569', lineHeight:150 })
  ], E('button', 'send', 436, 460, 180, 40, T('Wyślij zamówienie', 'Send order'), { action:'mailto', actionUrl:'zamowienia@example.com', allCards:true, bgColor:'#4338ca' }));
  const OP = title => P(title, 640, 520, '#f5f3ff', { remember:true });
  out.push({ id:'order-steps', cat:'Formularze', name:T('Zamówienie w trzech krokach', 'Three-step order'), desc:T('Trzy karty z przyciskami „Dalej” i „Wstecz” oraz pola widoczne pod warunkiem. Zapisz jako HTML → „Wszystkie karty – strona z menu”.', 'Three tabs with “Next” and “Back” buttons and conditional fields. Save as HTML → “All tabs – page with a menu”.'),
    panel:OP(T('1. Produkt', '1. Product')), elements:s1, cards:[{ panel:OP(T('2. Dostawa', '2. Delivery')), elements:s2 }, { panel:OP(T('3. Potwierdzenie', '3. Confirmation')), elements:s3 }], clr:['#4338ca', '#6d28d9', '#475569', '#e2e8f0'] });

  /* ======================= CENNIK Z WYSZUKIWARKĄ ======================= */
  const DES = T('Projekt', 'Design'), WEB = T('Strony www', 'Websites'), MKT = T('Marketing', 'Marketing');
  const price = [[T('Usługa', 'Service'), T('Kategoria', 'Category'), T('Czas (dni)', 'Time (days)'), T('Cena od', 'Price from')],
    [T('Logo', 'Logo'), DES, '5', '900'], [T('Wizytówka', 'Business card'), DES, '2', '150'], [T('Katalog produktów', 'Product catalogue'), DES, '10', '1800'], [T('Strona firmowa', 'Company website'), WEB, '14', '3200'], [T('Sklep internetowy', 'Online shop'), WEB, '30', '7500'],
    [T('Opieka nad stroną (miesiąc)', 'Website care (month)'), WEB, '30', '250'], [T('Kampania reklamowa', 'Ad campaign'), MKT, '7', '1200'], [T('Prowadzenie profilu (miesiąc)', 'Social media (month)'), MKT, '30', '800'], [T('Zdjęcia produktów', 'Product photos'), MKT, '3', '600']];
  const t1 = { tabOf:'@views:1' }, t2 = { tabOf:'@views:2' };
  const list = [
    box('hdr', 0, 0, 760, 60, { bgColor:G('#9f1239', '#be123c') }), hd('title', 24, 13, 500, 34, T('Cennik usług', 'Service price list'), { textColor:'#ffffff' }), card('card', 24, 124, 712, 432),
    E('tabs', 'views', 24, 76, 712, 40, T('Cennik, Zapytanie', 'Price list, Enquiry'), { active:1, accent:'#9f1239' }),
    E('search', 'find', 44, 142, 300, 36, '', { placeholder:T('Szukaj usługi lub kategorii', 'Search for a service or category'), ariaLabel:T('Szukaj usługi lub kategorii', 'Search for a service or category'), ...t1 }), txt('hint', 364, 150, 352, 20, T('Kliknij nagłówek kolumny, aby posortować.', 'Click a column heading to sort.'), { fontSize:12, textColor:'#475569', textAlign:'right', ...t1 }),
    E('table', 'prices', 44, 192, 672, 300, '', { rows:price, colW:[270, 162, 110, 130], colAlign:['left', 'left', 'right', 'right'], headBg:'#9f1239', cells:Object.fromEntries(price.slice(1).map((_, i) => [i + 1 + ',3', { nf:'cur,0,1,PLN' }])), sortable:true, searchBy:'find', striped:true, fontSize:13, cellPad:6, borderWidth:1, ...t1 }),
    E('button', 'ask', 536, 504, 180, 38, T('Zapytaj o wycenę', 'Ask for a quote'), { action:'tab', actTo:'@views:2', bgColor:'#9f1239', ...t1 }),
    lab('l_name', 44, 144, T('Imię i nazwisko', 'Full name'), 326, t2), inp('name', 44, 166, 326, '', { required:true, ...t2 }), lab('l_mail', 390, 144, T('Adres e-mail', 'E-mail address'), 326, t2), inp('mail', 390, 166, 326, 'jan@example.com', { inputType:'email', required:true, ...t2 }),
    lab('l_msg', 44, 218, T('Czego potrzebujesz?', 'What do you need?'), 672, t2), E('textarea', 'message', 44, 240, 672, 230, '', { required:true, ...t2 }),
    E('button', 'back', 44, 504, 160, 38, T('Wróć do cennika', 'Back to prices'), { action:'tab', actTo:'@views:1', bgColor:'#ffffff', textColor:'#9f1239', borderWidth:1, borderColor:'#9f1239', ...t2 }), E('button', 'send', 536, 504, 180, 38, T('Wyślij zapytanie', 'Send enquiry'), { action:'mailto', actionUrl:'kontakt@example.com', bgColor:'#9f1239', ...t2 })
  ];
  out.push({ id:'pricing-search', cat:'Cenniki i produkty', name:T('Cennik z wyszukiwarką', 'Searchable price list'), desc:T('Tabela z szukaniem i sortowaniem oraz druga zakładka z formularzem zapytania.', 'A table with search and sorting, plus a second tab with an enquiry form.'), panel:P(T('Cennik usług', 'Service price list'), 760, 580, '#fff1f2'), elements:list, clr:['#9f1239', '#be123c', '#475569', '#e2e8f0'] });

  const NAMES = [T('Główny', 'Primary'), T('Akcent', 'Accent'), T('Etykiety', 'Labels'), T('Ramki', 'Borders')];
  out.forEach(({ clr, ...t }) => PB.examples.push({ ...t, elements:link(named(t.elements)), ...(t.cards ? { cards:t.cards.map(c => ({ ...c, elements:link(named(c.elements)) })) } : {}), colors:clr.map((c, i) => [NAMES[i], c]) }));
  if (PB.i18n && PB.i18n.register) PB.i18n.register('en', 'English', { dict });
})();
