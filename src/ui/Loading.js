import { el, img } from './dom.js';
import { manifest } from '../assets/manifest.js';
export function Loading(root, { title, subtitle, asset, seconds, manager, done }) {
 root.classList.add('cream');
 const heading = el('h1', 'loading-title', title), sub = el('p', 'loading-subtitle', subtitle), pic = img(manifest[asset], 'loading-art ' + (asset.endsWith('working') ? 'working' : asset.endsWith('_run') ? 'run-character' : 'together')), bar = el('div', 'loading-bar'), fill = el('div', 'loading-fill');
 bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', title); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100'); bar.append(fill); root.append(heading, sub, pic, bar);
 let elapsed = 0, previous = performance.now(), raf;
 function frame(now) { const dt = Math.min((now - previous) / 1000, .1); previous = now; if (!manager.paused && !document.hidden) elapsed += dt; const ratio = Math.min(1, elapsed / seconds); fill.style.width = ratio * 100 + '%'; bar.setAttribute('aria-valuenow', Math.round(ratio * 100)); if (ratio < 1) raf = requestAnimationFrame(frame); else done(); }
 raf = requestAnimationFrame(frame); return () => { cancelAnimationFrame(raf); root.classList.remove('cream'); };
}

