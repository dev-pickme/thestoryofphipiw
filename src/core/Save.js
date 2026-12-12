import { GameState, initialState, bus } from './GameState.js';
export const SAVE_KEY = 'phipiw.save.v1';
export const SETTINGS_KEY = 'phipiw.settings.v1';
const gameplay = /^(prologue_|minigame_running$|minigame_run$|run_result$|loading_work$|gajian$|story_|minigame_selector$|nongkrong_loading$|nonton_loading$|pulang_loading$)/;
export function validSave(s) {
  if (!s?.settings || typeof s.settings.bgm !== 'boolean' || typeof s.settings.sfx !== 'boolean') return false;
  return s && ['male', 'female'].includes(s.character) && [1, 3, 6, 12].includes(s.totalMonths) && Number.isInteger(s.currentMonth) && s.currentMonth >= 1 && s.currentMonth <= s.totalMonths && Number.isFinite(s.love) && s.love >= 0 && Number.isFinite(s.money) && s.money >= 0 && Number.isInteger(s.seed) && s.flags && typeof s.flags === 'object' && !Array.isArray(s.flags) && gameplay.test(s.scene) && Number.isInteger(s.dialogIndex) && s.dialogIndex >= 0;
}
export function readSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return validSave(s) ? { ...initialState(), ...s } : null; } catch { return null; } }
export function save() { try { if (validSave(GameState)) localStorage.setItem(SAVE_KEY, JSON.stringify(GameState)); } catch { bus.emit('notice', 'Penyimpanan browser tidak tersedia. Permainan tetap bisa dilanjutkan.'); } }
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch {} }
export function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(GameState.settings)); } catch {} }
export function readSettings() { try { const s = JSON.parse(localStorage.getItem(SETTINGS_KEY)); if (s) for (const key of ['bgm', 'sfx']) if (typeof s[key] === 'boolean') GameState.settings[key] = s[key]; } catch {} }
