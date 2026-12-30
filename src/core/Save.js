import { GameState, initialState, bus } from './GameState.js';
import { normalizeSettings } from './Settings.js';
export const SAVE_KEY = 'phipiw.save.v1';
export const SETTINGS_KEY = 'phipiw.settings.v1';
export const ENDING_HISTORY_KEY = 'phipiw.endings.v1';
export const ENDING_KEYS = Object.freeze(['happy', 'gebetan', 'teman', 'kenal']);
const gameplay = /^(coffee$|matcha$|eat$|meracik_choice$|buy_fore_finish$|storyline_buy_fore$|prologue_|minigame_running$|minigame_run$|loading_run$|loading_coffee$|loading_matcha$|loading_eat$|run_result$|loading_work$|gajian$|story_|minigame_selector$|nongkrong_loading$|nonton_loading$|pulang_loading$)/;
export function validSave(s) {
  if (!s?.settings || typeof s.settings.bgm !== 'boolean' || typeof s.settings.sfx !== 'boolean') return false;
  return s && ['male', 'female'].includes(s.character) && [1, 6, 12].includes(s.totalMonths) && Number.isInteger(s.currentMonth) && s.currentMonth >= 1 && s.currentMonth <= s.totalMonths && Number.isFinite(s.love) && s.love >= 0 && Number.isFinite(s.money) && s.money >= 0 && Number.isInteger(s.seed) && s.flags && typeof s.flags === 'object' && !Array.isArray(s.flags) && !s.flags.standaloneCoffee && !s.flags.standaloneMinigame && gameplay.test(s.scene) && Number.isInteger(s.dialogIndex) && s.dialogIndex >= 0;
}
export function readSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return validSave(s) ? { ...initialState(), ...s, settings: normalizeSettings({ ...s.settings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }) } : null; } catch { return null; } }
export function save() { try { if (validSave(GameState)) localStorage.setItem(SAVE_KEY, JSON.stringify(GameState)); } catch { bus.emit('notice', 'Penyimpanan browser tidak tersedia. Permainan tetap bisa dilanjutkan.'); } }
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch {} }
export function readEndingHistory() { try { const saved = JSON.parse(localStorage.getItem(ENDING_HISTORY_KEY) || '[]'); return Array.isArray(saved) ? ENDING_KEYS.filter(key => saved.includes(key)) : []; } catch { return []; } }
export function recordEnding(key) { if (!ENDING_KEYS.includes(key)) return readEndingHistory(); const earned = new Set(readEndingHistory()); earned.add(key); const history = ENDING_KEYS.filter(item => earned.has(item)); try { localStorage.setItem(ENDING_HISTORY_KEY, JSON.stringify(history)); } catch {} return history; }
export function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(GameState.settings)); } catch {} }
export function readSettings() { try { GameState.settings = normalizeSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY))); } catch { GameState.settings = normalizeSettings(); } }
