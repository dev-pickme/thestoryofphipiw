import { scene, menuBackground } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { Menu } from '../ui/Menu.js';
import { manifest } from '../assets/manifest.js';
import { GameState, update, reset } from '../core/GameState.js';
import { readSave, readEndingHistory, ENDING_KEYS, clearSave } from '../core/Save.js';
import endings from '../data/endings.json';
export default scene((m, root) => {
 delete GameState.flags?.standaloneCoffee;
 menuBackground(root); const saved = readSave(), earnedEndings = new Set(readEndingHistory());
 root.append(el('p', 'menu-title', 'The Story of'), el('p', 'menu-name', 'PhiPiw'), img(manifest[GameState.character + '_idle'], 'menu-character'));
 const begin = () => { reset(); clearSave(); m.go('prologue_start'); };
 const playCoffeeOnly = () => { reset(); GameState.flags.standaloneCoffee = true; m.go('coffee'); };
 root.append(Menu(
  Button(saved ? 'Lanjutkan' : 'Mulai', () => { if (saved) { update(saved); m.go(saved.scene, { resume: true }); } else begin(); }),
  Button('Ulangi Permainan', begin, '', !saved),
  Button('Ganti Karakter', () => m.go('select_character')),
  Button('Pengaturan', () => m.openSettings()),
  Button('Minigame Meracik', playCoffeeOnly)
 ));
 if (earnedEndings.size) {
  const panel = el('section', 'ending-history'); panel.setAttribute('aria-label', 'Ending yang pernah didapat');
  panel.append(el('h2', '', 'Ending yang kamu dapatkan :'));
  const list = el('ol', 'ending-history-list');
  for (const key of ENDING_KEYS) list.append(el('li', '', earnedEndings.has(key) ? endings[key].title : '....'));
  panel.append(list); root.append(panel);
 }
});

