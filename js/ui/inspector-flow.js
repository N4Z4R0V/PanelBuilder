'use strict';
/* PanelBuilder – pola sekcji „Animacja” w inspektorze (linie, strzałki, linia łamana, kształty, kontenery) */
// animacja przepływu (strzałki, linie, kształty, kontenery) – działa w trybie Podgląd i w eksportowanym HTML
const flowFields = e => {
  const on = e.anim && e.anim !== 'off', line = isLine(e) || e.type === 'pen', kind = e.flowKind || (line ? 'dot' : 'run');
  const kinds = line
    ? [['dot','Kropka'],['dots','Kilka kropek'],['comet','Kometa (kropka z ogonem)'],['arrows','Płynące strzałki'],['dash','Płynące kreski'],['draw','Rysowanie linii'],['pulse','Pulsowanie'],['blink','Migotanie'],['glow','Poświata'],['color','Zmiana koloru'],['rainbow','Tęcza'],['breathe','Oddychanie (grubość)']]
    : [['run','Biegnący odcinek'],['multi','Kilka odcinków'],['double','Dwa odcinki naprzeciw'],['ants','Marsz mrówek (kreski)'],['draw','Rysowanie obrysu'],['pulse','Pulsowanie ramki'],['blink','Migotanie'],['glow','Poświata'],['color','Zmiana koloru'],['rainbow','Tęcza'],['breathe','Oddychanie (grubość)']];
  const moving = ['run','multi','double','ants','draw','dot','dots','comet','arrows','dash'].includes(kind), counted = ['multi','dots','arrows'].includes(kind);
  const ease = ['run','multi','double','draw','dot','dots','comet','arrows'].includes(kind);
  return F.select('Animacja', 'anim', on ? 'on' : 'off', [['off','Wyłączona'],['on','Włączona']]) +
    (on && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? '<p class="text-[10px] leading-snug text-amber-300">Ten komputer ma wyłączone animacje w systemie, więc na zapisanej stronie zobaczysz element bez ruchu. Osoby z włączonymi animacjami zobaczą ruch.</p>' : '') +
    (on ? F.num('Prędkość animacji (1–100)', 'flowSpeed', flowSpeed(e), { min:1, max:100, step:1 }) : '') +
    (on ? F.select('Tryb animacji', 'flowKind', kind, kinds) : '') +
    (on && moving ? F.select('Kierunek animacji', 'flowDir', e.flowDir || 'fwd', [['fwd','Do przodu'],['rev','Wstecz'],['pp','Tam i z powrotem']]) : '') +
    (on && !line && ['run','multi','double'].includes(kind) ? F.select('Długość odcinka', 'flowLen', e.flowLen || 'mid', [['short','Krótki'],['mid','Średni'],['long','Długi'],['half','Bardzo długi']]) : '') +
    (on && (line ? ['dash','draw'] : ['run','multi','double','ants','draw']).includes(kind) ? F.select('Końcówki odcinka', 'flowCap', e.flowCap === 'butt' ? 'butt' : 'round', [['round','Zaokrąglone'],['butt','Proste']]) : '') +
    (on && counted ? F.num('Liczba elementów', 'flowCount', e.flowCount || 3, { min:1, max:8 }) : '') +
    (on ? F.num('Grubość efektu (px)', 'flowThick', e.flowThick || flowThickDefault(e, kind, flowBaseStroke(e)), { min:1, max:200, step:1, fit:'flow' }) : '') +
    (on && !line && kind !== 'glow' ? F.select('Położenie efektu', 'flowAlign', ['inside','outside'].includes(e.flowAlign) ? e.flowAlign : 'center', [['center','Na środku obrysu'],['inside','Do wewnątrz'],['outside','Na zewnątrz']]) : '') +
    (on && ease ? F.select('Ruch', 'flowEase', e.flowEase || 'linear', [['linear','Równomierny'],['ease','Łagodny start i koniec']]) : '') +
    (on ? F.color(kind === 'color' ? 'Kolor 1' : 'Kolor impulsu / przepływu', 'flowColor', e.flowColor || '#22d3ee') : '') +
    (on && ['dot','dots','comet'].includes(kind) ? F.color('Kolor obwódki kropki', 'flowStroke', e.flowStroke || '#ffffff') : '') +
    (on && kind === 'color' ? F.color('Kolor 2', 'flowColor2', e.flowColor2 || '#a855f7') : '') +
    (on ? F.num('Opóźnienie startu (s)', 'flowDelay', e.flowDelay || 0, { min:0, max:30, step:.5 }) + F.check('Tylko raz (bez powtarzania)', 'flowOnce', e.flowOnce) : '');
};
