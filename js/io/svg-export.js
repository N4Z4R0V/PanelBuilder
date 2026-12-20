'use strict';
/* PanelBuilder – wektorowy eksport SVG.
   Zwykły panelSvg() wkłada cały panel w <foreignObject>, którego nie czytają Inkscape, Illustrator ani Figma.
   Tu każdy element jest zamieniany na natywne <rect>, <text>, <image> i <svg>; zmierzony układ (pozycje, łamanie wierszy)
   bierzemy z prawdziwego DOM-u. Element, którego nie umiemy wiernie zamienić (cienie, filtry, tabele itp.), zostaje
   w <foreignObject> – dzięki temu eksport nigdy nic nie gubi. */

const SVGX_TAGS = new Set(['DIV', 'SPAN', 'B', 'I', 'U', 'STRONG', 'EM', 'P', 'BR', 'SMALL', 'SUB', 'SUP', 'A', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BUTTON', 'LABEL']);
const svgxNum = n => Math.round(n * 100) / 100;
const svgxEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// kolor „rgba(r,g,b,a)” → [kolor, krycie]; null = przezroczysty
function svgxColor(c) {
  const m = /^rgba?\(([^)]+)\)$/.exec((c || '').trim()); if (!m) return c && c !== 'transparent' ? [c, 1] : null;
  const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat), a = p.length > 3 ? p[3] : 1;
  return a <= 0 ? null : ['rgb(' + Math.round(p[0]) + ',' + Math.round(p[1]) + ',' + Math.round(p[2]) + ')', a];
}
const svgxFill = (c, attr) => { const k = svgxColor(c); return k ? ` ${attr}="${k[0]}"` + (k[1] < 1 ? ` ${attr}-opacity="${svgxNum(k[1])}"` : '') : ''; };

// zamienia poddrzewo DOM (już wstawione do dokumentu) na SVG; zwraca null, gdy coś jest nieobsługiwane
function svgxWalk(node, base) {
  if (node.nodeType === 3) {
    const txt = node.nodeValue; if (!txt.trim()) return '';
    const cs = getComputedStyle(node.parentNode);
    if (cs.textTransform !== 'none' || cs.writingMode !== 'horizontal-tb') return null;
    // wiersze: grupujemy znaki po pionowej pozycji, każdy wiersz to osobny <text>
    const rg = document.createRange(), lines = [];
    for (let i = 0; i < txt.length; i++) {
      rg.setStart(node, i); rg.setEnd(node, i + 1);
      const r = rg.getClientRects()[0]; if (!r || (!r.width && txt[i] !== ' ')) continue;
      const mid = r.top + r.height / 2, L = lines.find(l => Math.abs(l.mid - mid) < r.height / 3);
      if (L) { L.s += txt[i]; L.right = Math.max(L.right, r.right); } else lines.push({ mid, left: r.left, right: r.right, s: txt[i], h: r.height });
    }
    const col = svgxColor(cs.color), deco = cs.textDecorationLine !== 'none' ? ` text-decoration="${cs.textDecorationLine}"` : '';
    const ls = parseFloat(cs.letterSpacing);
    return lines.map(L => {
      const s = L.s.replace(/\s+$/, ''); if (!s.trim()) return '';
      return `<text x="${svgxNum(L.left - base.x)}" y="${svgxNum(L.mid - base.y)}" dominant-baseline="central" xml:space="preserve" font-family="${svgxEsc(cs.fontFamily)}" font-size="${cs.fontSize}" font-weight="${cs.fontWeight}"` +
        (cs.fontStyle !== 'normal' ? ` font-style="${cs.fontStyle}"` : '') + (ls ? ` letter-spacing="${svgxNum(ls)}"` : '') + deco + svgxFill(cs.color, 'fill') + (col ? '' : ' fill="none"') + `>${svgxEsc(s)}</text>`;
    }).join('');
  }
  if (node.nodeType !== 1) return '';
  const tag = node.tagName.toUpperCase(), cs = getComputedStyle(node);
  if (cs.display === 'none' || cs.visibility === 'hidden') return '';
  const r = node.getBoundingClientRect(), x = svgxNum(r.left - base.x), y = svgxNum(r.top - base.y);
  if (tag === 'svg' || node instanceof SVGSVGElement) {
    const c = node.cloneNode(true); c.removeAttribute('style'); c.removeAttribute('aria-hidden');
    ['x', 'y', 'width', 'height'].forEach(a => c.removeAttribute(a));
    c.setAttribute('x', x); c.setAttribute('y', y); c.setAttribute('width', svgxNum(r.width)); c.setAttribute('height', svgxNum(r.height));
    c.setAttribute('overflow', 'visible'); c.setAttribute('color', cs.color);
    return new XMLSerializer().serializeToString(c);
  }
  if (tag === 'IMG') {
    const src = node.getAttribute('src') || ''; if (!src || parseFloat(cs.borderTopLeftRadius) > 0) return null;
    const fit = cs.objectFit, par = fit === 'cover' ? 'xMidYMid slice' : fit === 'contain' || fit === 'scale-down' ? 'xMidYMid meet' : 'none';
    return `<image x="${x}" y="${y}" width="${svgxNum(r.width)}" height="${svgxNum(r.height)}" href="${svgxEsc(src)}" preserveAspectRatio="${par}"/>`;
  }
  if (!SVGX_TAGS.has(tag)) return null;
  if (cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || cs.filter !== 'none' || cs.transform !== 'none' || cs.clipPath !== 'none' || cs.mixBlendMode !== 'normal' || cs.textShadow !== 'none' || cs.backdropFilter !== 'none' || cs.maskImage !== 'none' || cs.animationName !== 'none') return null;   // efekty, których SVG nie odda wiernie – zostaje foreignObject
  let out = '';
  const bw = ['Top', 'Right', 'Bottom', 'Left'].map(s => parseFloat(cs['border' + s + 'Width']) || 0), bs = cs.borderTopStyle;
  const hasBorder = bw.some(Boolean) && bs !== 'none';
  if (hasBorder && (bw.some(w => w !== bw[0]) || !['solid', 'dashed', 'dotted'].includes(bs))) return null;
  const bg = svgxColor(cs.backgroundColor);
  if (bg || hasBorder) {
    const rad = parseFloat(cs.borderTopLeftRadius) || 0, h = hasBorder ? bw[0] / 2 : 0;
    out += `<rect x="${svgxNum(r.left - base.x + h)}" y="${svgxNum(r.top - base.y + h)}" width="${svgxNum(Math.max(0, r.width - 2 * h))}" height="${svgxNum(Math.max(0, r.height - 2 * h))}"` +
      (rad ? ` rx="${svgxNum(Math.max(0, rad - h))}"` : '') + (bg ? svgxFill(cs.backgroundColor, 'fill') : ' fill="none"') +
      (hasBorder ? svgxFill(cs.borderTopColor, 'stroke') + ` stroke-width="${bw[0]}"` + (bs === 'dashed' ? ` stroke-dasharray="${bw[0] * 3} ${bw[0] * 2}"` : bs === 'dotted' ? ` stroke-dasharray="${bw[0]} ${bw[0]}"` : '') : '') + '/>';
  }
  for (const ch of node.childNodes) { const s = svgxWalk(ch, base); if (s === null) return null; out += s; }
  const op = parseFloat(cs.opacity);
  return op < 1 ? `<g opacity="${svgxNum(op)}">${out}</g>` : out;
}

// buduje wektorowy SVG panelu; zwraca { svg, vec, total } (vec = ile elementów zamieniono na natywny SVG)
function panelSvgVector(list, bgOn) {
  const W = panel.width, H = panel.height, host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:fixed;left:-99999px;top:0;width:${W}px;height:${H}px;overflow:hidden;font-family:'Segoe UI',Arial,sans-serif;pointer-events:none;`;
  document.body.appendChild(host);
  let body = '', vec = 0;
  try {
    list.forEach(e => {
      const html = () => controlHtml(e, { exp: true, snap: true, animT: null, pos: `position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;${e.rot ? `transform:rotate(${e.rot}deg);` : ''}` });
      let g = null;
      host.innerHTML = html();
      const root = host.firstElementChild;
      if (root) {
        // pomiar bez obrotu: obrót nakładamy później transformacją grupy
        root.style.transform = '';
        const rr = root.getBoundingClientRect(), s = svgxWalk(root, { x: rr.left - e.x, y: rr.top - e.y });
        if (s !== null) g = `<g id="${svgxEsc(e.id)}"` + (e.rot ? ` transform="rotate(${e.rot} ${svgxNum(e.x + e.w / 2)} ${svgxNum(e.y + e.h / 2)})"` : '') + `>${s}</g>`;
      }
      if (g) { body += g; vec++; return; }
      // zapas: ten element jako HTML w foreignObject (z obrotem, jak w zwykłym eksporcie)
      host.innerHTML = html();
      body += `<foreignObject x="0" y="0" width="${W}" height="${H}">${new XMLSerializer().serializeToString(host.firstElementChild)}</foreignObject>`;
    });
  } finally { host.remove(); }
  const bg = bgOn ? `<rect width="${W}" height="${H}"${svgxFill(safeColor(panel.bgColor, '#fff'), 'fill')}/>` : '';
  return { vec, total: list.length, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="'Segoe UI',Arial,sans-serif">${bg}${body}</svg>` };
}
