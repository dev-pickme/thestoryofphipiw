import { scene, menuBackground } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { Menu } from '../ui/Menu.js';
import { manifest } from '../assets/manifest.js';
import { GameState, update, reset } from '../core/GameState.js';
import { readSave, clearSave } from '../core/Save.js';
export default scene((m, root) => {
 menuBackground(root); const saved = readSave();
 root.append(el('p', 'menu-title', 'The Story of'), el('p', 'menu-name', 'PhiPiw'), img(manifest[GameState.character + '_idle'], 'menu-character'));
 const begin = () => { reset(); clearSave(); m.go('prologue_start'); };
 root.append(Menu(
  Button(saved ? 'Lanjutkan' : 'Mulai', () => { if (saved) { update(saved); m.go(saved.scene, { resume: true }); } else begin(); }),
  Button('Ulangi Permainan', begin, '', !saved),
  Button('Ganti Karakter', () => m.go('select_character')),
  Button('Pengaturan', () => m.openSettings())
 ));
 root.append(el('p', 'version-label', 'versi 1.6 © Ghuffrony Rezaldhy MS 2026'));
});

