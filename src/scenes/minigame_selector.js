import { scene, background, withHUD } from './helpers.js';
import { el } from '../ui/dom.js';
import { Card } from '../ui/Card.js';
import { Button } from '../ui/Button.js';
import { advanceMonth, canRun, GameState } from '../core/GameState.js';
import { manifest } from '../assets/manifest.js';
const activities = [
 { id: 'eat', title: 'Makan Bersama', comingSoon: true, icon: 'sate', description: 'Klik makanan disaat yang tepat' },
 { id: 'run', title: 'Lari Bersama', comingSoon: false, icon: 'flags', description: 'Kumpulkan cinta dan hindari rintangan' },
 { id: 'mix', title: 'Meracik Minuman', comingSoon: false, icon: 'matcha', description: 'Bikin minuman kesukaan kamu' }
];
function selectorBackground() {
 const eat = activities.find(item => item.id === 'eat');
 const mix = activities.find(item => item.id === 'mix');
 if (!activities.some(item => item.id === 'run')) return 'cafe';
 return 'cafe' + (eat?.comingSoon ? '0' : '1') + (mix ? '_cs' + (mix.comingSoon ? '0' : '1') : '') + '_gbk1';
}
function activityCard(item, action, disabled = item.comingSoon) {
 const button = Button('', action, 'activity-card activity-' + item.id, disabled);
 const title = el('div', 'activity-top'), name = el('strong', '', item.title);
 title.append(name);
 if (item.comingSoon) title.append(el('small', '', '(Akan Datang)'));
 const description = el('p', 'activity-description', item.description), icon = el('img', 'activity-icon');
 icon.src = manifest[item.icon];
 icon.alt = ''; icon.setAttribute('aria-hidden', 'true');
 button.append(title, description, icon);
 return button;
}
export default scene((m, root) => {
 background(root, selectorBackground()); const panel = Card('choice-panel'), row = el('div', 'choice-row');
 panel.append(el('h1', '', 'KEGIATAN SABTU'), el('p', '', 'pilih salah satu kegiatan di akhir pekan untuk dilakukan bersama'));
 const recovering = !canRun();
 const runAction = () => { if (canRun()) { GameState.flags.runPrologue = false; m.go('loading_run'); } };
 const run = activityCard(activities[1], runAction, recovering);
 if (recovering) run.querySelector('.activity-description').textContent = 'Sedang sakit — istirahat bulan ini. Bisa lari lagi bulan ' + (GameState.flags.injuredUntilMonth + 1) + '.';
 const mixAction = () => { m.go('meracik_choice'); };
 row.append(activityCard(activities[0]), run, activityCard(activities[2], mixAction, false));
 panel.append(row, Button('Engga dulu deh', () => m.go(advanceMonth()), 'skip-button')); root.append(panel); return withHUD(root);
});

