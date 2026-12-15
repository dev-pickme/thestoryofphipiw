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
 const history = el('section', 'dialog-history'); history.hidden = true; history.setAttribute('aria-label', 'Riwayat dialog'); history.tabIndex = 0;
 const log = Button('☰', () => { history.hidden = !history.hidden; log.setAttribute('aria-expanded', String(!history.hidden)); history.scrollTop = history.scrollHeight; }, 'log-dialog'); log.setAttribute('aria-label', 'Log dialog'); log.setAttribute('aria-expanded', 'false'); root.append(history, log);
 history.addEventListener('click', e => e.stopPropagation());
 let historyLine;
 let full = '', count = 0, after = () => {}, timer, idle = 0;
 function reveal() { count = full.length; text.textContent = full; if (historyLine) historyLine.textContent = full; next.textContent = 'Lanjutkan'; idle = 0; }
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
   const wasAtBottom = history.scrollHeight - history.scrollTop - history.clientHeight < 24;
   const entry = el('article'); entry.append(el('small', '', speaker)); historyLine = el('p'); entry.append(historyLine); history.append(entry); log.classList.add('has-history');
   if (wasAtBottom) history.scrollTop = history.scrollHeight;
   clearInterval(timer); audio.stopDialogue(); const voice = iconKey === 'maleHalf' ? 'male' : iconKey === 'femaleHalf' ? 'female' : 'narrator';
   name.className = 'speaker ' + voice; label.textContent = speaker; icon.src = manifest[iconKey] || manifest.narratorIcon; full = line; count = 0; idle = 0; text.textContent = ''; text.setAttribute('aria-label', full); after = onNext; next.textContent = 'Percepat';
   timer = setInterval(() => {
    if (manager.paused || manager.transitioning || document.hidden || innerWidth < innerHeight) return;
    if (count < full.length) {
     text.textContent = full.slice(0, ++count); historyLine.textContent = text.textContent; audio.talk(full[count - 1], voice);
     if (count === full.length) next.textContent = 'Lanjutkan';
    } else if (auto.checked) {
     idle += 24;
     if (idle >= Math.max(1600, Math.min(3500, full.length * 16))) { idle = 0; advance(); }
    }
   }, 24);
  },
  destroy() { history.remove(); log.remove(); clearInterval(timer); audio.stopDialogue(); root.removeEventListener('click', tap); document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', visibility); }
 };
}
