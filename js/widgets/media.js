'use strict';
/* =====================================================================
   WIDEO I DŹWIĘK
   Źródło: link do YouTube lub Vimeo, adres pliku w internecie albo mały plik z dysku zapisany w projekcie (tam, gdzie zdjęcia: „pbimg:klucz”).
   Odtwarzacz działa w Podglądzie i na stronie. W edytorze, PDF, SVG i na obrazach jest okładka ze znakiem odtwarzania.
   ===================================================================== */
const MED_MAX = 20, MED_MIME = { mp4:'video/mp4', m4v:'video/mp4', mov:'video/mp4', webm:'video/webm', ogv:'video/ogg', mp3:'audio/mpeg', m4a:'audio/mp4', aac:'audio/aac', wav:'audio/wav', ogg:'audio/ogg', oga:'audio/ogg', opus:'audio/ogg', flac:'audio/flac' };
const medExt = s => (/\.([a-z0-9]{2,4})(?:[?#].*)?$/i.exec(String(s || '')) || [])[1]?.toLowerCase() || '';
const medType = f => /^(video|audio)\//.test(f.type) && f.type !== 'video/quicktime' ? f.type.split(';')[0] : MED_MIME[medExt(f.name)] || '';   // plik .mov ma zwykle ten sam obraz co .mp4, ale nazwę typu, której przeglądarka nie przyjmuje
const medAudio = el => el.mediaKind === 'audio';
const medSize = n => { const s = (n / 1048576).toFixed(1); return (PB.i18n.lang === 'pl' ? s.replace('.', ',') : s) + ' MB'; };
/* co jest pod adresem: '' (nic), 'file' (plik), 'embed' (odtwarzacz serwisu: emb = adres ramki, url = strona filmu) */
function medSrc(el, exp) {
  const s = imgSrc(el, exp); let m; if (!s) return { k:'', url:'' };
  if ((m = /^(?:https?:)?(?:\/\/)?(?:[\w-]+\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i.exec(s))) {
    const t = /[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d*)s?(?:&|$)/.exec(s), sec = t ? (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0) : 0;
    return { k:'embed', name:'YouTube', emb:`https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0${sec ? '&start=' + sec : ''}`, url:`https://www.youtube.com/watch?v=${m[1]}${sec ? '&t=' + sec + 's' : ''}` };
  }
  if ((m = /^(?:https?:)?(?:\/\/)?(?:www\.|player\.)?vimeo\.com\/(?:video\/|channels\/[\w-]+\/)?(\d+)(?:\/([0-9a-f]+)|\?h=([0-9a-f]+))?/i.exec(s))) { const h = m[2] || m[3]; return { k:'embed', name:'Vimeo', emb:`https://player.vimeo.com/video/${m[1]}?autoplay=1${h ? '&h=' + h : ''}`, url:`https://vimeo.com/${m[1]}${h ? '/' + h : ''}` }; }
  return { k:/^(?:https?:)?(?:\/\/)?(?:[\w-]+\.)?(?:youtube\.com|youtu\.be)(?:\/|$)/i.test(s) ? 'bad' : 'file', url:s };
}
const mediaNeeded = () => elements.some(e => e.type === 'media' && !isOut(e) && inPanel(e) && ['file', 'embed'].includes(medSrc(e).k));

/* Odtwarzanie na stronie i w Podglądzie (toString – bez odwołań do edytora). live = funkcja: czy Podgląd jest włączony.
   Film z serwisu wczytuje się dopiero po kliknięciu, więc do tego czasu serwis nic nie wie o odwiedzającym. */
function pbMedia(live) {
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function shown(n) { return n.getClientRects().length > 0; }
  function tick() {
    if (live && !live()) return; var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    all('[data-pbmed]').forEach(function (n) {
      if (!n.pbMed) {
        n.pbMed = {}; var s = n.getAttribute('src'), i, b, u;
        if (/^data:/.test(s)) try {   // Safari nie odtwarza adresów data:
          i = s.indexOf(','); b = atob(s.slice(i + 1)); u = new Uint8Array(b.length); for (var j = 0; j < b.length; j++) u[j] = b.charCodeAt(j);
          n.src = URL.createObjectURL(new Blob([u], { type: s.slice(5, i).split(';')[0] }));
        } catch (e) { }
      }
      if (!shown(n)) { n.pbMed.on = 0; if (!n.paused) n.pause(); return; }   // inna karta, zakładka lub zamknięte okno: nic nie gra w tle
      if (n.hasAttribute('data-pbauto') && !calm && !n.pbMed.on) { n.pbMed.on = 1; n.muted = true; var p = n.play(); if (p && p.catch) p.catch(function () { }); }
    });
    all('iframe[data-pbemb]').forEach(function (n) { if (!shown(n) && n.pbLink) n.parentNode.replaceChild(n.pbLink, n); });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-pbvid]'), f; if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !/^https?:/.test(a.baseURI)) return;   // strona otwarta z dysku: YouTube odmawia odtwarzania w ramce, więc zostaje zwykły link
    e.preventDefault(); f = document.createElement('iframe'); f.src = a.getAttribute('data-pbvid'); f.title = a.getAttribute('aria-label'); f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin'; f.setAttribute('data-pbemb', ''); f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000'; f.pbLink = a; a.parentNode.replaceChild(f, a); f.focus();
  });
  tick(); setInterval(tick, 400);
}
const mediaInner = () => `${pbMedia}\npbMedia();`;
pbMedia(() => ui.live);

PB.register('media', {
  name:'Wideo i dźwięk', pl:'Wideo i dźwięk (YouTube, Vimeo lub plik)', icon:'media', group:'Tekst i media',
  caps:{ text:1, frame:1, editable:false },
  defaults: { w:400, h:225, src:'', label:'', mediaKind:'video', fit:'contain', bgColor:'#0f172a', textColor:'#ffffff', fontSize:14, borderWidth:0, borderColor:'#cbd5e1', radius:8 },
  acts:['med'],
  onAction(els, act, p, v) {
    const e = els[0]; if (!e || e.type !== 'media') return;
    if (p === 'file') { mediaPick(e.id); return; }
    if (p === 'cover') { mediaCover(e.id); return; }
    if (p === 'kind') { const was = medAudio(e); e.mediaKind = v === 'audio' ? 'audio' : 'video'; if (was !== medAudio(e)) e.h = medAudio(e) ? 54 : Math.round(e.w * 9 / 16); return true; }
    if (p === 'nocover') { delete e.poster; return true; }
    if (p === 'nofile') { e.src = ''; ['poster', 'fileName', 'fileSize'].forEach(k => delete e[k]); return true; }
  },
  render(el, c) {
    const { attrs, common, T, frame, o, live, exp, pos } = c, on = (live || exp) && !o.snap && !o.seal, S = medSrc(el, exp), aud = medAudio(el) && S.k !== 'embed';
    const rel = /position/.test(pos || '') ? '' : 'position:relative;', fill = 'position:absolute;inset:0;width:100%;height:100%;', name = el.ariaLabel || el.label || (/^pl/i.test(panelLoc()) ? (aud ? 'Dźwięk' : 'Wideo') : aud ? 'Audio' : 'Video');   // trafia na stronę, więc w języku panelu
    const wrap = s => `<div${attrs} style="${common}${rel}${T}${aud ? '' : frame}overflow:hidden;">${s}</div>`, fit = el.fit === 'cover' ? 'cover' : 'contain', pic = el.poster ? imgSrc({ src:el.poster }, exp) : '';
    if (on && S.k === 'file') {
      const more = `${el.medLoop ? ' loop' : ''} data-pbmed aria-label="${esc(name)}" src="${esc(S.url)}"`;
      return wrap(aud ? `<audio controls preload="metadata"${more} style="display:block;width:100%;height:100%;"></audio>`
        : `<video controls playsinline preload="metadata"${el.medAuto ? ' muted data-pbauto' : ''}${pic ? ` poster="${esc(pic)}"` : ''}${more} style="${fill}object-fit:${fit};"></video>`);
    }
    if (aud) {   // rysunek zamiast odtwarzacza
      return wrap(`<div style="${fill}box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:0 16px;background:#f1f3f4;color:#202124;border-radius:999px;font-size:13px;"><svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true" style="flex:none;"><path d="M1 1v14l12-7z" fill="#202124"/></svg>` +
        (el.label ? `<span style="flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">${esc(el.label)}</span>` : '<span style="flex:none;">0:00</span><span style="flex:1;height:4px;border-radius:2px;background:#c4c7c9;"></span>') + '</div>');
    }
    const r = Math.max(12, Math.min(32, Math.min(el.w, el.h) * .18)), t = el.label || (!pic && S.name) || (!S.k && !on && !o.snap && !o.seal ? PB.i18n.t('Wideo') : '');
    const face = (pic ? `<img src="${esc(pic)}" alt="" style="${fill}object-fit:${fit};">` : '') +
      `<svg width="${r * 2}" height="${r * 2}" viewBox="0 0 64 64" aria-hidden="true" style="position:absolute;left:calc(50% - ${r}px);top:calc(50% - ${r}px);"><circle cx="32" cy="32" r="31" fill="#000000" fill-opacity=".6" stroke="#ffffff" stroke-width="2"/><path d="M25 19v26l21-13z" fill="#ffffff"/></svg>` +
      (t && !pic ? `<span style="position:absolute;left:12px;right:12px;bottom:10px;text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">${esc(t)}</span>` : '');
    const link = S.k === 'embed' ? S.url : S.k === 'file' && /^https?:/i.test(S.url) ? S.url : '';   // w PDF okładka jest linkiem do filmu
    return wrap(link && (on || o.seal) ? `<a href="${esc(link)}" target="_blank" rel="noopener"${on ? ` data-pbvid="${esc(S.emb)}"` : ''} aria-label="${esc(name)}" style="${fill}display:block;color:inherit;text-decoration:none;">${face}</a>` : face);
  },
  inspector(e, F) {
    const own = String(e.src).startsWith('pbimg:'), S = medSrc(e), aud = medAudio(e) && S.k !== 'embed', tip = s => `<p class="text-[10px] leading-snug text-ink-500">${s}</p>`, warn = s => `<p class="text-[11px] leading-snug text-amber-400" role="status">⚠ ${s}</p>`;
    const kind = (k, n) => `<button class="btn flex-1 justify-center${aud === (k === 'audio') ? ' btn-on' : ''}" data-act="med:kind:${k}" aria-pressed="${aud === (k === 'audio')}">${n}</button>`;
    return (S.k === 'embed' ? '' : `<div class="flex gap-2">${kind('video', 'Wideo')}${kind('audio', 'Dźwięk')}</div>`) +
      (own ? `<p class="text-[11px] leading-snug text-ink-400"><span>Plik zapisany w projekcie:</span> <span data-no-i18n>${esc(e.fileName || '')}${e.fileSize ? ' (' + medSize(e.fileSize) + ')' : ''}</span></p>` + (S.k ? '' : warn('Brakuje tego pliku – wczytaj go jeszcze raz.'))
        : F.text('Link do filmu lub pliku', 'src', e.src, { ph:'https://www.youtube.com/watch?v=…' }) +
          (S.k === 'bad' ? warn('To nie jest link do jednego filmu. Skopiuj adres ze strony filmu.') : S.k === 'file' && !MED_MIME[medExt(S.url)] ? warn('Adres musi prowadzić wprost do pliku, np. .mp4 lub .mp3. Zwykła strona się nie odtworzy.') : '')) +
      `<div class="flex gap-2"><button class="btn flex-1 justify-center" data-act="med:file" title="MP4, WebM, MP3, M4A, WAV lub OGG, do 20 MB. Plik jest zapisywany w projekcie i działa bez internetu.">${ic('upload')} Wczytaj plik z dysku…</button>${own ? `<button class="btn" data-act="med:nofile" title="Usuń plik z elementu" aria-label="Usuń plik z elementu">${ic('trash', 'w-3.5 h-3.5')}</button>` : ''}</div>` +
      F.text('Tytuł', 'label', e.label) +
      (aud ? '' : `<div class="flex gap-2"><button class="btn flex-1 justify-center" data-act="med:cover" title="Obraz widoczny przed odtworzeniem oraz w PDF i na obrazach">${ic('image')} ${e.poster ? 'Zmień okładkę…' : 'Dodaj okładkę…'}</button>${e.poster ? `<button class="btn" data-act="med:nocover" title="Usuń okładkę" aria-label="Usuń okładkę">${ic('trash', 'w-3.5 h-3.5')}</button>` : ''}</div>` +
        F.select('Dopasowanie obrazu', 'fit', e.fit, [['contain', 'Zmieść całość'], ['cover', 'Wypełnij (przytnij)']])) +
      (S.k === 'embed' ? tip('Film wczytuje się dopiero po kliknięciu i potrzebuje internetu. Gdy strona jest otwarta z dysku, a nie z internetu, film otwiera się w nowej karcie.')
        : F.check('Odtwarzaj w kółko', 'medLoop', e.medLoop) + (aud ? '' : F.check('Zacznij od razu, bez dźwięku', 'medAuto', e.medAuto))) +
      tip('Odtwarzanie działa w Podglądzie, prezentacji i na zapisanej stronie. W PDF i na obrazach widać okładkę.');
  }
});
// adres decyduje, które ustawienia mają sens, więc po jego zmianie panel rysuje się od nowa
document.addEventListener('change', e => { const t = e.target, x = t.dataset && t.dataset.prop === 'src' && t.closest('#inspector') && selected()[0]; if (x && x.type === 'media') { if (MED_MIME[medExt(x.src)] && /^audio/.test(MED_MIME[medExt(x.src)]) !== medAudio(x)) PB.widgets.media.onAction([x], 'med', 'kind', medAudio(x) ? 'video' : 'audio'); setTimeout(refresh, 0); } });

/* ---------- plik z dysku ---------- */
const medKey = k => k + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/* sprawdza, czy przeglądarka odtworzy plik, i robi okładkę z klatki filmu */
function mediaProbe(url, aud) {
  return new Promise((ok, no) => {
    const v = document.createElement(aud ? 'audio' : 'video'), end = (f, x) => { clearTimeout(t); v.onerror = v.onloadedmetadata = v.onseeked = null; v.removeAttribute('src'); v.load(); f(x); }; let t = setTimeout(() => end(no, new Error('timeout')), 15000);
    v.muted = true; v.preload = 'auto'; v.playsInline = true; v.onerror = () => end(no, v.error);
    v.onloadedmetadata = () => {
      if (aud) return end(ok, {}); const w = v.videoWidth, h = v.videoHeight; if (!w || !h) return end(ok, { audio:true });   // np. .webm z samym dźwiękiem
      clearTimeout(t); t = setTimeout(() => end(ok, { w, h }), 5000);   // bez klatki też jest dobrze, tylko bez okładki
      v.onseeked = () => { const k = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); let poster = ''; try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); poster = c.toDataURL('image/jpeg', .85); } catch {} end(ok, { w, h, poster }); };
      v.currentTime = Number.isFinite(v.duration) ? Math.min(1, v.duration / 3) : .1;
    };
    v.src = url;
  });
}
async function mediaAdd(file, id, at) {
  const mime = file && medType(file); if (!mime) return toast('To nie jest plik wideo ani dźwięku');
  if (file.size > MED_MAX * 1048576) return toast('Plik jest za duży (limit 20 MB). Większy film umieść w internecie i wklej link.');
  let info, aud = /^audio/.test(mime); const url = URL.createObjectURL(file.type === mime ? file : new Blob([file], { type:mime }));
  try { info = await mediaProbe(url, aud); } catch { return toast('Przeglądarka nie odtworzy tego pliku – zapisz go jako MP4 (H.264) lub MP3'); } finally { URL.revokeObjectURL(url); }
  if (info.audio) aud = true;
  try {
    const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); }), key = medKey('med'), pic = info.poster ? medKey('img') : '';
    regImg(key, `data:${mime};base64,` + data.slice(data.indexOf(',') + 1)); if (pic) regImg(pic, info.poster);
    try { await imgStore([key, ...(pic ? [pic] : [])]); } catch { toast('Przeglądarka nie zapamięta tego pliku – zapisz projekt do pliku'); }   // najpierw baza: autozapis nie zmieściłby takiego pliku
    let e = id && byId(id); if (id && !e) return; const fresh = !e, wasAud = e && medAudio(e);
    if (fresh) { e = mk('media'); elements.push(e); }
    Object.assign(e, { src:'pbimg:' + key, fileName:file.name || '', fileSize:file.size, mediaKind:aud ? 'audio' : 'video' }); if (pic) e.poster = 'pbimg:' + pic; else delete e.poster;
    if (aud) { if (fresh || !wasAud) e.h = 54; } else if (info.w) { if (fresh) e.w = Math.min(e.w, Math.round(panel.width * .9)); e.h = Math.max(8, Math.round(e.w * info.h / info.w)); if (fresh && e.h > panel.height * .9) { e.w = Math.max(8, Math.round(e.w * panel.height * .9 / e.h)); e.h = Math.round(panel.height * .9); } }
    if (fresh) { e.x = Math.max(0, Math.round((at ? at.x : panel.width / 2) - e.w / 2)); e.y = Math.max(0, Math.round((at ? at.y : panel.height / 2) - e.h / 2)); }
    commit(); if (fresh) setSel([e.id]); refresh(); toast('Wczytano plik');
  } catch (err) { console.error(err); toast('Nie udało się wczytać pliku'); }
}
const medInput = (accept, fn) => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.onchange = () => { if (inp.files[0]) fn(inp.files[0]); }; inp.click(); };
const mediaPick = id => medInput('video/*,audio/*,' + Object.keys(MED_MIME).map(x => '.' + x).join(','), f => mediaAdd(f, id));
const mediaCover = id => medInput('image/*', async f => {
  try { const { url } = await imgRead(f, 1920), key = medKey('img'), e = byId(id); if (!e) return; regImg(key, url); e.poster = 'pbimg:' + key; commit(); refresh(); } catch { toast('Nie udało się wczytać obrazu'); }
});
