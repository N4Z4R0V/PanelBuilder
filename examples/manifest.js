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

  const G = (a, b, deg) => `linear-gradient(${deg === undefined ? 90 : deg}deg, ${a} 0%, ${b} 100%)`;
  const ico = (id, x, y, s, name, color) => E('icon', id, '', x, y, s, s, '', { iconName:name, fontSize:s, textColor:color });

  /* ---------- 1. Rezerwacja wizyty ---------- */
  const booking = [
    box('header_bg', 0, 0, 640, 68, { bgColor:G('#1e3a8a', '#2563eb') }),
    hd('title_booking', 24, 10, 400, 30, 'Rezerwacja wizyty', { fontSize:22, textColor:'#ffffff' }),
    txt('subtitle', 24, 40, 400, 20, 'Wybierz termin i uzupełnij dane kontaktowe', { fontSize:12, textColor:'#eff6ff' }),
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
    E('date', 'date_visit', 'Wybrana data wizyty', 344, 118, 264, 34, '', { value:'2026-12-18', ariaLabel:'Data wizyty' }),
    E('calendar', 'calendar_visit', 'Kalendarz wyboru terminu', 344, 164, 264, 200, '', { value:'2026-12-18', accent:'#2563eb' }),
    E('button', 'btn_cancel', 'Czyści formularz', 344, 378, 110, 36, 'Anuluj', { bgColor:'#e2e8f0', textColor:'#334155', fontWeight:'600', textAlign:'center', radius:8 }),
    E('button', 'btn_book', 'Waliduje formularz i wysyła rezerwację', 466, 378, 142, 36, 'Zarezerwuj', { bgColor:G('#1e3a8a', '#2563eb'), textColor:'#ffffff', fontWeight:'700', textAlign:'center', radius:8 })
  ];

  /* ---------- 2. Nowoczesne CV A4 ---------- */
  const side = '#ffffff', cvH = (id, y, t) => hd(id, 290, y, 480, 28, t, { fontSize:17, textColor:'#1e3a8a' });
  const cvLine = (id, y) => E('divider', id, '', 290, y - 5, 480, 12, '', { bgColor:G('#1e3a8a', '#93c5fd'), thickness:2 });
  const job = (n, y, t, m, d) => [txt('job_t' + n, 290, y, 480, 24, t, { fontSize:15, fontWeight:'700', textColor:'#0f172a' }), txt('job_m' + n, 290, y + 24, 480, 20, m, { fontSize:12.5, textColor:'#64748b' }), txt('job_d' + n, 290, y + 46, 480, 68, d, { tag:'ul', fontSize:13.5, lineHeight:150 })];
  const skills = ['Marketing cyfrowy', 'SEO / SEM', 'Analityka (GA4)', 'Copywriting', 'Zarządzanie projektami'];
  const skVals = [92, 85, 78, 88, 80];
  const cv = [
    box('sidebar', 0, 0, 260, 1123, { bgColor:'linear-gradient(180deg, #1e3a8a 0%, #0f172a 100%)' }),
    E('image', 'avatar', 'Zdjęcie profilowe (użyj „Koło (Awatar)”)', 50, 40, 160, 160, '', { radius:999, borderWidth:4, borderColor:'#ffffff', bgColor:'#93c5fd', textColor:'#1e3a8a' }),
    hd('cv_name', 24, 216, 212, 56, 'Anna Nowak', { fontSize:26, textColor:side }),
    txt('cv_role', 24, 276, 212, 22, 'Specjalistka ds. marketingu', { fontSize:13, textColor:'#dbeafe' }),
    txt('lbl_contact', 24, 326, 212, 18, 'KONTAKT', { fontSize:12, fontWeight:'700', textColor:'#dbeafe' }),
    ...[['mail', 'mail', 'anna.nowak@example.com'], ['phone', 'phone', '+48 600 123 456'], ['city', 'pin', 'Poznań, Polska'], ['www', 'link', 'linkedin.com/in/annanowak']].flatMap(([k, i, t], n) => [ico('ic_' + k, 24, 354 + n * 28, 16, i, '#dbeafe'), txt('cv_' + k, 48, 352 + n * 28, 200, 20, t, { fontSize:13, textColor:side })]),
    txt('lbl_skills', 24, 488, 212, 18, 'UMIEJĘTNOŚCI', { fontSize:12, fontWeight:'700', textColor:'#dbeafe' }),
    ...skills.flatMap((s, i) => [txt('sk_l' + i, 24, 514 + i * 48, 212, 20, s, { fontSize:13, textColor:side }), E('progress', 'sk_p' + i, 'Poziom umiejętności', 24, 538 + i * 48, 212, 8, '', { value:skVals[i], bgColor:'#334155', accent:'#dbeafe', radius:4 })]),
    txt('lbl_lang', 24, 772, 212, 18, 'JĘZYKI', { fontSize:12, fontWeight:'700', textColor:'#dbeafe' }),
    txt('lang1', 24, 798, 212, 20, 'Angielski – C1', { fontSize:13, textColor:side }),
    txt('lang2', 24, 822, 212, 20, 'Niemiecki – B1', { fontSize:13, textColor:side }),
    txt('lbl_tools', 24, 866, 212, 18, 'NARZĘDZIA', { fontSize:12, fontWeight:'700', textColor:'#dbeafe' }),
    txt('cv_tools', 24, 890, 212, 44, 'Google Ads, Canva\nHubSpot, WordPress', { fontSize:13, lineHeight:160, textColor:side }),
    E('qrcode', 'cv_qr', 'Wizytówka: telefon po zeskanowaniu zapisze kontakt', 70, 958, 120, 120, '', { qrKind:'vcard', qrName:'Anna Nowak', qrPhone:'+48 600 123 456', qrMail:'anna.nowak@example.com', codeColor:'#0f172a', radius:10 }),
    txt('cv_qr_t', 24, 1084, 212, 20, 'Zeskanuj, aby zapisać kontakt', { fontSize:11, textColor:'#dbeafe', textAlign:'center' }),
    cvH('h_profile', 40, 'Profil'), cvLine('ln_profile', 74),
    txt('cv_profile', 290, 84, 480, 96, 'Marketerka z 7-letnim doświadczeniem w e-commerce i SaaS. Prowadzę kampanie płatne i organiczne, buduję lejki sprzedażowe oraz raporty oparte na danych. Szukam roli, w której połączę strategię z praktycznym działaniem.', { fontSize:13.5, lineHeight:155 }),
    cvH('h_exp', 200, 'Doświadczenie'), cvLine('ln_exp', 234),
    ...job(1, 246, 'Starsza specjalistka ds. marketingu – Sklep Online S.A.', '2021 – obecnie · Poznań', 'Prowadzenie budżetu reklamowego 1,2 mln zł rocznie\nWzrost sprzedaży z kanałów płatnych o 38%\nWdrożenie automatyzacji e-mail'),
    ...job(2, 378, 'Specjalistka ds. SEO – Agencja Wzrost', '2018 – 2021 · Warszawa', 'Audyty techniczne i contentowe dla 25 klientów\nPodwojenie ruchu organicznego w serwisach e-commerce\nOpieka nad blogiem firmowym i planem publikacji'),
    ...job(3, 510, 'Młodsza specjalistka – Studio Reklamy', '2016 – 2018 · Poznań', 'Obsługa mediów społecznościowych\nPrzygotowanie newsletterów i raportów miesięcznych\nWspółpraca z grafikami i drukarnią'),
    cvH('h_edu', 644, 'Wykształcenie'), cvLine('ln_edu', 678),
    txt('edu1', 290, 688, 480, 62, 'Magister zarządzania, specjalność marketing – Uniwersytet Ekonomiczny w Poznaniu\n2014 – 2016', { fontSize:13.5 }),
    txt('edu2', 290, 754, 480, 44, 'Licencjat ekonomii – Uniwersytet Ekonomiczny w Poznaniu\n2011 – 2014', { fontSize:13.5 }),
    cvH('h_cert', 818, 'Kursy i certyfikaty'), cvLine('ln_cert', 852),
    txt('cv_cert', 290, 862, 480, 48, 'Google Ads – certyfikat z reklamy w wyszukiwarce, 2024\nAnalityka internetowa – kurs zaawansowany, 2023', { tag:'ul', fontSize:13.5, lineHeight:150 }),
    cvH('h_int', 930, 'Zainteresowania'), cvLine('ln_int', 964),
    txt('cv_int', 290, 974, 480, 46, 'Fotografia podróżnicza, bieganie, planszówki, wolontariat w schronisku.', { fontSize:13.5 }),
    txt('cv_rodo', 290, 1062, 480, 34, 'Wyrażam zgodę na przetwarzanie moich danych osobowych dla potrzeb rekrutacji.', { fontSize:11, textColor:'#64748b' })
  ];

  /* ---------- 3. Kalkulator wyceny ---------- */
  const calc = [
    box('hdr', 0, 0, 640, 64, { bgColor:'linear-gradient(90deg, #0284c7 0%, #6366f1 100%)' }),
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
    txt('hint', 32, 350, 268, 60, 'Zmieniaj wartości w trybie „Podgląd” – wyniki i wykres przeliczają się od razu.', { fontSize:11, textColor:'#64748b' }),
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
    box('hdr', 0, 0, 760, 56, { bgColor:G('#0f172a', '#1d4ed8') }),
    hd('title', 20, 11, 500, 34, 'Sprzedaż – podsumowanie roku', { fontSize:20, textColor:'#ffffff' }),
    box('card_l', 16, 72, 230, 412, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10 }),
    txt('l_head', 32, 84, 200, 20, 'Sprzedaż w kwartałach (tys. zł)', { fontSize:12, fontWeight:'700', textColor:'#0f172a' }),
    ...qs.flatMap((q, i) => [lab('l_' + q, 32, 116 + i * 58, q, 100), E('slider', q.toLowerCase(), 'Sprzedaż ' + q, 32, 138 + i * 58, 150, 24, '', { value:qv[i], min:0, max:300 }), E('formula', 'v_' + q.toLowerCase(), '', 188, 134 + i * 58, 46, 30, '', { formula:'{' + q.toLowerCase() + '}', precision:0, suffix:'', fontSize:12, bgColor:'transparent', group:false })]),
    lab('l_target', 32, 352, 'Cel roczny (tys. zł)'),
    E('input', 'target', 'Cel roczny', 32, 374, 198, 34, '600', { inputType:'number' }),
    txt('hint', 32, 424, 198, 50, 'Przesuń suwaki w trybie „Podgląd” – KPI i wykresy aktualizują się na żywo.', { fontSize:11, textColor:'#64748b' }),
    E('kpi', 'k_total', 'Suma roczna', 262, 72, 160, 96, 'Razem', { kpiValue:sum, trend:'8.4', suffix:' tys.', accent:'#2563eb' }),
    E('kpi', 'k_avg', 'Średnia kwartalna', 434, 72, 160, 96, 'Średnia / kwartał', { kpiValue:'(' + sum + ') / 4', trend:'', suffix:' tys.', precision:1, accent:'#10b981' }),
    E('kpi', 'k_goal', 'Realizacja celu', 606, 72, 138, 96, 'Realizacja celu', { kpiValue:'(' + sum + ') / {target} * 100', trend:'', suffix:'%', precision:0, accent:'#f59e0b' }),
    E('chart', 'ch_bar', 'Sprzedaż w kwartałach', 262, 184, 300, 300, '', { chartType:'bar', data:qs.map((q, i) => q + ': {q' + (i + 1) + '}').join('\n'), accent:'#2563eb', radius:10 }),
    E('chart', 'ch_pie', 'Udział kwartałów', 574, 184, 170, 190, '', { chartType:'pie', data:qs.map((q, i) => q + ': {q' + (i + 1) + '}').join('\n'), radius:10, fontSize:10 }),
    E('chart', 'ch_line', 'Trend', 574, 386, 170, 98, '', { chartType:'line', data:qs.map((q, i) => q + ': {q' + (i + 1) + '}').join('\n'), grid:false, radius:10, fontSize:9, accent:'#ec4899' })
  ];

  /* ---------- 5. Grafik urlopów A4 ---------- */
  const rows = [['Pracownik', 'Od', 'Do', 'Dni', 'Uwagi'], ['Anna Nowak', '2026-12-21', '2026-12-31', '9', 'Święta'], ['Piotr Zieliński', '2026-12-28', '2027-01-08', '9', ''], ['Marta Kaczmarek', '2027-01-04', '2027-01-08', '5', 'Urlop na żądanie'], ['Jan Wójcik', '2027-01-11', '2027-01-22', '10', ''], ['Ewa Lewandowska', '2026-12-14', '2026-12-18', '5', 'Zastępstwo: P. Zieliński'], ['Razem', '', '', '=SUM(D2:D6)', 'dni urlopu w okresie']];
  const brows = [['Pracownik', 'Przysługuje', 'Wykorzystane', 'Zaplanowane', 'Pozostało'], ['Anna Nowak', '26', '14', '9', '=B2-C2-D2'], ['Piotr Zieliński', '26', '11', '9', '=B3-C3-D3'], ['Marta Kaczmarek', '20', '12', '5', '=B4-C4-D4'], ['Jan Wójcik', '26', '10', '10', '=B5-C5-D5'], ['Ewa Lewandowska', '26', '17', '5', '=B6-C6-D6']];
  const plan = [
    hd('title', 40, 34, 560, 40, 'Grafik urlopów', { fontSize:28, textColor:'#0f172a' }),
    txt('sub', 40, 78, 560, 22, 'Grudzień 2026 – styczeń 2027 · dział marketingu', { fontSize:13, textColor:'#64748b' }),
    E('divider', 'accent_bar', '', 40, 102, 120, 12, '', { bgColor:'linear-gradient(90deg, #6366f1 0%, #0ea5e9 100%)', thickness:4, radius:2 }),
    E('calendar', 'cal_dec', 'Kalendarz: grudzień 2026', 40, 130, 350, 330, '', { value:'2026-12-21', accent:'#6366f1' }),
    E('calendar', 'cal_jan', 'Kalendarz: styczeń 2027', 404, 130, 350, 330, '', { value:'2027-01-11', accent:'#0ea5e9' }),
    E('table', 'leave_tbl', 'Lista urlopów; „Razem” liczone formułą', 40, 480, 714, 280, '', { rows, colW:[160, 110, 110, 90, 244], colAlign:['left', 'center', 'center', 'center', 'left'], headBg:G('#334155', '#1e293b', 180), striped:true, fontSize:13, cellPad:9, borderWidth:1 }),
    hd('h_bal', 40, 782, 714, 26, 'Stan urlopów 2026', { fontSize:17, textColor:'#0f172a' }),
    E('table', 'balance_tbl', 'Pozostałe dni urlopu liczone formułą', 40, 816, 714, 222, '', { rows:brows, colW:[214, 125, 125, 125, 125], colAlign:['left', 'center', 'center', 'center', 'center'], headBg:G('#334155', '#1e293b', 180), striped:true, fontSize:13, cellPad:8, borderWidth:1 }),
    txt('note', 40, 1052, 714, 40, 'Uwaga: wnioski urlopowe należy składać z co najmniej 14-dniowym wyprzedzeniem. Zastępstwa uzgadnia kierownik działu.', { fontSize:12, textColor:'#64748b' })
  ];

  /* ---------- 6. Formularz kontaktowy ---------- */
  const contact = [
    box('hdr', 0, 0, 560, 72, { bgColor:G('#0f766e', '#0e7490') }),
    hd('title', 24, 12, 400, 32, 'Skontaktuj się z nami', { fontSize:22, textColor:'#ffffff' }),
    txt('sub', 24, 44, 460, 20, 'Odpowiemy w ciągu jednego dnia roboczego', { fontSize:12, textColor:'#ccfbf1' }),
    box('card', 16, 88, 528, 396, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10, boxShadow:true }),
    lab('l_name', 36, 102, 'Imię i nazwisko', 240),
    E('input', 'name', 'Imię i nazwisko nadawcy', 36, 124, 238, 34, '', { placeholder:'Jan Kowalski' }),
    lab('l_mail', 290, 102, 'E-mail', 240),
    E('input', 'email', 'Adres e-mail do odpowiedzi', 290, 124, 238, 34, '', { placeholder:'jan@example.com', inputType:'email' }),
    lab('l_topic', 36, 170, 'Temat', 240),
    E('select', 'topic', 'Temat wiadomości', 36, 192, 238, 34, 'Pytanie o ofertę, Wsparcie techniczne, Współpraca, Inne'),
    lab('l_phone', 290, 170, 'Telefon (opcjonalnie)', 240),
    E('input', 'phone', 'Telefon', 290, 192, 238, 34, '', { placeholder:'+48 600 000 000', inputType:'tel' }),
    lab('l_msg', 36, 238, 'Wiadomość', 490),
    E('textarea', 'message', 'Treść wiadomości', 36, 260, 492, 120, '', { placeholder:'Opisz, w czym możemy pomóc…' }),
    E('checkbox', 'consent', 'Zgoda na kontakt', 36, 394, 492, 28, 'Wyrażam zgodę na kontakt w sprawie mojego zapytania', { checked:false, fontSize:12 }),
    E('button', 'send', 'Wyślij wiadomość', 36, 432, 150, 38, 'Wyślij wiadomość', { bgColor:G('#0f766e', '#0e7490') }),
    txt('priv', 200, 440, 330, 24, 'Twoje dane wykorzystamy wyłącznie do odpowiedzi.', { fontSize:11, textColor:'#64748b' })
  ];

  /* ---------- 7. Ankieta satysfakcji ---------- */
  const survey = [
    box('hdr', 0, 0, 560, 64, { bgColor:G('#7c3aed', '#be185d') }),
    hd('title', 24, 14, 480, 34, 'Jak oceniasz naszą obsługę?', { fontSize:21, textColor:'#ffffff' }),
    box('card', 16, 80, 528, 456, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10, boxShadow:true }),
    lab('l_rate', 36, 96, 'Ogólna ocena', 400),
    E('rating', 'rate', 'Ocena ogólna 1–5', 36, 120, 200, 36, '', { ariaLabel:'Ogólna ocena', value:4, max:5, accent:'#f59e0b' }),
    E('formula', 'rate_v', 'Ocena liczbowa', 250, 122, 120, 32, '', { formula:'{rate}', precision:0, suffix:' / 5', fontSize:15, bgColor:'transparent', group:false }),
    lab('l_how', 36, 172, 'Jak się o nas dowiedziałeś(-aś)?', 400),
    E('radiogroup', 'source', 'Źródło informacji', 36, 196, 240, 92, '', { label:'Polecenie znajomych, Wyszukiwarka, Media społecznościowe', value:'1' }),
    lab('l_like', 300, 172, 'Co Ci się podobało? (wiele odpowiedzi)', 230),
    E('checklist', 'liked', 'Elementy, które się podobały', 300, 196, 230, 92, '', { label:'Szybkość, Cena, Jakość, Kontakt', value:'1,3' }),
    lab('l_nps', 36, 304, 'Czy polecisz nas innym? (0–10)', 400),
    E('slider', 'nps', 'Skala 0–10', 36, 328, 400, 24, '', { value:8, min:0, max:10 }),
    E('formula', 'nps_v', 'Wartość skali', 450, 324, 70, 30, '', { formula:'{nps}', precision:0, suffix:'', fontSize:15, bgColor:'transparent', group:false, textAlign:'right' }),
    E('formula', 'nps_t', 'Komentarz do oceny', 36, 364, 484, 30, '', { formula:'if({nps}>=9;"Dziękujemy – jesteś naszym ambasadorem!";if({nps}>=7;"Dziękujemy za dobrą ocenę.";"Przykro nam – napisz, co poprawić."))', fontSize:13, bgColor:'transparent', group:false, textColor:'#6d28d9' }),
    lab('l_cmt', 36, 404, 'Uwagi', 400),
    E('textarea', 'comment', 'Dodatkowe uwagi', 36, 426, 484, 56, '', { placeholder:'Twoja opinia…' }),
    E('button', 'send', 'Wyślij ankietę', 36, 490, 150, 36, 'Wyślij ankietę', { bgColor:G('#7c3aed', '#be185d') })
  ];

  /* ---------- 8. Cennik ---------- */
  const tier = (key, x, name, price, feats, color, hot) => [
    box('card_' + key, x, 84, 232, 340, { bgColor:'#ffffff', borderWidth:hot ? 2 : 1, borderColor:hot ? G(color, '#db2777', 135) : '#e2e8f0', radius:12, ...(hot ? { glow:true, glowC:G(color, '#db2777', 135), glowB:18, glowA:45 } : { boxShadow:true }) }),
    E('text', 'name_' + key, '', x + 20, 102, 192, 24, name, { fontSize:15, fontWeight:'700', textColor:color }),
    E('text', 'price_' + key, '', x + 20, 130, 192, 44, price, { fontSize:32, fontWeight:'700', textColor:'#0f172a' }),
    txt('per_' + key, x + 20, 176, 192, 20, 'za stanowisko / miesiąc', { fontSize:11, textColor:'#64748b' }),
    E('divider', 'sep_' + key, '', x + 20, 204, 192, 10, '', { bgColor:'#e2e8f0', thickness:1, radius:0 }),
    txt('feat_' + key, x + 20, 220, 192, 120, feats, { fontSize:13, textColor:'#334155', lineHeight:180 }),
    E('button', 'btn_' + key, 'Wybierz plan ' + name, x + 20, 366, 192, 40, 'Wybierz ' + name, { bgColor:hot ? G(color, '#db2777') : '#334155' })
  ];
  const pricing = [
    hd('title', 184, 14, 408, 36, 'Wybierz plan dla swojego zespołu', { fontSize:24, textAlign:'center', textColor:G('#4f46e5', '#db2777') }),
    ...tier('a', 24, 'Basic', '29 zł', '✓ do 5 użytkowników\n✓ 10 GB miejsca\n✓ wsparcie e-mail', '#0369a1', false),
    ...tier('b', 272, 'Pro', '79 zł', '✓ do 25 użytkowników\n✓ 100 GB miejsca\n✓ wsparcie priorytetowe', '#4f46e5', true),
    ...tier('c', 520, 'Business', '199 zł', '✓ bez limitu użytkowników\n✓ 1 TB miejsca\n✓ opiekun konta', '#0f766e', false),
    E('badge', 'hot', 'Wyróżnienie planu', 338, 72, 100, 24, 'Polecany', { bgColor:G('#4f46e5', '#db2777'), textColor:'#ffffff', radius:12 })
  ];

  /* ---------- 9. Karta produktu ---------- */
  const product = [
    box('card', 0, 0, 360, 470, { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:14, boxShadow:true }),
    E('image', 'photo', 'Zdjęcie produktu (wstaw własne)', 12, 12, 336, 190, '', { radius:10 }),
    E('badge', 'tag', 'Etykieta promocji', 24, 24, 70, 24, '-20%', { bgColor:G('#dc2626', '#be123c'), textColor:'#ffffff', radius:12 }),
    hd('name', 20, 216, 320, 30, 'Słuchawki bezprzewodowe', { fontSize:19 }),
    E('rating', 'stars', 'Ocena produktu', 20, 250, 120, 22, '', { ariaLabel:'Ocena produktu', value:4, max:5, accent:'#f59e0b' }),
    txt('reviews', 146, 251, 160, 20, '4,0 (128 opinii)', { fontSize:12, textColor:'#64748b' }),
    lab('l_color', 20, 284, 'Kolor', 160),
    E('radiogroup', 'color', 'Wariant kolorystyczny', 20, 306, 320, 28, '', { label:'Czarny, Biały, Niebieski', value:'1', horizontal:true, fontSize:13 }),
    lab('l_qty', 20, 344, 'Ilość', 100),
    E('input', 'qty', 'Liczba sztuk', 20, 366, 90, 34, '1', { inputType:'number' }),
    E('formula', 'price', 'Cena do zapłaty', 130, 362, 210, 42, '', { formula:'{qty} * 239', suffix:' zł', fontSize:24, fontWeight:'700', textAlign:'right', bgColor:'transparent', textColor:'#0f172a' }),
    E('button', 'buy', 'Dodaj do koszyka', 20, 418, 320, 40, 'Dodaj do koszyka', { bgColor:G('#2563eb', '#7c3aed') })
  ];

  /* ---------- 10. Faktura / wycena A4 ---------- */
  const irows = [['Lp.', 'Opis usługi', 'Ilość', 'Cena netto', 'Wartość netto'],
    ['1', 'Projekt graficzny panelu', '1', '1200', '=C2*D2'],
    ['2', 'Wdrożenie i konfiguracja', '8', '150', '=C3*D3'],
    ['3', 'Szkolenie zespołu', '2', '400', '=C4*D4'],
    ['4', 'Integracja z systemem sprzedaży', '4', '180', '=C5*D5'],
    ['5', 'Opieka techniczna (miesiące)', '3', '300', '=C6*D6'],
    ['', 'Razem netto', '', '', '=SUM(E2:E6)']];
  const invoice = [
    box('top', 0, 0, 794, 10, { bgColor:G('#0f172a', '#2563eb') }),
    hd('title', 40, 36, 400, 44, 'Faktura / wycena', { fontSize:32 }),
    txt('nr', 40, 84, 300, 22, 'Nr dokumentu: 2026/12/001', { fontSize:13, textColor:'#64748b' }),
    txt('date', 534, 44, 220, 22, 'Data wystawienia: 12.12.2026', { fontSize:13, textColor:'#64748b', textAlign:'right' }),
    txt('due', 534, 68, 220, 22, 'Termin płatności: 26.12.2026', { fontSize:13, textColor:'#64748b', textAlign:'right' }),
    box('seller', 40, 130, 340, 110, { bgColor:'#f8fafc', borderWidth:1, borderColor:'#e2e8f0', radius:8 }),
    E('text', 'seller_t', '', 56, 142, 310, 92, 'Sprzedawca\nFirma Przykładowa Sp. z o.o.\nul. Główna 1, 00-001 Warszawa\nNIP 000-000-00-00', { fontSize:13, textColor:'#334155', lineHeight:160 }),
    box('buyer', 414, 130, 340, 110, { bgColor:'#f8fafc', borderWidth:1, borderColor:'#e2e8f0', radius:8 }),
    E('text', 'buyer_t', '', 430, 142, 310, 92, 'Nabywca\nKlient Testowy S.A.\nul. Polna 5, 60-001 Poznań\nNIP 111-111-11-11', { fontSize:13, textColor:'#334155', lineHeight:160 }),
    E('table', 'items', 'Pozycje faktury; wartości liczone formułą', 40, 270, 714, 300, '', { rows:irows, colW:[60, 324, 80, 120, 130], colAlign:['center', 'left', 'center', 'right', 'right'], headBg:G('#334155', '#0f172a', 180), cells:{ ...Object.fromEntries([1, 2, 3, 4, 5].flatMap(n => [[n + ',3', { nf:'cur,2,1,PLN' }], [n + ',4', { nf:'cur,2,1,PLN' }]])), '6,1':{ b:true }, '6,4':{ b:true, nf:'cur,2,1,PLN' } }, striped:true, fontSize:13, cellPad:9, borderWidth:1 }),
    E('qrcode', 'qr', 'Adres faktury online – wpisz własny', 40, 610, 150, 150, '', { qrText:'https://example.com/faktura/2026-12-001', codeColor:'#0f172a' }),
    txt('qr_t', 206, 610, 200, 150, 'Zeskanuj kod, aby otworzyć dokument w telefonie.', { fontSize:13, textColor:'#64748b', lineHeight:150 }),
    lab('l_vat', 440, 610, 'Stawka VAT', 120),
    E('select', 'vat', 'Stawka VAT; wartość = procent', 560, 604, 194, 34, '23%=23, 8%=8, 0%=0'),
    E('formula', 'vat_v', 'Kwota VAT', 560, 648, 194, 30, '', { formula:'{net} * {vat} / 100', suffix:' zł', fontSize:14, textAlign:'right', bgColor:'transparent' }),
    lab('l_vv', 440, 653, 'Kwota VAT', 120),
    E('formula', 'net', 'Suma netto', 560, 686, 194, 30, '', { formula:'1200 + 8 * 150 + 2 * 400 + 4 * 180 + 3 * 300', suffix:' zł', fontSize:14, textAlign:'right', bgColor:'transparent' }),
    lab('l_nn', 440, 691, 'Netto', 120),
    E('kpi', 'gross', 'Do zapłaty brutto', 440, 732, 314, 96, 'Do zapłaty (brutto)', { kpiValue:'{net} + {vat_v}', trend:'', precision:2, suffix:' zł', accent:'#0f172a' }),
    box('bank', 40, 860, 340, 118, { bgColor:'#f8fafc', borderWidth:1, borderColor:'#e2e8f0', radius:8 }),
    txt('bank_t', 56, 872, 310, 94, 'Dane do przelewu\nBank Przykładowy S.A.\n00 0000 0000 0000 0000 0000 0000\nTytuł: faktura 2026/12/001', { lineHeight:160 }),
    box('notes', 414, 860, 340, 118, { bgColor:'#f8fafc', borderWidth:1, borderColor:'#e2e8f0', radius:8 }),
    txt('notes_t', 430, 872, 310, 94, 'Uwagi\nGwarancja na wykonane prace: 12 miesięcy.\nPrace rozliczono na podstawie protokołu odbioru.', { lineHeight:160 }),
    E('divider', 'sig1', '', 40, 1035, 260, 12, '', { bgColor:'#94a3b8', thickness:1 }), txt('s1', 40, 1048, 260, 20, 'Podpis wystawcy', { fontSize:11, textColor:'#64748b' }),
    E('divider', 'sig2', '', 494, 1035, 260, 12, '', { bgColor:'#94a3b8', thickness:1 }), txt('s2', 494, 1048, 260, 20, 'Podpis odbiorcy', { fontSize:11, textColor:'#64748b' }),
    txt('foot', 40, 1084, 714, 20, 'Dziękujemy za współpracę.', { fontSize:12, textColor:'#64748b', textAlign:'center' })
  ];
  const P = (title, w, h, bg, ai) => ({ title, width:w, height:h, bgColor:bg, aiDescription:ai || '' });
  PB.examples = [
    { id:'booking', cat:'Formularze', name:'Rezerwacja wizyty', desc:'Formularz z kalendarzem, listą usług i przełącznikami powiadomień.', panel:P('Rezerwacja wizyty', 640, 440, '#f1f5f9', 'Formularz rezerwacji wizyty. Użytkownik podaje dane kontaktowe, wybiera usługę i priorytet, ustawia opcje powiadomień oraz termin w kalendarzu.'), elements:booking },
    { id:'cv', cat:'CV', name:'Nowoczesne CV A4', desc:'Jedna strona A4: pasek boczny z gradientem, awatar, umiejętności i doświadczenie.', panel:P('CV – Anna Nowak', 794, 1123, '#ffffff', 'Życiorys zawodowy w formacie A4.'), elements:cv },
    { id:'calc', cat:'Kalkulatory', name:'Kalkulator wyceny', desc:'Formuły powiązane z polami: ilość × plan, rabat, VAT i wykres podziału.', panel:P('Kalkulator wyceny', 640, 440, '#f8fafc', 'Kalkulator wyceny: liczy netto, VAT i kwotę brutto na podstawie liczby stanowisk, planu, rabatu i przełącznika VAT.'), elements:calc },
    { id:'dash', cat:'Dashboardy', name:'Dashboard sprzedażowy', desc:'Karty KPI i trzy wykresy sterowane suwakami i polem celu.', panel:P('Dashboard sprzedażowy', 760, 500, '#f1f5f9', 'Dashboard sprzedaży: suwaki kwartałów sterują kartami KPI i wykresami.'), elements:dash },
    { id:'leave', cat:'Arkusze PDF', name:'Grafik urlopów A4', desc:'Dwa kalendarze i tabela z sumą liczoną formułą – gotowe do „PDF”.', panel:P('Grafik urlopów', 794, 1123, '#ffffff', 'Arkusz A4 z grafikiem urlopów zespołu.'), elements:plan },
    { id:'contact', cat:'Formularze', name:'Formularz kontaktowy', desc:'Dane nadawcy, temat, wiadomość, zgoda i przycisk wysyłki.', panel:P('Formularz kontaktowy', 560, 500, '#f1f5f9', 'Formularz kontaktowy z polami imienia, e-maila, tematu i wiadomości.'), elements:contact },
    { id:'survey', cat:'Formularze', name:'Ankieta satysfakcji', desc:'Ocena gwiazdkami, grupa opcji, lista pól, skala 0–10 i komentarz zależny od wyniku.', panel:P('Ankieta satysfakcji', 560, 552, '#f5f3ff', 'Ankieta z oceną gwiazdkami, wyborem źródła i skalą polecenia.'), elements:survey },
    { id:'pricing', cat:'Cenniki i produkty', name:'Cennik – trzy plany', desc:'Trzy karty planów z cechami i wyróżnionym planem Pro.', panel:P('Cennik', 768, 450, '#f8fafc', 'Cennik z trzema planami: Basic, Pro i Business.'), elements:pricing },
    { id:'product', cat:'Cenniki i produkty', name:'Karta produktu', desc:'Zdjęcie, ocena, wybór wariantu, ilość i cena liczona na żywo.', panel:P('Karta produktu', 360, 470, '#f1f5f9', 'Karta produktu ze zdjęciem, oceną, wariantem i ceną zależną od ilości.'), elements:product },
    { id:'invoice', cat:'Arkusze PDF', name:'Faktura / wycena A4', desc:'Dane stron, tabela pozycji z formułami, stawka VAT i kwota brutto – gotowe do „PDF”.', panel:P('Faktura / wycena', 794, 1123, '#ffffff', 'Arkusz A4: faktura lub wycena z tabelą pozycji i podsumowaniem.'), elements:invoice }
  ];
  PB.exampleCats = ['Formularze', 'Cenniki i produkty', 'CV', 'Kalkulatory', 'Dashboardy', 'Arkusze PDF'];
})();
