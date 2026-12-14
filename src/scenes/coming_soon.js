import { scene } from './helpers.js';
import { el } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
import { GameState, reset } from '../core/GameState.js';
import { clearSave } from '../core/Save.js';

export default scene((m, root) => {
 clearSave(); root.classList.add('coming-soon'); root.dataset.figmaNode = '60:1296';
 root.append(el('p', 'coming-soon-title', 'DEMO VERSION'));
 const release = el('div', 'coming-soon-release');
 release.append(el('p', 'coming-soon-muted', 'Terima kasih telah bermain'), el('p', 'coming-soon-muted', 'full game akan dirilis pada'), el('p', 'coming-soon-date', '3 Januari 2027'));
 root.append(release, Button('Mulai Dari Awal', () => { reset(GameState.character, 1); clearSave(); m.go('select_character'); }, 'coming-soon-restart'));
});
