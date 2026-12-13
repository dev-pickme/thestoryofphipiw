import { scene } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { HUD } from '../ui/HUD.js';
import { prepareSalary, grantSalary, bus, GameState } from '../core/GameState.js';
import { manifest } from '../assets/manifest.js';
import { save } from '../core/Save.js';
import { audio } from '../core/Audio.js';
export default scene((m, root) => {
 root.classList.add('cream'); const amount = prepareSalary(); save();
 let displayedMoney = GameState.money, raf, elapsed = 0, last, claimed = false;
 const offHUD = HUD(root, { money: () => displayedMoney });
 const number = el('p', 'salary-amount', '+' + amount.toLocaleString('id-ID')), art = img(manifest.moneyIcon, 'salary-art');
 const button = Button('Ambil Gaji', () => {
  if (claimed) return;
  if (('salary:' + GameState.currentMonth) in GameState.flags) { m.go('story_room'); return; }
  claimed = true; button.disabled = true;
  const previousMoney = GameState.money; grantSalary(); save();
  const flight = el('div', 'salary-transfer'); flight.append(img(manifest.moneyIcon), el('span', '', '+' + amount.toLocaleString('id-ID'))); root.append(flight); art.style.opacity = '.25';
  last = performance.now();
  function animate(now) {
   const dt = Math.min(now - last, 100); last = now;
   if (!m.paused && !document.hidden) elapsed += dt;
   const progress = Math.min(1, elapsed / 1200), t = 1 - Math.pow(1 - progress, 3);
   const x = 960 + (325 - 960) * t, y = 480 + (65 - 480) * t - Math.sin(Math.PI * t) * 100;
   flight.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) scale(' + (1 - .4 * t) + ')';
   const received = Math.round(amount * Math.max(0, (progress - .35) / .65));
   displayedMoney = previousMoney + received; number.textContent = '+' + (amount - received).toLocaleString('id-ID'); bus.emit('change', GameState);
   if (progress < 1) raf = requestAnimationFrame(animate);
   else { displayedMoney = GameState.money; bus.emit('change', GameState); audio.sfx('heart'); flight.remove(); m.go('story_room'); }
  }
  raf = requestAnimationFrame(animate);
 }, 'start-button');
 root.append(el('h1', 'loading-title', 'Gajian'), el('p', 'loading-subtitle', 'kamu menerima uang gajian'), art, number, button);
 return () => { offHUD(); cancelAnimationFrame(raf); };
});

