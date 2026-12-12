import { scene, background, heading } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { Card } from '../ui/Card.js';
import { manifest } from '../assets/manifest.js';
import { GameState, reset } from '../core/GameState.js';
export default scene((m, root) => {
 background(root, 'main'); heading(root, 'Pilih Durasi Bermain'); const row = el('div', 'month-cards');
 const descriptions = ['Yakin cuma 1 bulan main sama dia?', 'Ini bukan rental ya jadi kalo udah pilih waktunya ga bisa diubah loh', 'Kayaknya pas deh buat waktu segini biar kalian lebih lama waktunya'];
 [1, 6, 12].forEach((months, i) => { const c = Card('month-card'), title = el('div', 'month-title'); title.append(img(manifest.monthIcon), el('span', '', months + ' Bulan ' + ['👍', '👌', '✨'][i])); c.append(title, el('p', '', descriptions[i]), Button('Pilih ' + months + ' Bulan', () => { reset(GameState.character, months); m.go('main_menu'); })); row.append(c); });
 root.append(row, Button('Pilih 3 Bulan', () => { reset(GameState.character, 3); m.go('main_menu'); }, 'three-month'));
});

