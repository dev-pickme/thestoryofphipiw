export const BALANCE = {
  SALARY_MIN: 10000, SALARY_MAX: 30000, SHORT_SALARY_MAX: 15000,
  NONGKRONG: { cost: 10000, love: 1, loadingSec: 3 },
  NONTON: { cost: 50000, love: 7, loadingSec: 4 },
  PULANG: { cost: 0, love: 0, loadingSec: 2 },
  FORE: { cost: 10000, love: 25 },
  WORK_LOADING_SEC: 3,
  ENDING_THRESHOLD: { happy: 0.85, gebetan: 0.50, teman: 0.30 },
  RUN_LOVE: { perHeart: 1, winBonus: 5, loseBonus: 2 },
  RUN: { hearts: 20, length: 15000, speed: 620, gravity: 2200, jump: 970, shortJump: 780, minGap: 900, stunSec: 0.5 }
};
export const maxRunLove = () => BALANCE.RUN.hearts * BALANCE.RUN_LOVE.perHeart + BALANCE.RUN_LOVE.winBonus;
function maxActionLove(months) {
  const budget = months * (months === 1 ? BALANCE.SHORT_SALARY_MAX : BALANCE.SALARY_MAX);
  let best = 0;
  for (let movies = 0; movies <= months; movies++) for (let hangouts = 0; hangouts + movies <= months; hangouts++) {
    const cost = movies * BALANCE.NONTON.cost + hangouts * BALANCE.NONGKRONG.cost;
    if (cost <= budget) best = Math.max(best, movies * BALANCE.NONTON.love + hangouts * BALANCE.NONGKRONG.love);
  }
  return best;
}
function maxLoveCeiling(months) {
  const monthlyRuns = Array.from({ length: months }, (_, index) => {
    const month = index + 1, hearts = BALANCE.RUN.hearts + (months > 6 && month > 6 ? 10 : 0);
    const runLove = hearts * BALANCE.RUN_LOVE.perHeart + BALANCE.RUN_LOVE.winBonus;
    return runLove * (month >= 3 ? 2 : 1);
  }).reduce((total, love) => total + love, 0);
  const runLove = maxRunLove();
  return runLove + monthlyRuns + maxActionLove(months);
}
export const maxLovePossible = months => {
  const ceiling = maxLoveCeiling(months);
  if (months === 1) return Math.floor(ceiling / BALANCE.ENDING_THRESHOLD.gebetan) + 1;
  if (months === 6) return Math.floor(ceiling / BALANCE.ENDING_THRESHOLD.happy) + 1;
  return ceiling;
};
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
