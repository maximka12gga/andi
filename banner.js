/* Розмітка банера: однакова на сайті й у перегляді адмінки */
function bannerHTML(b, esc, root = '', tag = b.link ? 'a' : 'div') {
  const n = (v, d) => Number.isFinite(+v) && v !== undefined ? +v : d, tx = n(b.tx, 0), ty = n(b.ty, 100), plate = b.plate === undefined ? '#000000' : b.plate;
  return `<${tag} class="ban"${tag === 'a' ? ` href="${esc(b.link)}"` : ''} style="background:${esc(b.bg || '#ffffff')};--ts:${n(b.ts, 1)}"><img src="${root}${esc(b.img)}" alt="${esc(b.title)}" draggable="false" style="transform:translate(${n(b.px, 0)}%,${n(b.py, 0)}%) scale(${n(b.pz, 1)})">${b.title || b.text ? `<span style="left:${tx}%;top:${ty}%;transform:translate(-${tx}%,-${ty}%);color:${esc(b.ink || '#ffffff')};${plate ? `background:${esc(plate)}` : ''}">${b.title ? `<b>${esc(b.title)}</b>` : ''}${esc(b.text)}</span>` : ''}</${tag}>`;
}
