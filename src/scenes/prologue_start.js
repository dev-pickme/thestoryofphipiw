import { dialogScene } from './dialog.js';
import { background } from './helpers.js';
import { el } from '../ui/dom.js';
import { manifest } from '../assets/manifest.js';
import { GameState } from '../core/GameState.js';
import lines from '../data/dialogs/prologue_start.json';
export default manager => {
 let raf, inner;
 const begin = () => { GameState.flags.prologueTitleSeen = true; manager.root.replaceChildren(); inner = dialogScene(lines, 'prologue_room')(manager); inner.enter(); };
 return { enter() {
  if (GameState.flags.prologueTitleSeen) { begin(); return; }
  background(manager.root, 'prologue_first');
  const clouds = el('div', 'prologue-clouds'); clouds.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 6; i++) { const cloud = el('img', 'prologue-cloud prologue-cloud-' + i); cloud.src = manifest.cloudPrologue; clouds.append(cloud); }
  manager.root.append(clouds, el('h1', 'prelude-title', 'Prologue'));
  let last = performance.now(), elapsed = 0;
  function frame(now) { if (!manager.paused && !document.hidden) elapsed += Math.min(now - last, 100); last = now; if (elapsed >= 1200) begin(); else raf = requestAnimationFrame(frame); }
  raf = requestAnimationFrame(frame);
 }, exit() { cancelAnimationFrame(raf); inner?.exit(); } };
};
