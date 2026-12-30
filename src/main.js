import './styles/main.css';
import './styles/refinements.css';
import './styles/revision12.css';
import './styles/revision17.css';
import './styles/revision18.css';
import './styles/revision23.css';
import './styles/revision25.css';
import './styles/revision26.css';
import './styles/revision27.css';
import './styles/revision28.css';
import './styles/eat.css';
import './styles/responsive.css';
import coffee from './scenes/coffee.js';
import matcha from './scenes/matcha.js';
import eat from './scenes/eat.js';
import story_coffee from './scenes/story_coffee.js';
import story_matcha from './scenes/story_matcha.js';
import story_eat from './scenes/story_eat.js';
// Keep gestures and keyboard shortcuts from zooming the game surface.
document.addEventListener('wheel', event => { if (event.ctrlKey || event.metaKey) event.preventDefault(); }, { passive: false });
document.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && ['+', '=', '-', '0'].includes(event.key)) event.preventDefault(); });
document.addEventListener('gesturestart', event => event.preventDefault(), { passive: false });
document.addEventListener('gesturechange', event => event.preventDefault(), { passive: false });
import { el } from './ui/dom.js';
import { preload } from './assets/manifest.js';
import { GameState, update, bus } from './core/GameState.js';
import { readSettings, readSave, save } from './core/Save.js';
import { SceneManager } from './core/SceneManager.js';
import { installGlobal } from './scenes/setting_menu.js';
import { installKeyboardNavigation } from './core/KeyboardNavigation.js';
import start from './scenes/start.js';
import select_character from './scenes/select_character.js';
import select_month from './scenes/select_month.js';
import main_menu from './scenes/main_menu.js';
import minigame_menu from './scenes/minigame_menu.js';
import prologue_start from './scenes/prologue_start.js';
import prologue_room from './scenes/prologue_room.js';
import prologue_gbk_first_meet from './scenes/prologue_gbk_first_meet.js';
import prologue_gbk_after_minigame from './scenes/prologue_gbk_after_minigame.js';
import prologue_caffee from './scenes/prologue_caffee.js';
import prologue_stasiun from './scenes/prologue_stasiun.js';
import loading_work from './scenes/loading_work.js';
import gajian from './scenes/gajian.js';
import story_room from './scenes/story_room.js';
import minigame_selector from './scenes/minigame_selector.js';
import meracik_choice from './scenes/meracik_choice.js';
import buy_fore_finish from './scenes/buy_fore_finish.js';
import storyline_buy_fore from './scenes/storyline_buy_fore.js';
import minigame_running from './scenes/minigame_running.js';
import minigame_run from './scenes/minigame_run.js';
import loading_run from './scenes/loading_run.js';
import loading_coffee from './scenes/loading_coffee.js';
import loading_matcha from './scenes/loading_matcha.js';
import loading_eat from './scenes/loading_eat.js';
import story_gbk_after_run from './scenes/story_gbk_after_run.js';
import story_other_action from './scenes/story_other_action.js';
import story_cafe_other_action from './scenes/story_cafe_other_action.js';
import nongkrong_loading from './scenes/nongkrong_loading.js';
import nonton_loading from './scenes/nonton_loading.js';
import pulang_loading from './scenes/pulang_loading.js';
import ending from './scenes/ending.js';
import story_stasiun from './scenes/story_stasiun.js';
import story_injury from './scenes/story_injury.js';
import run_result from './minigames/run/resultScreen.js';
const scenes = { coffee, matcha, eat, story_coffee, story_matcha, story_eat, start, select_character, select_month, main_menu, minigame_menu, prologue_start, prologue_room, prologue_gbk_first_meet, prologue_gbk_after_minigame, prologue_caffee, prologue_stasiun, loading_work, loading_run, loading_coffee, loading_matcha, loading_eat, gajian, story_room, minigame_selector, meracik_choice, buy_fore_finish, storyline_buy_fore, story_cafe_other_action, minigame_running, minigame_run, story_gbk_after_run, story_other_action, nongkrong_loading, nonton_loading, pulang_loading, ending, run_result, story_stasiun, story_injury };
const stage = document.querySelector('#game'), root = document.querySelector('#scene');
const LANDSCAPE_SCENES = new Set(['coffee', 'matcha', 'eat', 'minigame_run', 'minigame_running']);
function resize() {
  const portrait = matchMedia('(orientation: portrait)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const sceneName = document.body.dataset.scene || root.dataset.scene || '';
  const portraitUI = portrait && coarse && !LANDSCAPE_SCENES.has(sceneName);
  const portraitStage = portrait && coarse && LANDSCAPE_SCENES.has(sceneName);
  const scale = portraitUI ? 1 : (portrait ? innerWidth / 1920 : Math.min(innerWidth / 1920, innerHeight / 1080));
  stage.style.transform = portraitUI ? 'none' : 'scale(' + scale + ')';
  stage.style.setProperty('--copyright-size', Math.min(26, Math.max(18, 10 / scale)) + 'px');
  document.body.classList.toggle('mobile-portrait', portrait);
  document.body.classList.toggle('portrait-ui', portraitUI);
  document.body.classList.toggle('portrait-stage', portraitStage);
}
addEventListener('resize', resize);
addEventListener('scenechange', resize);
resize();
readSettings();
const title = el('h1', 'loading-title', 'The Story of PhiPiw'), status = el('p', 'loading-subtitle', 'Menyiapkan cerita...'), bar = el('div', 'loading-bar'), fill = el('div', 'loading-fill');
bar.append(fill); root.append(title, status, bar);
async function boot() {
const failed = await preload(p => { fill.style.width = p * 100 + '%'; status.textContent = 'Menyiapkan cerita... ' + Math.round(p * 100) + '%'; });
await document.fonts.ready;
if (failed.length) {
 status.textContent = 'Aset belum termuat: ' + failed.join(', ');
 const retry = el('button', 'button start-button', 'Coba Lagi'); retry.onclick = () => location.reload(); root.append(retry);
} else {
 const manager = new SceneManager(root, scenes);
 installGlobal(manager);
 installKeyboardNavigation(manager);
 const saved = readSave();
 if (saved && scenes[saved.scene]) { update(saved); await manager.go('main_menu'); } else await manager.go('start');
 // Save on visibility change; interrupted runs restart from their deterministic seed.
 document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
 bus.on('notice', message => { const n = el('p', 'notice', message); document.querySelector('#global').append(n); setTimeout(() => n.remove(), 5000); });
}
}
boot().catch(error => { status.textContent = 'Tidak bisa memulai cerita: ' + error.message; });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
