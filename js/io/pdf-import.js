'use strict';
/* =====================================================================
   IMPORT PDF JAKO PODKŁAD: każda strona PDF zamienia się w zablokowany obraz tła (karta o rozmiarze strony, 96 DPI),
   nad którym rysujesz narzędziami z paska; zapis PDF / PNG zachowuje podkład razem z dodatkami.
   PDF.js (lib/pdfjs, Apache 2.0) ładuje się dopiero przy pierwszym imporcie; działa też z file:// (worker w głównym wątku).
   ===================================================================== */
const PDFJS_DIR = 'lib/pdfjs/', PDF_MAX_PAGES = 20, PDF_MAX_PX = 3840, PDF_QUALITY = 4;   // 4 = podkład w poczwórnej rozdzielczości (384 DPI; A3 ≈ 6350 × 4490 px) – linie rysunku zostają ostre także po zapisie PDF
let pdfLibPromise = null;
function loadScriptOnce(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Nie wczytano ' + src)); document.head.appendChild(s); });
}
function loadPdfJs() {
  if (!pdfLibPromise) pdfLibPromise = (async () => {
    await loadScriptOnce(PDFJS_DIR + 'pdf.min.js');
    if (location.protocol === 'file:') await loadScriptOnce(PDFJS_DIR + 'pdf.worker.min.js');   // z file:// nie da się uruchomić Workera – PDF.js użyje wtedy tej kopii w głównym wątku
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_DIR + 'pdf.worker.min.js';
    return window.pdfjsLib;
  })().catch(err => { pdfLibPromise = null; throw err; });
  return pdfLibPromise;
}
async function importPdfFile(file) {
  if (!file) return;
  toast('Wczytuję PDF…');
  let doc;
  try {
    const lib = await loadPdfJs();
    doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported:false }).promise;
    const n = Math.min(doc.numPages, PDF_MAX_PAGES), base = (file.name || 'rysunek').replace(/\.pdf$/i, '');
    for (let i = 1; i <= n; i++) {
      const page = await doc.getPage(i), v1 = page.getViewport({ scale: 96 / 72 });   // 96 DPI: A3 = 1587 × 1123 px, jak w szablonach rysunku
      const k = Math.min(1, PDF_MAX_PX / Math.max(v1.width, v1.height)), W = Math.round(v1.width * k), H = Math.round(v1.height * k);
      const vp = page.getViewport({ scale: 96 / 72 * k * PDF_QUALITY }), c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      let url = c.toDataURL('image/png'); if (url.length > 40e6) url = c.toDataURL('image/jpeg', .97);   // PNG bez strat; JPEG tylko dla ogromnych, fotograficznych stron
      if (i > 1 || elements.length) newTab();   // każda strona = osobna karta; pierwsza trafia do pustej bieżącej karty
      panel.title = n > 1 ? `${base} (${i}/${n})` : base; panel.bgColor = '#ffffff';
      placeImage(url, c.width, c.height, base, null, null, { w:W, h:H });
      page.cleanup();
    }
    toast(doc.numPages > n ? `Zaimportowano ${n} z ${doc.numPages} stron (limit ${PDF_MAX_PAGES}). PDF jest zablokowanym podkładem – rysuj nad nim` : 'PDF jest zablokowanym podkładem – rysuj nad nim, a zapis PDF zachowa go razem z dodatkami');
  } catch (err) {
    console.error(err); toast('Nie udało się wczytać PDF (plik uszkodzony, zabezpieczony hasłem albo brak lib/pdfjs)');
  } finally { if (doc) doc.destroy(); }
}
$('#pdf-loader').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; importPdfFile(f); });
