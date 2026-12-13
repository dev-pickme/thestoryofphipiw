import { el, img } from './dom.js';
import { manifest } from '../assets/manifest.js';
import { Button } from './Button.js';
import { audio } from '../core/Audio.js';
import { GameState } from '../core/GameState.js';
import { saveSettings } from '../core/Save.js';
export function DialogBox(root, manager) {
 const box = el('section', 'dialog-box'), name = el('div', 'speaker'), icon = img(manifest.narratorIcon), label = el('span'), text = el('p', 'dialog-text'), next = Button('Percepat', advance, 'dialog-next');
 const controls = el('div', 'dialog-controls'), autoLabel = el('label', 'dialog-auto'), auto = el('input');
 auto.type = 'checkbox'; auto.checked = GameState.settings.autoDialog; autoLabel.append(auto, el('span', '', 'Otomatis')); controls.append(autoLabel, next);
 auto.addEventListener('change', () => { GameState.settings.autoDialog = auto.checked; idle = 0; saveSettings(); audio.unlock(); });
 name.append(icon, label); box.append(name, text, controls); root.append(box);
 let full = '', count = 0, after = () => {}, timer, idle = 0;
 function reveal() { count = full.length; text.textContent = full; next.textContent = 'Lanjutkan'; idle = 0; }
 function advance() { if (manager.paused || manager.transitioning) return; audio.unlock(); audio.stopDialogue(); if (count < full.length) reveal(); else { idle = 0; after(); } }
 function key(e) {
  if (e.repeat || manager.paused || manager.transitioning || e.target.closest('#global, #modal, input')) return;
  if (e.code === 'Space' || (e.code === 'Enter' && !e.target.closest('button'))) { e.preventDefault(); advance(); }
 }
 function tap(e) { if (!e.target.closest('button,input,label')) advance(); }
 function visibility() { if (document.hidden) audio.stopDialogue(); }
 root.addEventListener('click', tap); document.addEventListener('keydown', key); document.addEventListener('visibilitychange', visibility);
 return {
  show(speaker, line, onNext, iconKey) {
   clearInterval(timer); audio.stopDialogue(); const voice = iconKey === 'maleHalf' ? 'male' : iconKey === 'femaleHalf' ? 'female' : 'narrator';
   name.className = 'speaker ' + voice; label.textContent = speaker; icon.src = manifest[iconKey] || manifest.narratorIcon; full = line; count = 0; idle = 0; text.textContent = ''; text.setAttribute('aria-label', full); after = onNext; next.textContent = 'Percepat';
   timer = setInterval(() => {
    if (manager.paused || manager.transitioning || document.hidden || innerWidth < innerHeight) return;
    if (count < full.length) {
     text.textContent = full.slice(0, ++count); audio.talk(full[count - 1], voice);
     if (count === full.length) next.textContent = 'Lanjutkan';
    } else if (auto.checked) {
     idle += 24;
     if (idle >= Math.max(1600, Math.min(3500, full.length * 16))) { idle = 0; advance(); }
    }
   }, 24);
  },
  destroy() { clearInterval(timer); audio.stopDialogue(); root.removeEventListener('click', tap); document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', visibility); }
 };
}
