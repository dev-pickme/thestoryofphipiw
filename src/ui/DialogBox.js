import { el, img } from './dom.js';
import { manifest } from '../assets/manifest.js';
import { Button } from './Button.js';
import { audio } from '../core/Audio.js';
export function DialogBox(root, manager) {
 const box = el('section', 'dialog-box'), name = el('div', 'speaker'), icon = img(manifest.narratorIcon), label = el('span'), text = el('p', 'dialog-text'), next = Button('Lanjutkan', advance, 'dialog-next');
 name.append(icon, label); box.append(name, text, next); root.append(box);
 let full = '', count = 0, after = () => {}, timer;
 function reveal() { clearInterval(timer); count = full.length; text.textContent = full; next.hidden = false; }
 function advance() { if (manager.paused || manager.transitioning) return; audio.unlock(); audio.stopDialogue(); if (count < full.length) reveal(); else after(); }
 function key(e) {
  if (e.repeat || manager.paused || manager.transitioning || e.target.closest('#global, #modal')) return;
  if (e.code === 'Space' || (e.code === 'Enter' && !e.target.closest('button'))) { e.preventDefault(); advance(); }
 }
 function tap(e) { if (!e.target.closest('button,input')) advance(); }
 function visibility() { if (document.hidden) audio.stopDialogue(); }
 root.addEventListener('click', tap); document.addEventListener('keydown', key); document.addEventListener('visibilitychange', visibility);
 return {
  show(speaker, line, onNext, iconKey) {
   clearInterval(timer); audio.stopDialogue(); const voice = iconKey === 'maleHalf' ? 'male' : iconKey === 'femaleHalf' ? 'female' : 'narrator';
   name.className = 'speaker ' + voice; label.textContent = speaker; icon.src = manifest[iconKey] || manifest.narratorIcon; full = line; count = 0; text.textContent = ''; text.setAttribute('aria-label', full); after = onNext; next.hidden = true;
   timer = setInterval(() => {
    if (!manager.paused && !manager.transitioning && !document.hidden && count < full.length) {
     text.textContent = full.slice(0, ++count); audio.talk(full[count - 1], voice);
     if (count === full.length) { clearInterval(timer); next.hidden = false; }
    }
   }, 24);
  },
  destroy() { clearInterval(timer); audio.stopDialogue(); root.removeEventListener('click', tap); document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', visibility); }
 };
}

