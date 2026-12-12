import { EventBus } from './EventBus.js';
import { BALANCE, salary, runReward } from '../config/balance.js';
export const bus = new EventBus();
export const initialState = () => ({ character: 'male', totalMonths: 3, currentMonth: 1, love: 0, money: 0, deadline: { month: 3, week: 4 }, loveEarnedThisRound: 0, settings: { bgm: true, sfx: true, fullscreen: false }, flags: {}, scene: 'prologue_start', dialogIndex: 0, seed: Math.floor(Math.random() * 2147483646) + 1 });
export const GameState = initialState();
export function update(patch) { Object.assign(GameState, patch); bus.emit('change', GameState); }
export function reset(character = GameState.character, totalMonths = GameState.totalMonths) { const settings = GameState.settings; update({ ...initialState(), character, totalMonths, settings, deadline: { month: totalMonths, week: 4 } }); }
// Transaction flags make scene re-entry and refresh safe: never pay or award twice.
export function grantSalary(state = GameState, random = Math.random) {
  const key = 'salary:' + state.currentMonth;
  if (!(key in state.flags)) { state.flags[key] = salary(random); state.money += state.flags[key]; }
  return state.flags[key];
}
export function awardRun(hearts, won, prologue, state = GameState) {
  const key = prologue ? 'run:prologue' : 'run:' + state.currentMonth;
  if (!(key in state.flags)) {
    const love = runReward(hearts, won);
    state.flags[key] = { hearts, won, love }; state.love += love; state.loveEarnedThisRound = love;
  }
  return state.flags[key];
}
export function chooseAction(action, state = GameState) {
  const rule = BALANCE[action], key = 'action:' + state.currentMonth;
  if (key in state.flags) return state.flags[key] === action;
  if (!rule || state.money < rule.cost) return false;
  state.money -= rule.cost; state.love += rule.love; state.flags[key] = action; return true;
}
export function advanceMonth(state = GameState) { state.currentMonth++; state.deadline = { month: Math.max(0, state.totalMonths - state.currentMonth + 1), week: 4 }; return state.currentMonth > state.totalMonths ? 'ending' : 'loading_work'; }
