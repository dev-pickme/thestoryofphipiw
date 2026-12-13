import { scene, menuBackground, heading } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { Card } from '../ui/Card.js';
import { manifest } from '../assets/manifest.js';
import { GameState, reset } from '../core/GameState.js';
export default scene((m, root) => {
 menuBackground(root); heading(root, 'Pilih Durasi Bermain'); const row = el('div', 'month-cards');
 const descriptions = ['Tantangan singkat: rintangan lebih sulit, gaji Rp10.000–Rp15.000.', 'Ini bukan rental ya jadi kalo udah pilih waktunya ga bisa diubah loh', 'Kayaknya pas deh buat waktu segini biar kalian lebih lama waktunya'];
 [1, 6, 12].forEach((months, i) => { const c = Card('month-card'), title = el('div', 'month-title'); title.append(img(manifest.monthIcon), el('span', '', months + ' Bulan ' + ['👍', '👌', '✨'][i])); c.append(title, el('p', '', descriptions[i]), Button('Pilih ' + months + ' Bulan', () => { reset(GameState.character, months); m.go('main_menu'); })); row.append(c); });
 root.append(row);
});

