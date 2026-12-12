import { el, img } from './dom.js';
import { manifest } from '../assets/manifest.js';
import { Button } from './Button.js';
import { audio } from '../core/Audio.js';
export function DialogBox(root, manager) {
 const box = el('section', 'dialog-box'), name = el('div', 'speaker'), icon = img(manifest.narratorIcon), label = el('span'), text = el('p', 'dialog-text'), next = Button('Lanjutkan', advance, 'dialog-next');
 name.append(icon, label); box.append(name, text, next); root.append(box);
 let full = '', count = 0, after = () => {}, timer;
 function advance() { if (manager.paused) return; audio.stopDialogue(); if (count < full.length) { count = full.length; text.textContent = full; } else after(); }
 function key(e) { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !manager.paused && !e.target.closest('#global, #modal')) { e.preventDefault(); advance(); } }
 document.addEventListener('keydown', key);
 function visibility() { if (document.hidden) audio.stopDialogue(); }
 document.addEventListener('visibilitychange', visibility);
 return {
  show(speaker, line, onNext, iconKey) { clearInterval(timer); audio.stopDialogue(); const voice = iconKey === 'maleHalf' ? 'male' : iconKey === 'femaleHalf' ? 'female' : 'narrator'; name.className = 'speaker ' + voice; label.textContent = speaker; icon.src = manifest[iconKey] || manifest.narratorIcon; full = line; count = 0; text.textContent = ''; text.setAttribute('aria-label', full); after = onNext;
   timer = setInterval(() => { if (!manager.paused && !document.hidden && count < full.length) { text.textContent = full.slice(0, ++count); audio.talk(full[count - 1], voice); if (count === full.length) clearInterval(timer); } }, 24);
  },
  destroy() { clearInterval(timer); audio.stopDialogue(); document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', visibility); }
 };
}

