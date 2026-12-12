import { scene, withHUD } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { grantSalary, bus, GameState } from '../core/GameState.js';
import { manifest } from '../assets/manifest.js';
import { save } from '../core/Save.js';
export default scene((m, root) => {
 root.classList.add('cream'); const amount = grantSalary(); save(); bus.emit('change', GameState);
 const number = el('p', 'salary-amount', '+0'); root.append(el('h1', 'loading-title', 'Gajian'), el('p', 'loading-subtitle', 'kamu menerima uang gajian'), img(manifest.moneyIcon, 'salary-art'), number, Button('Ambil Gaji', () => m.go('story_room'), 'start-button'));
 const start = performance.now(); let raf; function frame(now) { const p = Math.min(1, (now - start) / 800); number.textContent = '+' + Math.floor(amount * p).toLocaleString('id-ID'); if (p < 1) raf = requestAnimationFrame(frame); } raf = requestAnimationFrame(frame);
 return withHUD(root, () => cancelAnimationFrame(raf));
});

