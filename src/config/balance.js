export const BALANCE = {
  SALARY_MIN: 10000, SALARY_MAX: 30000, SHORT_SALARY_MAX: 15000,
  NONGKRONG: { cost: 10000, love: 5, loadingSec: 3 },
  NONTON: { cost: 50000, love: 15, loadingSec: 4 },
  PULANG: { cost: 0, love: 0, loadingSec: 2 },
  FORE: { cost: 10000, love: 30 },
  WORK_LOADING_SEC: 3,
  ENDING_THRESHOLD: { happy: 0.60, gebetan: 0.35, teman: 0.15 },
  LOVE_TARGETS: { 1: 70, 6: 280, 12: 550 },
  RUN_LOVE: { perHeart: 1, winBonus: 5, loseBonus: 2 },
  RUN: { hearts: 20, length: 15000, speed: 620, gravity: 2200, jump: 970, shortJump: 780, minGap: 900, stunSec: 0.5 }
};
export const maxRunLove = () => BALANCE.RUN.hearts * BALANCE.RUN_LOVE.perHeart + BALANCE.RUN_LOVE.winBonus;
export const maxLovePossible = months => BALANCE.LOVE_TARGETS[months] ?? (25 + months * 50);
export function salary(random = Math.random, totalMonths = 6) { const max = totalMonths === 1 ? BALANCE.SHORT_SALARY_MAX : BALANCE.SALARY_MAX; return BALANCE.SALARY_MIN + Math.floor(random() * ((max - BALANCE.SALARY_MIN) / 1000 + 1)) * 1000; }
export function runReward(hearts, won) { return hearts * BALANCE.RUN_LOVE.perHeart + (won ? BALANCE.RUN_LOVE.winBonus : BALANCE.RUN_LOVE.loseBonus); }
export function endingFor(love, months) {
  const ratio = love / maxLovePossible(months), t = BALANCE.ENDING_THRESHOLD;
  const ending = ratio >= t.happy ? 'happy' : ratio >= t.gebetan ? 'gebetan' : ratio >= t.teman ? 'teman' : 'kenal';
  const limits = { 1: 'teman', 6: 'gebetan' }, cap = limits[months];
  if (!cap) return ending;
  const rank = { kenal: 0, teman: 1, gebetan: 2, happy: 3 };
  return rank[ending] > rank[cap] ? cap : ending;
}
