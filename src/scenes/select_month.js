import { scene, menuBackground, heading } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { Card } from '../ui/Card.js';
import { manifest } from '../assets/manifest.js';
import { GameState, reset } from '../core/GameState.js';
export default scene((m, root) => {
 menuBackground(root); heading(root, 'Pilih Durasi Bermain'); const row = el('div', 'month-cards');
 const descriptions = ['Yakin cuma 1 bulan main sama dia?', 'Ini bukan rental ya jadi kalo udah pilih waktunya ga bisa diubah loh', 'Kayaknya pas deh buat waktu segini biar kalian lebih lama waktunya'];
 [1, 6, 12].forEach((months, i) => { const c = Card('month-card'), title = el('div', 'month-title'), active = months === 1; title.append(img(manifest.monthIcon), el('span', '', months + ' Bulan ' + ['👍', '👌', '✨'][i])); c.append(title, el('p', '', descriptions[i]), Button('Pilih ' + months + ' Bulan', active ? () => { reset(GameState.character, 1); m.go('main_menu'); } : null, '', !active)); row.append(c); });
 root.append(row);
});

