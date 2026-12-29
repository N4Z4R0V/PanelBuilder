'use strict';
/* Publiczne API w jednym namespace PB (stan jako gettery – zmienne są przepisywane przy zmianie karty / historii) */
PB.utils = { $, $$, esc, clamp, safeColor, safeUrl, toHex, ic };
PB.F = F;
PB.ui = ui;
PB.state = {
  get panel() { return panel; }, get elements() { return elements; }, get selIds() { return selIds; }, get nextId() { return nextId; },
  byId, selected, mk, normalize, commit, setSel, refresh
};
PB.render = { board: renderBoard, element: elHtml, control: controlHtml, toolbar: renderFtb, inspector: renderInspector, layers: renderLayers };
// bez któregoś pliku elementy tracą typ albo wygląd – taki stan nie może nadpisać zapisanego projektu
if ((window.pbMissing || []).length) saveNow = autosave = () => {};
initTop(); buildPalette(); renderLeftTabs();
let savedActive = null;
try {
  const saved = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY);
  if (saved) {
    const d = JSON.parse(saved);
    if (d && Array.isArray(d.tabs) && d.tabs.length) {
      Object.entries(d.images || {}).forEach(([k, v]) => { if (!imgs[k]) regImg(k, v); });
      d.tabs.forEach(td => {
        if (!td || !td.panel || !Array.isArray(td.elements)) return;
        loadProject(td); const t = newTabRec(); if (td.id) t.id = String(td.id);
        Object.assign(t, { panel, elements, nextId }); tabs.push(t);
      });
      savedActive = d.active;
    } else if (d && d.panel && Array.isArray(d.elements)) {
      loadProject(d); tabs.push(Object.assign(newTabRec(), { panel, elements, nextId }));
    }
  }
} catch {}
if (!tabs.length) tabs.push(newTabRec());
{ const a = tabs.find(t => t.id === savedActive) || tabs[0]; activeTab = a.id; applyTab(a); }
if (!(window.pbMissing || []).length) winInit();
commit(); refresh(); fitZoom(); if (!(window.pbMissing || []).length) { imgBoot(); fileBoot(); }
window.addEventListener('resize', () => { if (selIds.length) positionFtb(); });
