import { img, el } from '../ui/dom.js';
import { manifest } from '../assets/manifest.js';
import { HUD } from '../ui/HUD.js';
export function background(root, key) { const node = img(manifest[key], 'background'); root.prepend(node); return node; }
export function menuBackground(root) {
 background(root, 'menuBackground');
 const clouds = el('div', 'menu-clouds'); clouds.setAttribute('aria-hidden', 'true');
 for (let i = 0; i < 6; i++) clouds.append(img(manifest.menuCloud, 'menu-cloud cloud-' + i));
 root.append(clouds);
}
export function heading(root, text, cls = '') { const node = el('h1', 'screen-heading ' + cls, text); root.append(node); return node; }
export function scene(setup) { return manager => { let cleanup; return { enter() { manager.root.className = ''; cleanup = setup(manager, manager.root); }, exit() { cleanup?.(); } }; }; }
export function withHUD(root, cleanup) { const off = HUD(root); return () => { off(); cleanup?.(); }; }

