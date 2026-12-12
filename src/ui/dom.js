export function el(tag, className = '', text = '') { const node = document.createElement(tag); node.className = className; if (text) node.textContent = text; return node; }
export function img(src, className = '', alt = '') { const node = el('img', className); node.src = src; node.alt = alt; node.draggable = false; return node; }
export const rupiah = n => 'Rp' + n.toLocaleString('id-ID');

