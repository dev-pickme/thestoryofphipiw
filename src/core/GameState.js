import { EventBus } from './EventBus.js';
import { BALANCE, salary, runReward } from '../config/balance.js';
import { defaultSettings, normalizeSettings } from './Settings.js';
export const bus = new EventBus();
export const initialState = () => ({ character: 'male', totalMonths: 1, currentMonth: 1, love: 0, money: 0, deadline: { month: 1, week: 4 }, loveEarnedThisRound: 0, settings: defaultSettings(), flags: {}, scene: 'prologue_start', dialogIndex: 0, seed: Math.floor(Math.random() * 2147483646) + 1 });
export const GameState = initialState();
export function update(patch) { Object.assign(GameState, patch); if (patch.settings) GameState.settings = normalizeSettings(patch.settings); bus.emit('change', GameState); }
export function reset(character = GameState.character, totalMonths = GameState.totalMonths) { const settings = GameState.settings; update({ ...initialState(), character, totalMonths, settings, deadline: { month: totalMonths, week: 4 } }); }
// Transaction flags make scene re-entry and refresh safe: never pay or award twice.
export function prepareSalary(state = GameState, random = Math.random) {
  const paid = 'salary:' + state.currentMonth, offer = 'salaryOffer:' + state.currentMonth;
  if (paid in state.flags) return state.flags[paid];
  if (!(offer in state.flags)) state.flags[offer] = salary(random, state.totalMonths);
  state.flags[offer] = Math.max(BALANCE.SALARY_MIN, Math.min(state.totalMonths === 1 ? BALANCE.SHORT_SALARY_MAX : BALANCE.SALARY_MAX, state.flags[offer]));
  return state.flags[offer];
}
export function grantSalary(state = GameState, random = Math.random) {
  const key = 'salary:' + state.currentMonth;
  if (!(key in state.flags)) { state.flags[key] = prepareSalary(state, random); state.money += state.flags[key]; }
  return state.flags[key];
}
export function awardRun(hearts, won, prologue, state = GameState) {
  const key = prologue ? 'run:prologue' : 'run:' + state.currentMonth;
  if (!(key in state.flags)) {
    const history = Object.entries(state.flags).filter(([key]) => /^run:\d+$/.test(key) && Number(key.slice(4)) < state.currentMonth).sort(([a], [b]) => Number(b.slice(4)) - Number(a.slice(4)));
    let streak = !prologue && won ? 1 : 0;
    if (streak) for (const [, result] of history) { if (!result.won || result.fallen) break; streak++; }
    const multiplier = streak >= 3 ? 2 : 1;
    const love = runReward(hearts, won) * multiplier;
    state.flags[key] = { hearts, won, love, streak, multiplier }; state.love += love; state.loveEarnedThisRound = love;
  }
  return state.flags[key];
}
export function chooseAction(action, state = GameState) {
  const rule = BALANCE[action], key = 'action:' + state.currentMonth;
  if (key in state.flags) return state.flags[key] === action;
  if (!rule || state.money < rule.cost) return false;
  state.money -= rule.cost; state.love += rule.love; state.flags[key] = action; return true;
}
export function buyFore(state = GameState) {
  const rule = BALANCE.FORE, key = 'fore:' + state.currentMonth;
  if (key in state.flags) return true;
  if (state.money < rule.cost) return false;
  state.money -= rule.cost; state.love += rule.love; state.flags[key] = true; return true;
}
export function advanceMonth(state = GameState) { state.currentMonth++; state.deadline = { month: Math.max(0, state.totalMonths - state.currentMonth + 1), week: 4 }; return state.currentMonth > state.totalMonths ? 'ending' : 'loading_work'; }
export function canRun(state = GameState) { return state.currentMonth > (state.flags.injuredUntilMonth || 0); }
export function recordFall(hearts, state = GameState) {
  const key = 'run:' + state.currentMonth;
  if (!(key in state.flags)) {
    const love = hearts * BALANCE.RUN_LOVE.perHeart;
    state.flags[key] = { hearts, won: false, love, fallen: true };
    state.flags.injuredUntilMonth = state.currentMonth + 1;
    state.love += love; state.loveEarnedThisRound = love;
  }
  return state.flags[key];
}
