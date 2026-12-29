'use strict';
/* =====================================================================
   WSZYSTKIE KARTY JAKO OBRAZY W JEDNYM PLIKU ZIP
   Obrazy są już skompresowane, dlatego archiwum tylko je przechowuje (metoda 0) – ponowne pakowanie trwałoby dłużej, a nic by nie dało.
   ===================================================================== */
const ZIP_IMG = ['png', 'jpeg', 'webp'];
const ZIP_CRC = Uint32Array.from({ length:256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
function zipCrc(u8) { let c = ~0; for (let i = 0; i < u8.length; i++) c = ZIP_CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return ~c >>> 0; }
// files: [{ name, blob }]
async function zipFile(files) {
  const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate(), body = [], dir = []; let off = 0, size = 0;
  const rec = (len, nums) => { const u = new Uint8Array(len), v = new DataView(u.buffer); let p = 0; nums.forEach(([n, b]) => { if (b === 4) v.setUint32(p, n, true); else v.setUint16(p, n, true); p += b; }); return u; };
  for (const f of files) {
    const u = new Uint8Array(await f.blob.arrayBuffer()), name = new TextEncoder().encode(f.name);
    const info = [[20, 2], [0x800, 2], [0, 2], [time, 2], [date, 2], [zipCrc(u), 4], [u.length, 4], [u.length, 4], [name.length, 2], [0, 2]];   // 0x800: nazwa w UTF-8, żeby polskie litery przetrwały
    body.push(rec(30, [[0x04034b50, 4], ...info]), name, f.blob);
    dir.push(rec(46, [[0x02014b50, 4], [20, 2], ...info, [0, 2], [0, 2], [0, 2], [0, 4], [off, 4]]), name);
    off += 30 + name.length + u.length; size += 46 + name.length;
  }
  return new Blob([...body, ...dir, rec(22, [[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [off, 4], [0, 2]])], { type:'application/zip' });
}

let zipBusy = false;
async function exportZip(fmt, src, file) {   // src, file: dokumenty seryjne (js/io/serial.js) zamiast otwartych kart
  const F = IMG_FORMATS[ZIP_IMG.includes(fmt) ? fmt : 'png']; fmt = ZIP_IMG.includes(fmt) ? fmt : 'png';
  if (zipBusy) return;
  const cards = structuredClone((src || nupTabs()).map(t => ({ panel:t.panel, elements:t.elements }))).map(t => { const use = redUse(t); return { use, list:use(visibleEls) }; });   // kopia: podczas zapisu można dalej pracować
  if (!cards.length) return toast('Wszystkie karty są puste – nie ma czego zapisać');
  const name = file || fileBase() + '-' + PB.i18n.t('obrazy') + '.zip', sc = +imgScale(); let place = null; zipBusy = true;
  try {
    if (window.showSaveFilePicker) try { place = await savePlace(name, 'application/zip'); } catch (err) { if (err.name === 'AbortError') return; pbWarn('exportZip', err); }   // o miejsce pytamy przed tworzeniem pliku
    toast('Tworzę obrazy kart…');
    const files = await bdEach(cards, async (k, list, i) => {
      const { c, s } = await k.use(() => phCanvas(list, sc)), blob = await encodeImage(c, fmt, Math.round(96 * s)); if (!blob) throw new Error(fmt);
      return { name:String(i + 1).padStart(Math.max(2, String(cards.length).length), '0') + '-' + k.use(fileBase) + '.' + F.ext, blob };   // numer zachowuje kolejność kart i rozróżnia te same nazwy
    });
    if (await saveBlob(await zipFile(files), name, place)) toast(`Zapisano obrazy kart w pliku ZIP: ${files.length}`);
  } catch (err) {
    console.error(err); toast(fmt === 'webp' && err.message === 'webp' ? 'Ta przeglądarka nie umie zapisać WebP – wybierz PNG lub JPEG' : 'Nie udało się utworzyć pliku ZIP');
    if (place) try { if (!(await place.getFile()).size) await place.remove(); } catch {}   // po nieudanym zapisie nie zostaje pusty plik
  } finally { zipBusy = false; }
}
