import { scene, background, withHUD } from './helpers.js';
import { el } from '../ui/dom.js';
import { Card } from '../ui/Card.js';
import { Button } from '../ui/Button.js';
import { advanceMonth, canRun, GameState } from '../core/GameState.js';
export default scene((m, root) => {
 background(root, 'choice'); const panel = Card('choice-panel'), row = el('div', 'choice-row');
 panel.append(el('h1', '', 'KEGIATAN SABTU'), el('p', '', 'pilih salah satu kegiatan di akhir pekan untuk dilakukan bersama'));
 const eat = Button('', null, 'activity-card', true); eat.append(el('strong', '', 'Makan Bersama'), el('small', '', '(Coming Soon)'), el('p', '', 'Klik makanan disaat yang tepat'));
 const recovering = !canRun();
 const run = Button('', () => { if (canRun()) { GameState.flags.runPrologue = false; m.go('loading_run'); } }, 'activity-card', recovering); run.append(el('strong', '', 'Lari Bersama'), el('p', '', recovering ? 'Sedang sakit — istirahat bulan ini. Bisa lari lagi bulan ' + (GameState.flags.injuredUntilMonth + 1) + '.' : 'Kumpulkan cinta dan hindari rintangan')); row.append(eat, run);
 panel.append(row, Button('Engga dulu deh', () => m.go(advanceMonth()), 'skip-button')); root.append(panel); return withHUD(root);
});

