import { scene, background } from './helpers.js';
import { el, rupiah } from '../ui/dom.js';
import { Card } from '../ui/Card.js';
import { Button } from '../ui/Button.js';
import { GameState, reset, bus } from '../core/GameState.js';
import { clearSave, recordEnding } from '../core/Save.js';
import { endingFor, maxLovePossible } from '../config/balance.js';
import endings from '../data/endings.json';
export default scene((m, root) => {
 const key = endingFor(GameState.love, GameState.totalMonths), data = endings[key];
 recordEnding(key); clearSave(); background(root, 'main');
 const panel = Card('ending-panel'); panel.dataset.ending = key;
 const pct = Math.min(100, GameState.love / maxLovePossible(GameState.totalMonths) * 100);
 panel.append(el('p', 'eyebrow', 'AKHIR CERITA KALIAN'), el('h1', '', data.title), el('p', 'ending-story', data.text), el('p', '', GameState.love + ' cinta / ' + maxLovePossible(GameState.totalMonths) + ' · ' + pct.toFixed(1) + '%'), el('p', '', rupiah(GameState.money) + ' tersisa · ' + GameState.totalMonths + ' bulan'));
 if (data.note) { panel.append(el('p', 'wip', data.note)); bus.emit('ending:happy', GameState); }
 const row = el('div', 'ending-buttons'); row.append(Button('Main Lagi', () => { reset(); m.go('select_character'); }), Button('Menu Utama', () => { reset(); m.go('main_menu'); })); panel.append(row); root.append(panel);
});
