import { scene, menuBackground, heading } from './helpers.js';
import { img, el } from '../ui/dom.js';
import { Card } from '../ui/Card.js';
import { Button } from '../ui/Button.js';
import { manifest } from '../assets/manifest.js';
import { update } from '../core/GameState.js';
export default scene((m, root) => {
 menuBackground(root); heading(root, 'Pilih Karakter');
 for (const [gender, name] of [['male', 'Phi'], ['female', 'Piwww']]) {
  const c = Card('character-card ' + gender); c.append(img(manifest[gender + 'Half'], 'portrait'), el('p', 'character-name', name), Button('Bermain Sebagai ' + name, () => { update({ character: gender }); m.go('select_month'); })); root.append(c);
 }
});

