'use strict';

/* =====================================================================
   IKONY (jednolity zestaw SVG, obrys 1.8)
   ===================================================================== */
const ICON = {
  heading:'<path d="M6 4v16M18 4v16M6 12h12"/>',
  text:'<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',
  button:'<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M8 12h8"/>',
  input:'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10v4"/>',
  textarea:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6"/>',
  select:'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m14 11 2 2 2-2"/>',
  checkbox:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  radio:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
  switch:'<rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="16" cy="12" r="2.5" fill="currentColor"/>',
  slider:'<path d="M3 12h18"/><circle cx="14" cy="12" r="3" fill="currentColor"/>',
  progress:'<rect x="3" y="9" width="18" height="6" rx="3"/><rect x="5" y="11" width="7" height="2" rx="1" fill="currentColor"/>',
  icon:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m21 16-5-5-8 8"/>',
  box:'<rect x="3" y="4" width="18" height="16" rx="2" stroke-dasharray="3 2.5"/>',
  divider:'<path d="M3 12h18"/>',
  undo:'<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo:'<path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"/>',
  grid:'<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>',
  guides:'<path d="M12 3v18M3 12h18" stroke-dasharray="3 2.5"/>',
  dim:'<path d="M4 5v14M20 5v14M5 12h14M5 12l3-2.2M5 12l3 2.2M19 12l-3-2.2M19 12l-3 2.2"/>',
  dimang:'<path d="M4 20 20 20M4 20 17 7M9 20a5 5 0 0 0-1.5-3.5"/>',
  dimrad:'<circle cx="12" cy="12" r="8"/><path d="M12 12 18 6.5M16 6.5h2v2"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 7.5A17 17 0 0 0 2 12s4 7 10 7a9.7 9.7 0 0 0 4-.9"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  download:'<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
  upload:'<path d="M12 16V5m0 0-4 4m4-4 4 4M5 20h14"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  moon:'<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
  sparkles:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  play:'<path d="M7 4v16l13-8z"/>',
  pencil:'<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
  bold:'<path d="M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z"/>',
  italic:'<path d="M10 4h8M6 20h8M15 4 9 20"/>',
  underline:'<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>',
  upper:'<path d="M2 18 7 6l5 12M4 14h6M15 18v-6a2.5 2.5 0 0 1 5 0v6M15 15h5"/>',
  taL:'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  taC:'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  taR:'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  aL:'<path d="M4 3v18"/><rect x="7" y="6" width="12" height="4"/><rect x="7" y="14" width="7" height="4"/>',
  aC:'<path d="M12 3v18"/><rect x="5" y="6" width="14" height="4"/><rect x="8" y="14" width="8" height="4"/>',
  aR:'<path d="M20 3v18"/><rect x="5" y="6" width="12" height="4"/><rect x="10" y="14" width="7" height="4"/>',
  aT:'<path d="M3 4h18"/><rect x="6" y="7" width="4" height="12"/><rect x="14" y="7" width="4" height="7"/>',
  aM:'<path d="M3 12h18"/><rect x="6" y="5" width="4" height="14"/><rect x="14" y="8" width="4" height="8"/>',
  aB:'<path d="M3 20h18"/><rect x="6" y="5" width="4" height="12"/><rect x="14" y="10" width="4" height="7"/>',
  dH:'<path d="M4 3v18M20 3v18"/><rect x="9" y="7" width="6" height="10"/>',
  dV:'<path d="M3 4h18M3 20h18"/><rect x="7" y="9" width="10" height="6"/>',
  front:'<path d="M12 19V5m0 0-5 5m5-5 5 5"/>',
  back:'<path d="M12 5v14m0 0-5-5m5 5 5-5"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  fit:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  file:'<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
  table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.500h18M3 14.500h18M9 9.500V20M15 9.500V20"/><path d="M3 4h18v5.500H3z" fill="currentColor" fill-opacity=".25"/>',
  html:'<path d="M4 3h16l-1.500 16L12 21l-6.500-2z"/><path d="M8 7h8l-.5 6-3.500 1.500L8.500 13"/>',
  date:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  calendar:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2.5v3M16 2.5v3M7.5 13h1M11.5 13h1M15.5 13h1M7.5 17h1M11.5 17h1"/>',
  rsel:'<rect x="4" y="5" width="16" height="14" rx="1" stroke-dasharray="3 2.5"/>',
  fill:'<path d="m5 12 7-7 7 7-6 6a2 2 0 0 1-2.8 0z"/><path d="M5 12h14M20.5 15c1 1.4 1.5 2.4 1.5 3.2a1.5 1.5 0 0 1-3 0c0-.8.5-1.800 1.500-3.200z"/>',
  pick:'<path d="m15 5 4 4M17.500 3.500a2 2 0 0 1 3 3L18 9l-4-4zM14 8 5 17v3h3l9-9"/>',
  lasso:'<path d="M12 4C7 4 3.5 6.2 3.5 9s3.5 5 8.5 5 8.5-2.2 8.5-5S17 4 12 4z" stroke-dasharray="3 2.5"/><path d="M8.5 13.5c-1.5 2.5-.5 5 2 6 1.8.7 3-.3 3-1.8"/>',
  paste:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
  cut:'<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5 20 17M8 16.5 20 7"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  cursor:'<path d="M5 3l14 7-6 2-2 6z"/>',
  arrow:'<path d="M5 19 19 5M9 5h10v10"/>',
  line:'<path d="M5 19 19 5"/>',
  shape:'<rect x="4" y="6" width="16" height="12" rx="2"/>',
  ellipse:'<ellipse cx="12" cy="12" rx="9" ry="6.5"/>',
  highlight:'<path d="m4 20 3-1 11-11-2-2L5 17zM14 6l4 4M4 21h16"/>',
  callout:'<path d="M4 5h16v10h-8l-4 4v-4H4z"/>',
  step:'<circle cx="12" cy="12" r="9"/><path d="M10 9.5l2-1.5v8"/>',
  pen:'<path d="M3 17c3-8 5-8 6-3s3 4 5-1 4-4 7-2"/>',
  elbow:'<path d="M4 18h8V6h8"/>',
  history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  scurve:'<path d="M4 18c8 0 8-12 16-12"/>',
  poly:'<path d="M4 18 9 7l6 9 5-10"/>',
  spline:'<path d="M3 17C6 5 10 5 12 12s6 7 9-6"/><circle cx="3" cy="17" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="21" cy="6" r="1.3"/>',
  blur:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9h16M4 14h16M9 4v16M14 4v16" stroke-dasharray="1.5 2"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  pin:'<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>',
  crop:'<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>',
  screen:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M7 8v3M7 8h3M17 12V9M17 12h-3"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M10 2h4"/>',
  logo:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>'
};
/* Biblioteka ikon dla elementu „Ikona” (własny zestaw w stylu Lucide; null = ikona z zestawu interfejsu) */
const ICONLIB = [
  ['home','Dom','<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'],
  ['user','Użytkownik','<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'],
  ['users','Użytkownicy','<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2.5.7 4 2.5 4 5"/>'],
  ['settings','Ustawienia','<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.800 1.800M17.200 17.200 19 19M19 5l-1.800 1.800M6.800 17.200 5 19"/>'],
  ['search','Szukaj','<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'],
  ['bell','Dzwonek','<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7z"/><path d="M10 20a2 2 0 0 0 4 0"/>'],
  ['mail','E-mail','<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'],
  ['phone','Telefon','<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'],
  ['message','Wiadomość','<path d="M4 5h16v11H9l-5 4z"/>'],
  ['send','Wyślij','<path d="M21 3 3 10l7 3 3 7z"/><path d="m21 3-11 10"/>'],
  ['check','Ptaszek','<path d="m4 12 5 5L20 6"/>'],
  ['checkcircle','Ptaszek w kole','<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'],
  ['xcircle','Błąd','<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>'],
  ['info','Informacja','<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'],
  ['alert','Ostrzeżenie','<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>'],
  ['help','Pomoc','<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 .9-1 1.700M12 17h.01"/>'],
  ['star','Gwiazdka',null],
  ['heart','Serce','<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.500A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z"/>'],
  ['bookmark','Zakładka','<path d="M6 3h12v18l-6-4-6 4z"/>'],
  ['flag','Flaga','<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>'],
  ['tag','Etykieta','<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.500" cy="8.500" r="1"/>'],
  ['thumbs','Kciuk w górę','<path d="M7 11v9H3v-9zM7 11l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.300l-1.500 7A2 2 0 0 1 17.500 20H7"/>'],
  ['smile','Uśmiech','<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.500 2.500 2.500 4 2.500s3-1 4-2.500M9 9.500h.01M15 9.500h.01"/>'],
  ['folder','Folder','<path d="M3 6h7l2 2h9v11H3z"/>'],
  ['filetext','Dokument','<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'],
  ['file','Plik',null],
  ['image','Obraz',null],
  ['camera','Aparat',null],
  ['video','Wideo','<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>'],
  ['music','Muzyka','<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'],
  ['play','Odtwarzaj',null],
  ['pause','Pauza','<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>'],
  ['stop','Stop','<rect x="5" y="5" width="14" height="14" rx="2"/>'],
  ['volume','Głośnik','<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>'],
  ['mic','Mikrofon','<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'],
  ['wifi','Wi-Fi','<path d="M2 9a15 15 0 0 1 20 0M5 12.500a10 10 0 0 1 14 0M8.500 16a5 5 0 0 1 7 0M12 19.500h.01"/>'],
  ['battery','Bateria','<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4M10 10v4"/>'],
  ['bluetooth','Bluetooth','<path d="m7 7 10 10-5 4V3l5 4L7 17"/>'],
  ['power','Zasilanie','<path d="M12 3v9"/><path d="M6.500 6.500a8 8 0 1 0 11 0"/>'],
  ['lock','Kłódka',null],
  ['unlock','Kłódka otwarta',null],
  ['key','Klucz','<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>'],
  ['shield','Tarcza','<path d="M12 3 4 6v6c0 5 3.500 8 8 9 4.500-1 8-4 8-9V6z"/>'],
  ['eye','Oko',null],
  ['eyeoff','Oko przekreślone',null],
  ['globe','Świat','<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'],
  ['link','Łącze','<path d="M10 14a4 4 0 0 0 5.500 0l3-3a4 4 0 0 0-5.500-5.500l-1 1"/><path d="M14 10a4 4 0 0 0-5.500 0l-3 3a4 4 0 0 0 5.500 5.500l1-1"/>'],
  ['share','Udostępnij','<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.700 10.700 6.600-4M8.700 13.300l6.600 4"/>'],
  ['cart','Koszyk','<circle cx="9" cy="20" r="1.500"/><circle cx="18" cy="20" r="1.500"/><path d="M2 3h3l3 12h11l2-8H6"/>'],
  ['bag','Torba','<path d="M5 7h14l-1 14H6z"/><path d="M9 7a3 3 0 0 1 6 0"/>'],
  ['card','Karta płatnicza','<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'],
  ['dollar','Dolar','<path d="M12 3v18M16 7.500c-1-1-2.500-1.500-4-1.500-2.500 0-4 1.200-4 3s1.500 2.500 4 3 4 1.300 4 3-1.500 3-4 3c-1.800 0-3.300-.6-4.300-1.800"/>'],
  ['gift','Prezent','<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8S10 3 7.500 4.500 9 8 12 8zM12 8s2-5 4.500-3.500S15 8 12 8z"/>'],
  ['calendar','Kalendarz',null],
  ['clock','Zegar','<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
  ['mappin','Lokalizacja','<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>'],
  ['compass','Kompas','<circle cx="12" cy="12" r="9"/><path d="m15.500 8.500-2 5-5 2 2-5z"/>'],
  ['sun','Słońce','<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M19.100 4.900l-1.400 1.400M6.300 17.700l-1.400 1.400"/>'],
  ['moon','Księżyc','<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>'],
  ['cloud','Chmura','<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.500 4.500 0 0 1-.5 9z"/>'],
  ['zap','Piorun','<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'],
  ['flame','Ogień','<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-3 2-4 5-4 7-1-1-2-2-2-3-2 2-2 4-2 6a6 6 0 0 0 6 6z"/>'],
  ['droplet','Kropla','<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>'],
  ['leaf','Liść','<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19 13 11"/>'],
  ['arrowleft','Strzałka w lewo','<path d="M20 12H4m6-6-6 6 6 6"/>'],
  ['arrowright','Strzałka w prawo','<path d="M4 12h16m-6-6 6 6-6 6"/>'],
  ['arrowup','Strzałka w górę','<path d="M12 20V4m-6 6 6-6 6 6"/>'],
  ['arrowdown','Strzałka w dół','<path d="M12 4v16m-6-6 6 6 6-6"/>'],
  ['refresh','Odśwież','<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>'],
  ['menu','Menu','<path d="M4 6h16M4 12h16M4 18h16"/>'],
  ['more','Więcej','<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'],
  ['plus','Plus',null],
  ['minus','Minus',null],
  ['x','Krzyżyk',null],
  ['filter','Filtr','<path d="M3 5h18l-7 8v6l-4 2v-8z"/>'],
  ['sliders','Suwaki','<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'],
  ['chartbar','Wykres słupkowy','<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
  ['chartline','Wykres liniowy','<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/>'],
  ['pie','Wykres kołowy','<path d="M12 3v9h9a9 9 0 1 1-9-9z"/><path d="M15 3a9 9 0 0 1 6 6h-6z"/>'],
  ['database','Baza danych','<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>'],
  ['server','Serwer','<rect x="3" y="4" width="18" height="6" rx="1.500"/><rect x="3" y="14" width="18" height="6" rx="1.500"/><path d="M7 7h.01M7 17h.01"/>'],
  ['cpu','Procesor','<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'],
  ['code','Kod','<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>'],
  ['terminal','Terminal','<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M12 15h5"/>'],
  ['bug','Błąd (bug)','<rect x="8" y="8" width="8" height="12" rx="4"/><path d="M9 8a3 3 0 0 1 6 0M3 13h5M16 13h5M4 6l4 3M20 6l-4 3M4 20l4-3M20 20l-4-3"/>'],
  ['printer','Drukarka','<path d="M6 9V3h12v6M6 17H4V9h16v8h-2"/><rect x="6" y="14" width="12" height="7"/>'],
  ['save','Zapisz','<path d="M4 4h13l3 3v13H4z"/><path d="M8 4v5h8V4M8 20v-6h8v6"/>'],
  ['download','Pobierz',null],
  ['upload','Wyślij plik',null],
  ['pencil','Ołówek',null],
  ['trash','Kosz',null],
  ['copy','Kopiuj',null],
  ['layers','Warstwy',null],
  ['pin','Pinezka',null],
  ['truck','Ciężarówka','<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'],
  ['car','Samochód','<path d="M4 16v-4l2-5h12l2 5v4zM4 16v2M20 16v2"/><circle cx="8" cy="14" r=".8"/><circle cx="16" cy="14" r=".8"/>'],
  ['building','Budynek','<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>'],
  ['coffee','Kawa','<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h2a2 2 0 0 1 0 5h-2M8 3v2M12 3v2"/>'],
  ['book','Książka','<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>'],
  ['award','Nagroda','<circle cx="12" cy="9" r="6"/><path d="m8.500 14-1.500 7 5-3 5 3-1.500-7"/>'],
  ['target','Cel','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'],
  ['bulb','Żarówka','<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c1 1 1 2 1 3.500h6c0-1.500 0-2.500 1-3.500A6 6 0 0 0 12 3z"/>'],
  ['sparkles','Iskry',null]
];
ICON.star = ICON.icon;
ICON.window = '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M6.500 6.500h.01M9.500 6.500h.01"/>';
ICON.tabs = '<path d="M3 20V8h6l1.500-3H15l1.500 3H21v12z"/><path d="M3 11h18"/>';
ICON.alert = '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>';
ICON.badge = '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M8 12h8"/>';
ICON.chart = '<path d="M4 4v16h16"/><rect x="7.5" y="12" width="3" height="5" rx=".5"/><rect x="12.5" y="8" width="3" height="9" rx=".5"/><rect x="17.5" y="10.5" width="2.5" height="6.5" rx=".5"/>';
ICON.kpi = '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 15l3.5-3.5 2.5 2.5 4-5"/><path d="M14 9h3v3"/>';
ICON.formula = '<path d="M18 5H7l5.500 7L7 19h11"/>';
ICON.rating = '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>';
ICON.fileinput = '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 17v-6M9.500 13.500 12 11l2.500 2.500"/>';
ICON.password = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';
ICON.search = '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>';
ICON.colorpick = '<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.300.2-2.800 1.800-2.800H18a3 3 0 0 0 3-3C21 6.500 17 3 12 3z"/><circle cx="7.500" cy="11" r="1"/><circle cx="10" cy="7.500" r="1"/><circle cx="14.500" cy="7.500" r="1"/>';
ICON.range = '<path d="M3 12h18"/><circle cx="8" cy="12" r="2.500" fill="currentColor"/><circle cx="16" cy="12" r="2.500" fill="currentColor"/>';
ICON.steps = '<circle cx="5" cy="12" r="2.500"/><circle cx="12" cy="12" r="2.500"/><circle cx="19" cy="12" r="2.500"/><path d="M7.500 12h2M14.500 12h2"/>';
ICON.checklist = '<rect x="3.500" y="4" width="5" height="5" rx="1"/><path d="m4.500 6.500 1 1 2-2.200M12 6.500h8.500"/><rect x="3.500" y="14" width="5" height="5" rx="1"/><path d="M12 16.500h8.500"/>';
ICON.radiogroup = '<circle cx="6" cy="7" r="2.800"/><circle cx="6" cy="7" r="1" fill="currentColor"/><path d="M12 7h8.500"/><circle cx="6" cy="17" r="2.800"/><path d="M12 17h8.500"/>';
ICON.ring = '<circle cx="12" cy="12" r="8.500" opacity=".35"/><path d="M12 3.500a8.500 8.500 0 0 1 8.500 8.500"/>';
ICON.link = '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>';
ICON.time = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
ICON.shapes = '<path d="M8 3 3 11h10z"/><circle cx="17" cy="8" r="4"/><rect x="4" y="14" width="8" height="7" rx="1"/><path d="m16 14 5 7h-10z" stroke-dasharray="0"/>';
ICONLIB.forEach(([k, , d]) => { if (d && !ICON[k]) ICON[k] = d; });
const EMOJI = ['⚙','🏠','👤','🔍','🔔','✉','📞','💬','✔','✖','❤','⭐','🔒','🔓','🔑','📁','📄','🖼','📷','🎵','▶','⏸','⏹','🔊','📶','🔋','⚡','🔥','💧','🌿','☀','🌙','☁','❄','📅','⏰','📍','🌍','🔗','🛒','💳','💰','🎁','🏆','🎯','💡','🔧','🛠','📊','📈','📉','💾','🖨','💻','📱','🖥','🔄','➕','➖','❗','❓','⚠','ℹ','✏','🗑','📌','📎','👍','👎','😀','😎','🚀','🚗','✈','🏢','☕','📚'];
/* Kształty (ścieżki w układzie 100 × 100, skalowane do rozmiaru elementu) */
const SHAPE_LIST = [['rect','Prostokąt'],['ellipse','Elipsa'],['triangle','Trójkąt'],['rtriangle','Trójkąt prostokątny'],['diamond','Romb'],['parallelogram','Równoległobok'],['trapezoid','Trapez'],['pentagon','Pięciokąt'],['hexagon','Sześciokąt'],['octagon','Ośmiokąt'],['star4','Gwiazda 4-ramienna'],['star5','Gwiazda 5-ramienna'],['star6','Gwiazda 6-ramienna'],['cross','Krzyż'],['arrowr','Strzałka w prawo'],['arrowl','Strzałka w lewo'],['arrowu','Strzałka w górę'],['arrowd','Strzałka w dół'],['chevron','Szewron'],['pentarrow','Pięciokątna strzałka'],['heart','Serce'],['bolt','Błyskawica'],['cloud','Chmura'],['moon','Księżyc'],['donut','Pierścień'],['bubble','Dymek (prostokątny)'],['bubbleo','Dymek (owalny)'],['banner','Wstęga'],['cylinder','Baza danych (cylinder)']];
const SHAPE_NAME = Object.fromEntries([...SHAPE_LIST, ['custom','Własny kształt']]);
const starPath = (n, ri) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? ri : 50; d += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1); } return d + 'Z'; };
const polyPath = n => { let d = ''; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n - Math.PI / 2 + (n === 8 ? Math.PI / 8 : n === 6 ? Math.PI / 6 : 0); d += (i ? 'L' : 'M') + (50 + 50 * Math.cos(a)).toFixed(1) + ' ' + (50 + 50 * Math.sin(a)).toFixed(1); } return d + 'Z'; };
const SHAPES = {
  rtriangle:{ d:'M0 100V0L100 100Z' }, parallelogram:{ d:'M22 0H100L78 100H0Z' }, trapezoid:{ d:'M22 0H78L100 100H0Z' },
  pentagon:{ d:polyPath(5) }, hexagon:{ d:polyPath(6) }, octagon:{ d:polyPath(8) },
  star4:{ d:starPath(4, 20) }, star5:{ d:starPath(5, 20) }, star6:{ d:starPath(6, 28) },
  cross:{ d:'M35 0H65V35H100V65H65V100H35V65H0V35H35Z' },
  arrowr:{ d:'M0 30H60V0L100 50L60 100V70H0Z' }, arrowl:{ d:'M100 30H40V0L0 50L40 100V70H100Z' },
  arrowu:{ d:'M30 100V40H0L50 0L100 40H70V100Z' }, arrowd:{ d:'M30 0V60H0L50 100L100 60H70V0Z' },
  chevron:{ d:'M0 0H65L100 50L65 100H0L35 50Z' }, pentarrow:{ d:'M0 0H70L100 50L70 100H0Z' },
  heart:{ d:'M50 95C10 65 0 40 0 25A25 25 0 0 1 50 18A25 25 0 0 1 100 25C100 40 90 65 50 95Z' },
  bolt:{ d:'M62 0L12 56H46L34 100L90 40H55Z' },
  cloud:{ d:'M25 85A22 22 0 0 1 22 42A28 28 0 0 1 75 35A25 25 0 0 1 78 85Z' },
  moon:{ d:'M65 3A47 47 0 1 0 97 70A38 38 0 0 1 65 3Z' },
  donut:{ d:'M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0ZM50 26A24 24 0 1 1 50 74A24 24 0 1 1 50 26Z', eo:true },
  bubble:{ d:'M6 0H94Q100 0 100 6V64Q100 70 94 70H42L20 98V70H6Q0 70 0 64V6Q0 0 6 0Z' },
  bubbleo:{ d:'M50 0C78 0 100 15 100 36S78 72 50 72C44 72 38 71 33 70L12 96L18 64C6 57 0 47 0 36C0 15 22 0 50 0Z' },
  banner:{ d:'M0 18H100L88 50L100 82H0L12 50Z' },
  cylinder:{ d:'M0 14A50 14 0 0 1 100 14V86A50 14 0 0 1 0 86ZM0 14A50 14 0 0 0 100 14' },
  custom:{ d:'', eo:true }   // kształt wyliczony operacją na kształtach (ścieżka w el.cd, js/tools/boolean.js)
};
/* gwiazdy: regulowana liczba ramion (starN) i głębokość (starRi = promień wewnętrzny w % zewnętrznego); bez tych pól wyglądają jak dawniej */
const STAR_DEF = { star4:[4, 40], star5:[5, 40], star6:[6, 56] };
const starOf = el => { const d = STAR_DEF[el.shape]; return d ? { n:Math.min(12, Math.max(3, Math.round(+el.starN || d[0]))), ri:Math.min(95, Math.max(10, +el.starRi || d[1])) } : null; };
const shapeD = el => { const s = starOf(el); return s ? starPath(s.n, s.ri / 2) : el.shape === 'custom' ? el.cd || '' : SHAPES[el.shape].d; };
const shapePreview = id => id === 'rect' ? '<rect x="8" y="22" width="84" height="56" rx="4"/>' : id === 'ellipse' ? '<ellipse cx="50" cy="50" rx="44" ry="32"/>' : id === 'triangle' ? '<path d="M50 6 94 94H6Z"/>' : id === 'diamond' ? '<path d="M50 4 96 50 50 96 4 50Z"/>' : `<path d="${SHAPES[id].d}" ${SHAPES[id].eo ? 'fill-rule="evenodd"' : ''}/>`;
const ic = (n, cls = 'w-4 h-4') => `<svg class="${cls} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;

/* Adnotacje (narzędzia rysowania w stylu Snagit) */
const isLine = e => e.type === 'arrow' || e.type === 'line' || e.type === 'dim' || e.type === 'dimang' || e.type === 'dimrad';
const contrast = c => { const h = toHex(c), r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? '#111827' : '#ffffff'; };
const nextStep = () => Math.max(0, ...elements.filter(e => e.type === 'step').map(e => parseInt(e.label) || 0)) + 1;
const dc = () => ui.draw.color, dw = () => ui.draw.width;
/* warianty narzędzia „Tekst” (lista rozwijana na pasku narzędzi) */
const HD = (lv, fs, lab, extra = {}) => ({ type:'heading', props:{ level:lv, fontSize:fs, fontWeight:'700', label:lab, w:Math.round(lab.length * fs * .62 + 28), h:Math.round(fs * 1.5 + 10), ...extra } });
const TEXT_KINDS = {
  h1: { tag:'H1', name:'Nagłówek 1', pv:26, ...HD('h1', 32, 'Nagłówek 1') },
  h2: { tag:'H2', name:'Nagłówek 2', pv:22, ...HD('h2', 26, 'Nagłówek 2') },
  h3: { tag:'H3', name:'Nagłówek 3', pv:19, ...HD('h3', 22, 'Nagłówek 3') },
  h4: { tag:'H4', name:'Nagłówek 4', pv:17, ...HD('h4', 19, 'Nagłówek 4') },
  h5: { tag:'H5', name:'Nagłówek 5', pv:15, ...HD('h5', 16, 'Nagłówek 5') },
  h6: { tag:'H6', name:'Nagłówek 6', pv:13, ...HD('h6', 14, 'Nagłówek 6') },
  text: { sep:1, tag:'T', name:'Tekst', pv:12, type:'text', props:{ tag:'p', label:'Tekst', w:140, h:30, fontSize:16 } },
  rich: { tag:'Aa', name:'Tekst formatowany', pv:12, type:'text', props:{ rich:true, tag:'div', w:300, h:64, fontSize:15, label:'Tekst <b>formatowany</b> z <i>kursywą</i>, <u>podkreśleniem</u> i <a href="https://example.com">linkiem</a>.' } },
  ul: { sep:1, tag:'•≡', name:'Lista punktowana', pv:12, type:'text', props:{ tag:'ul', marker:'disc', label:'Pierwszy punkt\nDrugi punkt\nTrzeci punkt', w:220, h:84, fontSize:15, lineHeight:140 } },
  iconlist: { tag:'✔≡', name:'Lista z ikonami', pv:12, type:'text', props:{ tag:'ul', marker:'check', label:'Pierwszy punkt\nDrugi punkt\nTrzeci punkt', w:220, h:84, fontSize:15, lineHeight:140 } },
  ol: { tag:'1≡', name:'Lista numerowana', pv:12, type:'text', props:{ tag:'ol', label:'Pierwszy punkt\nDrugi punkt\nTrzeci punkt', w:220, h:84, fontSize:15, lineHeight:140 } },
};
const kindOf = e => e.type === 'heading' ? (/^h[1-6]$/.test(e.level) ? e.level : 'h2')
  : e.rich ? 'rich' : e.tag === 'ol' ? 'ol' : e.tag === 'ul' ? (e.marker === 'check' ? 'iconlist' : 'ul') : 'text';
function variantPicker(e) {
  const cur = kindOf(e);
  const rows = Object.entries(TEXT_KINDS).map(([id, k]) =>
    `${k.sep ? '<div class="my-1 border-t border-ink-700"></div>' : ''}<button type="button" class="flex w-full items-center gap-2.5 rounded px-2 py-1 text-left text-ink-100 hover:bg-ink-800 ${id === cur ? 'bg-ink-700' : ''}" data-act="variant:${id}"><span class="w-7 shrink-0 text-[11px] font-semibold text-ink-400">${k.tag}</span><span style="font-size:${k.pv}px;${/^h/.test(id) ? 'font-weight:600' : ''}">${k.name}</span></button>`).join('');
  return `<details class="fld rounded-md border border-ink-600 bg-ink-950"><summary class="flex cursor-pointer list-none items-center justify-between px-2.5 py-1.5 text-[12px] text-ink-100"><span><span class="lbl !mb-0 mr-2">Wariant</span>${TEXT_KINDS[cur].name}</span><span class="text-ink-400">▾</span></summary><div class="border-t border-ink-700 p-1">${rows}</div></details>`;
}
function applyVariant(el, k) {
  const kd = TEXT_KINDS[k]; if (!kd) return;
  const plain = (s) => { s = String(s ?? ''); return el.rich ? new DOMParser().parseFromString('<body>' + s, 'text/html').body.textContent : s; };
  const was = el.type, lines = el.tag === 'ul' || el.tag === 'ol';
  let label = plain(el.label);
  if (kd.type === 'heading') {
    if (lines) label = label.split('\n')[0] || '';
    el.type = 'heading'; el.level = kd.props.level; el.fontSize = kd.props.fontSize; el.fontWeight = '700';
    el.h = Math.round(kd.props.fontSize * 1.5 + 10); el.label = label;
    delete el.tag; delete el.rich; delete el.marker;
  } else {
    el.type = 'text'; delete el.level;
    el.tag = kd.props.tag; el.rich = !!kd.props.rich; if (kd.props.marker) el.marker = kd.props.marker; else delete el.marker;
    const toList = kd.props.tag === 'ul' || kd.props.tag === 'ol';
    if (kd.props.rich) label = esc(label).replace(/\n/g, '<br>');
    else if (!toList && lines) label = label.split('\n').join(' ');
    el.label = label;
    if (was === 'heading') { el.fontSize = kd.props.fontSize; el.fontWeight = '400'; el.h = Math.max(el.h, kd.props.h); }
    if (toList) { el.lineHeight = kd.props.lineHeight; el.h = Math.max(el.h, kd.props.h); }
  }
}
/* czyszczenie hipertekstu (dozwolone tylko bezpieczne znaczniki); mode: store | edit (linki nieaktywne na płótnie) | exp */
function cleanHtml(src, mode = 'store') {
  const doc = new DOMParser().parseFromString('<body>' + String(src || '') + '</body>', 'text/html');
  const OK = new Set(['B','STRONG','I','EM','U','S','A','BR','SPAN','SMALL','SUB','SUP','MARK','CODE']);
  const STY = ['color', 'background-color', 'font-weight', 'font-style', 'text-decoration', 'font-size'];
  const walk = n => {
    let o = '';
    n.childNodes.forEach(c => {
      if (c.nodeType === 3) { o += esc(c.nodeValue); return; }
      if (c.nodeType !== 1) return;
      const tg = c.tagName.toLowerCase();
      if (tg === 'br') { o += '<br>'; return; }
      if (!OK.has(c.tagName)) { o += walk(c); return; }
      let at = '';
      if (tg === 'a') {
        const h = c.getAttribute('href') || '';
        if (/^(https?:|mailto:|tel:|#)/i.test(h)) at += ` href="${esc(h)}"` + (mode === 'edit' ? ' onclick="return false"' : mode === 'exp' ? ' target="_blank" rel="noopener"' : '');
      }
      const keep = [];
      (c.getAttribute('style') || '').split(';').forEach(d => { const [k, ...v] = d.split(':'), key = (k || '').trim().toLowerCase(), val = v.join(':').trim(); if (STY.includes(key) && /^[#\w\s%.,()-]+$/.test(val)) keep.push(key + ':' + val); });
      if (keep.length) at += ` style="${keep.join(';')}"`;
      o += `<${tg}${at}>${walk(c)}</${tg}>`;
    });
    return o;
  };
  return walk(doc.body);
}
const TOOLS = {
  arrow:     { type:'arrow',   name:'Strzałka',   icon:'arrow',     key:'a', make:() => ({ stroke:dc(), strokeWidth:dw() }) },
  line:      { type:'line',    name:'Linia',      icon:'line',      key:'l', make:() => ({ stroke:dc(), strokeWidth:dw() }) },
  elbow:     { type:'line',    name:'Łącznik łamany',      icon:'elbow',  key:'z', make:() => ({ route:'elbow',  stroke:dc(), strokeWidth:dw() }) },
  scurve:    { type:'line',    name:'Łącznik zakrzywiony', icon:'scurve', key:'q', make:() => ({ route:'scurve', stroke:dc(), strokeWidth:dw() }) },
  poly:      { type:'pen',     name:'Linia łamana',        icon:'poly',   key:'y', make:() => ({ poly:true, stroke:dc(), strokeWidth:dw() }) },
  spline:    { type:'pen',     name:'Splajn',              icon:'spline', key:'w', make:() => ({ poly:true, spline:true, stroke:dc(), strokeWidth:dw() }) },   // krzywa gładka przez klikane punkty (jak linia łamana, ale wygładzona)
  dim:       { type:'dim',     name:'Wymiar',     icon:'dim',      key:'d', make:() => ({}) },
  dimang:    { type:'dimang',  name:'Kąt',       icon:'dimang',    key:'g', make:() => ({}) },
  dimrad:    { type:'dimrad',  name:'Promień',    icon:'dimrad',    key:'j', make:() => ({}) },
  rect:      { type:'shape',   name:'Prostokąt',  icon:'shape',     key:'r', make:() => ({ shape:'rect', stroke:dc(), strokeWidth:dw() }) },
  ellipse:   { type:'shape',   name:'Elipsa',     icon:'ellipse',   key:'o', make:() => ({ shape:'ellipse', stroke:dc(), strokeWidth:dw() }) },
  shapes:    { type:'shape',   name:'Kształty',   icon:'shapes',    key:'k', make:() => ({ shape:ui.shapeKind, stroke:dc(), strokeWidth:dw() }) },
  iconEl:    { type:'icon',    name:'Ikona',      icon:'star',      key:'e', make:() => ({}) },
  highlight: { type:'shape',   name:'Zakreślacz', icon:'highlight', key:'h', make:() => ({ shape:'rect', bgColor:'#fde047', stroke:'#fde047', strokeWidth:0, opacity:55, blend:'multiply', radius:2, aiNote:'Zakreślony (podświetlony) fragment' }) },
  annText:   { type:'text',    name:'Tekst',      icon:'text',      key:'t', make:() => ({ label:'Tekst', w:120, h:34, fontSize:22, fontWeight:'700', textColor:dc() }) },
  callout:   { type:'callout', name:'Dymek',      icon:'callout',   key:'c', make:() => ({ bgColor:dc(), stroke:dc(), textColor:contrast(dc()) }) },
  step:      { type:'step',    name:'Krok',       icon:'step',      key:'n', make:() => ({ bgColor:dc(), textColor:contrast(dc()), label:String(nextStep()) }) },
  pen:       { type:'pen',     name:'Bazgroły',   icon:'pen',       key:'p', make:() => ({ stroke:dc(), strokeWidth:dw() }) },
  blur:      { type:'blur',    name:'Ukryj',      icon:'blur',      key:'b', make:() => ({}) }
};
const REGION_TOOLS = ['rsel', 'lasso'], COLOR_TOOLS = ['fill', 'pick'];
const TOOL_KEYS = { v:'select', m:'rsel', s:'lasso', f:'fill', i:'pick', ...Object.fromEntries(Object.entries(TOOLS).map(([id, t]) => [t.key, id])) };
const FONTS = ['Segoe UI','Roboto','Arial','Verdana','Georgia','Courier New','Times New Roman','Calibri','Tahoma','Trebuchet MS','Helvetica','Garamond','Palatino Linotype','Comic Sans MS','Impact','Lucida Console'];

const BASE = {
  aiNote:'', label:'', fontFamily:'Segoe UI', fontSize:14, fontWeight:'400', italic:false, underline:false, uppercase:false,
  rot:0, textAlign:'left', lineHeight:120, letterSpacing:0, textShadow:false, boxShadow:false, opacity:100, radius:4,
  textColor:'#1f2937', bgColor:'transparent', borderColor:'#cbd5e1', borderWidth:0, accent:'#2563eb', hidden:false, locked:false
};
