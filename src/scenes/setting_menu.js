import { Button } from '../ui/Button.js';
import { Switch } from '../ui/Switch.js';
import { img, el } from '../ui/dom.js';
import { manifest } from '../assets/manifest.js';
import { GameState, bus } from '../core/GameState.js';
import { saveSettings, save } from '../core/Save.js';
import { audio } from '../core/Audio.js';
export function installGlobal(manager) {
 const global = document.querySelector('#global'), modal = document.querySelector('#modal');
 const fullscreen = Button('', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { fullscreen.title = 'Fullscreen tidak didukung browser ini'; } }, 'global-button fullscreen');
 fullscreen.setAttribute('aria-label', 'Layar penuh'); fullscreen.append(img(manifest.fullscreenIcon));
 const settings = Button('', () => open(), 'global-button settings'); settings.setAttribute('aria-label', 'Pengaturan'); settings.append(img(manifest.settingIcon)); global.append(settings, fullscreen);
 document.addEventListener('fullscreenchange', () => { GameState.settings.fullscreen = !!document.fullscreenElement; fullscreen.setAttribute('aria-label', GameState.settings.fullscreen ? 'Keluar layar penuh' : 'Layar penuh'); fullscreen.setAttribute('aria-pressed', String(GameState.settings.fullscreen)); fullscreen.firstChild.style.transform = GameState.settings.fullscreen ? 'scale(.75)' : ''; });
 let previous;
 function close() { modal.replaceChildren(); manager.root.inert = false; global.inert = false; manager.paused = false; if (previous?.isConnected && previous.getClientRects().length) previous.focus(); }
 function apply() { saveSettings(); audio.sync(); save(); }
 function open() {
  if (modal.childElementCount || manager.transitioning) return;
  previous = document.activeElement; manager.paused = true; audio.stopDialogue(); manager.root.inert = true; global.inert = true;
  const overlay = el('div', 'settings-overlay'), panel = el('section', 'settings-menu');
  panel.dataset.figmaNode = '34:451'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Pengaturan');
  const header = el('header', 'settings-header'); header.append(el('h1', '', 'Pengaturan'), el('div', 'settings-rule'));
  const controls = el('div', 'settings-controls');
  for (const [key, label] of [['bgm', 'Musik'], ['sfx', 'Efek Suara'], ['dialogue', 'Dialog']]) {
   controls.append(Switch(label, GameState.settings[key], checked => { GameState.settings[key] = checked; wrap.hidden = !checked; apply(); }));
   const range = el('input', 'volume-slider'), wrap = el('div', 'volume-row'), level = el('span', 'volume-value');
   range.type = 'range'; range.min = '0'; range.max = '100'; range.step = '1'; range.value = Math.round(GameState.settings[key + 'Volume'] * 100);
   range.setAttribute('aria-label', 'Volume ' + (key === 'bgm' ? 'BGM' : key === 'sfx' ? 'SFX' : 'Dialog'));
   const render = () => { range.style.setProperty('--volume', range.value + '%'); range.setAttribute('aria-valuetext', range.value + '%'); level.textContent = range.value + ' %'; };
   render(); range.addEventListener('input', () => { GameState.settings[key + 'Volume'] = Number(range.value) / 100; render(); apply(); });
   range.addEventListener('change', () => { if (key === 'sfx') audio.sfx(); });
   wrap.hidden = !GameState.settings[key]; wrap.append(range, level); controls.append(wrap);
  }
  const actions = el('div', 'settings-actions');
  if (GameState.scene !== 'main_menu') actions.append(Button('Menu Awal', () => { save(); close(); manager.go('main_menu'); }));
  actions.append(Button('Kembali', close, 'return-button'));
  controls.append(actions); panel.append(header, controls); overlay.append(panel); modal.append(overlay);
  panel.querySelector('input').focus();
 }
 document.addEventListener('keydown', e => {
  if (!modal.childElementCount) return;
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  if (e.key === 'Tab') {
   const nodes = [...modal.querySelectorAll('input,button')].filter(node => node.getClientRects().length), first = nodes[0], last = nodes[nodes.length - 1];
   if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
   else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
 });
 manager.openSettings = open;
 bus.on('change', state => { settings.hidden = ['start', 'select_character', 'select_month', 'main_menu'].includes(state.scene); });
}
