import { el } from './dom.js';
export function Menu(...buttons) { const node = el('nav', 'menu'); node.setAttribute('aria-label', 'Menu utama'); node.append(...buttons); return node; }

