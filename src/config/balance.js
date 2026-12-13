export const BALANCE = {
  SALARY_MIN: 10000, SALARY_MAX: 30000, SHORT_SALARY_MAX: 15000,
  NONGKRONG: { cost: 10000, love: 1, loadingSec: 3 },
  NONTON: { cost: 50000, love: 7, loadingSec: 4 },
  PULANG: { cost: 0, love: 0, loadingSec: 2 },
  WORK_LOADING_SEC: 3,
  ENDING_THRESHOLD: { happy: 0.85, gebetan: 0.50, teman: 0.30 },
  RUN_LOVE: { perHeart: 1, winBonus: 5, loseBonus: 2 },
  RUN: { hearts: 20, length: 15000, speed: 620, gravity: 2200, jump: 970, shortJump: 780, minGap: 900, stunSec: 0.5 },
  MAX_LOVE_PER_MONTH: null
};
export const maxRunLove = () => BALANCE.RUN.hearts * BALANCE.RUN_LOVE.perHeart + BALANCE.RUN_LOVE.winBonus;
BALANCE.MAX_LOVE_PER_MONTH = maxRunLove() + BALANCE.NONTON.love;
export const maxLovePossible = months => maxRunLove() + months * BALANCE.MAX_LOVE_PER_MONTH;
export function salary(random = Math.random, totalMonths = 6) { const max = totalMonths === 1 ? BALANCE.SHORT_SALARY_MAX : BALANCE.SALARY_MAX; return BALANCE.SALARY_MIN + Math.floor(random() * ((max - BALANCE.SALARY_MIN) / 1000 + 1)) * 1000; }
export function runReward(hearts, won) { return hearts * BALANCE.RUN_LOVE.perHeart + (won ? BALANCE.RUN_LOVE.winBonus : BALANCE.RUN_LOVE.loseBonus); }
export function endingFor(love, months) {
  const ratio = love / maxLovePossible(months), t = BALANCE.ENDING_THRESHOLD;
  return ratio >= t.happy ? 'happy' : ratio >= t.gebetan ? 'gebetan' : ratio >= t.teman ? 'teman' : 'kenal';
}
