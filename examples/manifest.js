'use strict';
/* =====================================================================
   PRZYKŁADY I SZABLONY – rejestr PB.examples (klasyczny <script>, działa też z file://)
   Szablon: { id, cat, name, desc, panel:{…}, elements:[{ type, aiId, x, y, w, h, label, … }] }
   Elementy są uzupełniane domyślnymi wartościami przy wczytaniu (normalize), więc wystarczą pola odbiegające od domyślnych.
   Dodatkowe szablony można dopisać w examples/index.json (wczytywane po HTTP) lub zapisać z edytora („Zapisz jako mój szablon”).
   ===================================================================== */
(function () {
  window.PB = window.PB || {};
  const E = (type, aiId, aiNote, x, y, w, h, label, extra) => ({ type, aiId, aiNote, x, y, w, h, label: label || '', ...(extra || {}) });
  const txt = (id, x, y, w, h, t, o) => E('text', id, '', x, y, w, h, t, { fontSize:13, textColor:'#334155', ...o });
  const hd = (id, x, y, w, h, t, o) => E('heading', id, '', x, y, w, h, t, { fontSize:20, ...o });
  const box = (id, x, y, w, h, o) => E('box', id, '', x, y, w, h, '', { borderWidth:0, radius:0, ...o });
  const lab = (id, x, y, t, w) => E('text', id, 'Etykieta', x, y, w || 270, 20, t, { fontSize:12, fontWeight:'600', textColor:'#475569' });

  /* ---------- 1. Rezerwacja wizyty ---------- */
  const booking = [
    box('header_bg', 0, 0, 640, 68, { bgColor:'#1e3a8a' }),
    hd('title_booking', 24, 10, 400, 30, 'Rezerwacja wizyty', { fontSize:22, textColor:'#ffffff' }),
    txt('subtitle', 24, 40, 400, 20, 'Wybierz termin i uzupełnij dane kontaktowe', { fontSize:12, textColor:'#bfdbfe' }),
    box('card_left', 16, 84, 296, 340, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10, boxShadow:true }),
    box('card_right', 328, 84, 296, 340, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10, boxShadow:true }),
    lab('lbl_name', 32, 96, 'Imię i nazwisko', 280),
    E('input', 'input_name', 'Pole wymagane: imię i nazwisko klienta', 32, 118, 264, 34, '', { placeholder:'Jan Kowalski' }),
    lab('lbl_email', 32, 160, 'Adres e-mail', 280),
    E('input', 'input_email', 'Pole wymagane: poprawny adres e-mail', 32, 182, 264, 34, '', { placeholder:'jan@example.com', inputType:'email' }),
    lab('lbl_service', 32, 224, 'Rodzaj usługi', 280),
    E('select', 'select_service', 'Wybór rodzaju usługi', 32, 246, 264, 34, 'Konsultacja, Przegląd, Serwis, Montaż'),
    lab('lbl_priority', 32, 288, 'Priorytet', 280),
    E('slider', 'slider_priority', 'Priorytet zgłoszenia 0–100', 32, 310, 264, 24, '', { value:60 }),
    E('checkbox', 'chk_sms', 'Wysyłaj przypomnienie SMS dzień przed wizytą', 32, 342, 264, 28, 'Przypomnienie SMS', { checked:true }),
    E('switch', 'sw_email', 'Włącza powiadomienia e-mail o zmianach terminu', 32, 374, 264, 30, 'Powiadomienia e-mail', { checked:true }),
    lab('lbl_date', 344, 96, 'Data wizyty', 280),
    E('date', 'date_visit', 'Wybrana data wizyty', 344, 118, 264, 34, '', { value:'2026-12-18' }),
    E('calendar', 'calendar_visit', 'Kalendarz wyboru terminu', 344, 164, 264, 200, '', { value:'2026-12-18', accent:'#2563eb' }),
    E('button', 'btn_cancel', 'Czyści formularz', 344, 378, 110, 36, 'Anuluj', { bgColor:'#e2e8f0', textColor:'#334155', fontWeight:'600', textAlign:'center', radius:8 }),
    E('button', 'btn_book', 'Waliduje formularz i wysyła rezerwację', 466, 378, 142, 36, 'Zarezerwuj', { bgColor:'#2563eb', textColor:'#ffffff', fontWeight:'700', textAlign:'center', radius:8 })
  ];

  /* ---------- 2. Nowoczesne CV A4 ---------- */
  const side = '#ffffff', cvH = (id, y, t) => hd(id, 290, y, 480, 28, t, { fontSize:17, textColor:'#1e3a8a' });
  const cvLine = (id, y) => E('divider', id, '', 290, y - 5, 480, 12, '', { bgColor:'#e2e8f0', thickness:2 });
  const job = (n, y, t, m, d) => [txt('job_t' + n, 290, y, 480, 22, t, { fontSize:14, fontWeight:'700', textColor:'#0f172a' }), txt('job_m' + n, 290, y + 22, 480, 18, m, { fontSize:12, textColor:'#64748b' }), txt('job_d' + n, 290, y + 44, 480, 70, d, { fontSize:12.5, textColor:'#334155' })];
  const skills = ['Marketing cyfrowy', 'SEO / SEM', 'Analityka (GA4)', 'Copywriting', 'Zarządzanie projektami'];
  const skVals = [92, 85, 78, 88, 80];
  const cv = [
    box('sidebar', 0, 0, 260, 1123, { bgColor:'linear-gradient(180deg, #1e3a8a 0%, #0f172a 100%)' }),
    E('image', 'avatar', 'Zdjęcie profilowe (użyj „Koło (Awatar)”)', 50, 40, 160, 160, 'Zdjęcie', { radius:999, borderWidth:4, borderColor:'#ffffff', bgColor:'#93c5fd', textColor:'#1e3a8a' }),
    hd('cv_name', 24, 216, 212, 56, 'Anna Nowak', { fontSize:26, textColor:side }),
    txt('cv_role', 24, 276, 212, 22, 'Specjalistka ds. marketingu', { fontSize:13, textColor:'#93c5fd' }),
    txt('lbl_contact', 24, 330, 212, 18, 'KONTAKT', { fontSize:11, fontWeight:'700', textColor:'#60a5fa' }),
    txt('cv_mail', 24, 354, 212, 20, 'anna.nowak@example.com', { fontSize:12, textColor:side }),
    txt('cv_phone', 24, 380, 212, 20, '+48 600 123 456', { fontSize:12, textColor:side }),
    txt('cv_city', 24, 406, 212, 20, 'Poznań, Polska', { fontSize:12, textColor:side }),
    txt('cv_www', 24, 432, 212, 20, 'linkedin.com/in/annanowak', { fontSize:12, textColor:side }),
    txt('lbl_skills', 24, 486, 212, 18, 'UMIEJĘTNOŚCI', { fontSize:11, fontWeight:'700', textColor:'#60a5fa' }),
    ...skills.flatMap((s, i) => [txt('sk_l' + i, 24, 512 + i * 46, 212, 18, s, { fontSize:12, textColor:side }), E('progress', 'sk_p' + i, 'Poziom umiejętności', 24, 536 + i * 46, 212, 8, '', { value:skVals[i], bgColor:'#334155', accent:'#60a5fa', radius:4 })]),
    txt('lbl_lang', 24, 760, 212, 18, 'JĘZYKI', { fontSize:11, fontWeight:'700', textColor:'#60a5fa' }),
    txt('lang1', 24, 786, 212, 20, 'Angielski – C1', { fontSize:12, textColor:side }),
    txt('lang2', 24, 812, 212, 20, 'Niemiecki – B1', { fontSize:12, textColor:side }),
    cvH('h_profile', 48, 'Profil'), cvLine('ln_profile', 82),
    txt('cv_profile', 290, 94, 480, 90, 'Marketerka z 7-letnim doświadczeniem w e-commerce i SaaS. Prowadzę kampanie płatne i organiczne, buduję lejki sprzedażowe oraz raporty oparte na danych. Szukam roli, w której połączę strategię z praktycznym działaniem.', { fontSize:12.5 }),
    cvH('h_exp', 206, 'Doświadczenie'), cvLine('ln_exp', 240),
    ...job(1, 254, 'Starsza specjalistka ds. marketingu – Sklep Online S.A.', '2021 – obecnie · Poznań', 'Prowadzenie budżetu 1,2 mln zł rocznie, wzrost sprzedaży z kanałów płatnych o 38%, wdrożenie automatyzacji e-mail.'),
    ...job(2, 392, 'Specjalistka ds. SEO – Agencja Wzrost', '2018 – 2021 · Warszawa', 'Audyty techniczne i contentowe dla 25 klientów, podwojenie ruchu organicznego w serwisach e-commerce.'),
    ...job(3, 530, 'Młodsza specjalistka – Studio Reklamy', '2016 – 2018 · Poznań', 'Obsługa social mediów, przygotowanie newsletterów i raportów miesięcznych.'),
    cvH('h_edu', 668, 'Wykształcenie'), cvLine('ln_edu', 702),
    txt('edu1', 290, 716, 480, 40, 'Magister zarządzania, specjalność marketing – Uniwersytet Ekonomiczny w Poznaniu\n2014 – 2016', { fontSize:12.5 }),
    txt('edu2', 290, 768, 480, 40, 'Licencjat ekonomii – Uniwersytet Ekonomiczny w Poznaniu\n2011 – 2014', { fontSize:12.5 }),
    cvH('h_int', 836, 'Zainteresowania'), cvLine('ln_int', 870),
    txt('cv_int', 290, 884, 480, 50, 'Fotografia podróżnicza, bieganie, planszówki, wolontariat w schronisku.', { fontSize:12.5 }),
    txt('cv_rodo', 290, 1060, 480, 40, 'Wyrażam zgodę na przetwarzanie moich danych osobowych dla potrzeb rekrutacji.', { fontSize:9, textColor:'#94a3b8' })
  ];

  /* ---------- 3. Kalkulator wyceny ---------- */
  const calc = [
    box('hdr', 0, 0, 640, 64, { bgColor:'linear-gradient(90deg, #0ea5e9 0%, #6366f1 100%)' }),
    hd('title', 24, 14, 420, 34, 'Kalkulator wyceny', { fontSize:22, textColor:'#ffffff' }),
    box('card_l', 16, 80, 300, 344, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10 }),
    box('card_r', 332, 80, 292, 344, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10 }),
    lab('l_qty', 32, 96, 'Liczba stanowisk'),
    E('input', 'qty', 'Liczba stanowisk', 32, 118, 268, 34, '5', { inputType:'number' }),
    lab('l_plan', 32, 166, 'Plan (cena za stanowisko / mies.)'),
    E('select', 'plan', 'Wybór planu; wartość = cena', 32, 188, 268, 34, 'Basic=10, Pro=25, Enterprise=60'),
    lab('l_disc', 32, 236, 'Rabat (%)'),
    E('slider', 'disc', 'Rabat 0–50%', 32, 258, 220, 24, '', { value:10, min:0, max:50 }),
    E('formula', 'disc_v', 'Wartość rabatu', 258, 254, 44, 30, '', { formula:'{disc}', precision:0, suffix:'%', fontSize:12, bgColor:'transparent', group:false }),
    E('switch', 'vat_sw', 'Czy doliczyć VAT 23%', 32, 304, 268, 30, 'Doliczyć VAT 23%', { checked:true }),
    txt('hint', 32, 350, 268, 60, 'Zmieniaj wartości w trybie „Podgląd” – wyniki i wykres przeliczają się od razu.', { fontSize:11, textColor:'#94a3b8' }),
    lab('l_net', 348, 96, 'Netto', 100),
    E('formula', 'net', 'Cena netto', 460, 92, 148, 28, '', { formula:'{qty} * {plan} * (1 - {disc} / 100)', suffix:' zł', fontSize:15, textAlign:'right', bgColor:'transparent' }),
    lab('l_vat', 348, 130, 'VAT 23%', 100),
    E('formula', 'vat', 'Kwota VAT', 460, 126, 148, 28, '', { formula:'{net} * 0.23 * {vat_sw}', suffix:' zł', fontSize:15, textAlign:'right', bgColor:'transparent' }),
    E('divider', 'sep', '', 348, 158, 260, 12, '', { bgColor:'#e2e8f0', thickness:1, radius:0 }),
    E('kpi', 'gross', 'Do zapłaty brutto', 348, 176, 260, 84, 'Do zapłaty (brutto)', { kpiValue:'{net} + {vat}', trend:'', suffix:' zł', accent:'#6366f1' }),
    E('chart', 'split', 'Podział netto / VAT', 348, 272, 260, 140, '', { chartType:'donut', data:'Netto: {net}\nVAT: {vat}', fontSize:11, borderWidth:0, accent:'#6366f1' })
  ];

  /* ---------- 4. Dashboard sprzedażowy ---------- */
  const qs = ['Q1', 'Q2', 'Q3', 'Q4'], qv = [120, 180, 90, 210];
  const sum = '{q1} + {q2} + {q3} + {q4}';
  const dash = [
    box('hdr', 0, 0, 760, 56, { bgColor:'#0f172a' }),
    hd('title', 20, 11, 500, 34, 'Sprzedaż – podsumowanie roku', { fontSize:20, textColor:'#ffffff' }),
    box('card_l', 16, 72, 230, 412, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10 }),
    txt('l_head', 32, 84, 200, 20, 'Sprzedaż w kwartałach (tys. zł)', { fontSize:12, fontWeight:'700', textColor:'#0f172a' }),
    ...qs.flatMap((q, i) => [lab('l_' + q, 32, 116 + i * 58, q, 100), E('slider', q.toLowerCase(), 'Sprzedaż ' + q, 32, 138 + i * 58, 150, 24, '', { value:qv[i], min:0, max:300 }), E('formula', 'v_' + q.toLowerCase(), '', 188, 134 + i * 58, 46, 30, '', { formula:'{' + q.toLowerCase() + '}', precision:0, fontSize:12, bgColor:'transparent', group:false })]),
    lab('l_target', 32, 352, 'Cel roczny (tys. zł)'),
    E('input', 'target', 'Cel roczny', 32, 374, 198, 34, '600', { inputType:'number' }),
    txt('hint', 32, 424, 198, 50, 'Przesuń suwaki w trybie „Podgląd” – KPI i wykresy aktualizują się na żywo.', { fontSize:11, textColor:'#94a3b8' }),
    E('kpi', 'k_total', 'Suma roczna', 262, 72, 160, 96, 'Razem', { kpiValue:sum, trend:'8.4', suffix:' tys.', accent:'#2563eb' }),
    E('kpi', 'k_avg', 'Średnia kwartalna', 434, 72, 160, 96, 'Średnia / kwartał', { kpiValue:'(' + sum + ') / 4', trend:'', suffix:' tys.', precision:1, accent:'#10b981' }),
    E('kpi', 'k_goal', 'Realizacja celu', 606, 72, 138, 96, 'Realizacja celu', { kpiValue:'(' + sum + ') / {target} * 100', trend:'', suffix:'%', precision:0, accent:'#f59e0b' }),
    E('chart', 'ch_bar', 'Sprzedaż w kwartałach', 262, 184, 300, 300, '', { chartType:'bar', data:qs.map((q, i) => q + ': {q' + (i + 1) + '}').join('\n'), accent:'#2563eb', radius:10 }),
    E('chart', 'ch_pie', 'Udział kwartałów', 574, 184, 170, 190, '', { chartType:'pie', data:qs.map((q, i) => q + ': {q' + (i + 1) + '}').join('\n'), radius:10, fontSize:10 }),
    E('chart', 'ch_line', 'Trend', 574, 386, 170, 98, '', { chartType:'line', data:qs.map((q, i) => q + ': {q' + (i + 1) + '}').join('\n'), grid:false, radius:10, fontSize:9, accent:'#ec4899' })
  ];

  /* ---------- 5. Grafik urlopów A4 ---------- */
  const rows = [['Pracownik', 'Od', 'Do', 'Dni', 'Uwagi'], ['Anna Nowak', '2026-12-21', '2026-12-31', '9', 'Święta'], ['Piotr Zieliński', '2026-12-28', '2027-01-08', '9', ''], ['Marta Kaczmarek', '2027-01-04', '2027-01-08', '5', 'Urlop na żądanie'], ['Jan Wójcik', '2027-01-11', '2027-01-22', '10', ''], ['Ewa Lewandowska', '2026-12-14', '2026-12-18', '5', 'Zastępstwo: P. Zieliński'], ['Razem', '', '', '=SUM(D2:D6)', 'dni urlopu w okresie']];
  const plan = [
    hd('title', 40, 34, 560, 40, 'Grafik urlopów', { fontSize:28, textColor:'#0f172a' }),
    txt('sub', 40, 78, 560, 22, 'Grudzień 2026 – styczeń 2027 · dział marketingu', { fontSize:13, textColor:'#64748b' }),
    E('divider', 'accent_bar', '', 40, 102, 120, 12, '', { bgColor:'linear-gradient(90deg, #6366f1 0%, #0ea5e9 100%)', thickness:4, radius:2 }),
    E('calendar', 'cal_dec', 'Kalendarz: grudzień 2026', 40, 130, 350, 330, '', { value:'2026-12-21', accent:'#6366f1' }),
    E('calendar', 'cal_jan', 'Kalendarz: styczeń 2027', 404, 130, 350, 330, '', { value:'2027-01-11', accent:'#0ea5e9' }),
    E('table', 'leave_tbl', 'Lista urlopów; „Razem” liczone formułą', 40, 490, 714, 280, '', { rows, colAlign:['left', 'center', 'center', 'center', 'left'], headBg:'linear-gradient(90deg, #1e293b 0%, #334155 100%)', striped:true, fontSize:13, cellPad:9, borderWidth:1 }),
    txt('note', 40, 800, 714, 60, 'Uwaga: wnioski urlopowe należy składać z co najmniej 14-dniowym wyprzedzeniem. Zastępstwa uzgadnia kierownik działu.', { fontSize:11, textColor:'#94a3b8' })
  ];

  const P = (title, w, h, bg, ai) => ({ title, width:w, height:h, bgColor:bg, aiDescription:ai || '' });
  PB.examples = [
    { id:'booking', cat:'Formularze', name:'Rezerwacja wizyty', desc:'Formularz z kalendarzem, listą usług i przełącznikami powiadomień.', panel:P('Rezerwacja wizyty', 640, 440, '#f1f5f9', 'Formularz rezerwacji wizyty. Użytkownik podaje dane kontaktowe, wybiera usługę i priorytet, ustawia opcje powiadomień oraz termin w kalendarzu.'), elements:booking },
    { id:'cv', cat:'CV', name:'Nowoczesne CV A4', desc:'Jedna strona A4: pasek boczny z gradientem, awatar, umiejętności i doświadczenie.', panel:P('CV – Anna Nowak', 794, 1123, '#ffffff', 'Życiorys zawodowy w formacie A4.'), elements:cv },
    { id:'calc', cat:'Kalkulatory', name:'Kalkulator wyceny', desc:'Formuły powiązane z polami: ilość × plan, rabat, VAT i wykres podziału.', panel:P('Kalkulator wyceny', 640, 440, '#f8fafc', 'Kalkulator wyceny: liczy netto, VAT i kwotę brutto na podstawie liczby stanowisk, planu, rabatu i przełącznika VAT.'), elements:calc },
    { id:'dash', cat:'Dashboardy', name:'Dashboard sprzedażowy', desc:'Karty KPI i trzy wykresy sterowane suwakami i polem celu.', panel:P('Dashboard sprzedażowy', 760, 500, '#f1f5f9', 'Dashboard sprzedaży: suwaki kwartałów sterują kartami KPI i wykresami.'), elements:dash },
    { id:'leave', cat:'Arkusze PDF', name:'Grafik urlopów A4', desc:'Dwa kalendarze i tabela z sumą liczoną formułą – gotowe do „PDF”.', panel:P('Grafik urlopów', 794, 1123, '#ffffff', 'Arkusz A4 z grafikiem urlopów zespołu.'), elements:plan }
  ];
  PB.exampleCats = ['Formularze', 'CV', 'Kalkulatory', 'Dashboardy', 'Arkusze PDF'];
})();
