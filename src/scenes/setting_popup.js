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
 const settings = Button('', () => modal.childElementCount ? close() : open(), 'global-button settings'); settings.setAttribute('aria-label', 'Pengaturan'); settings.append(img(manifest.settingIcon)); global.append(settings, fullscreen);
 document.addEventListener('fullscreenchange', () => { GameState.settings.fullscreen = !!document.fullscreenElement; fullscreen.classList.toggle('active', GameState.settings.fullscreen); fullscreen.setAttribute('aria-label', GameState.settings.fullscreen ? 'Keluar layar penuh' : 'Layar penuh'); fullscreen.setAttribute('aria-pressed', String(GameState.settings.fullscreen)); fullscreen.firstChild.style.transform = GameState.settings.fullscreen ? 'scale(.75)' : ''; });
 let previous;
 function close() { modal.replaceChildren(); manager.paused = false; previous?.focus(); }
 function open() {
  if (modal.childElementCount) return; previous = document.activeElement; manager.paused = true; audio.stopDialogue();
  const panel = el('section', 'settings-popup'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Pengaturan');
  panel.append(Switch('BGM', GameState.settings.bgm, v => { GameState.settings.bgm = v; saveSettings(); audio.sync(); save(); }), Switch('SFX', GameState.settings.sfx, v => { GameState.settings.sfx = v; saveSettings(); save(); }), Button('Main Menu', () => { save(); close(); manager.go('main_menu'); }), Button('Tutup', close));
  modal.append(panel); panel.querySelector('input').focus();
 }
 document.addEventListener('keydown', e => { if (!modal.childElementCount) return; if (e.key === 'Escape') { e.preventDefault(); close(); } if (e.key === 'Tab') { const nodes = modal.querySelectorAll('input,button'), first = nodes[0], last = nodes[nodes.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } } });
 manager.openSettings = open;
 bus.on('change', state => { settings.hidden = ['start', 'select_character', 'select_month', 'main_menu'].includes(state.scene); });
}

