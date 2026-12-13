import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, jump, step, won } from '../src/minigames/run/simulation.js';
import { initialState, awardRun, recordFall } from '../src/core/GameState.js';
test('all 12 monthly courses remain collectible and winnable across 100 seeds', () => {
 for (let month = 1; month <= 12; month++) for (let seed = 0; seed < 100; seed++) {
  const r = createRun(seed, { month });
  assert.equal(r.hearts.length, month > 6 ? 30 : 20);
  for (let frame = 0; frame < 10000 && !r.done; frame++) {
   const hazard = [...r.obstacles, ...r.gaps].filter(o => o.x > r.x - 50).sort((a, b) => a.x - b.x)[0];
   if (hazard && hazard.x - r.x < 165 && hazard.x > r.x && r.y === 0) jump(r);
   step(r, 1 / 120);
  }
  assert.ok(won(r), `month ${month} seed ${seed}`);
  assert.equal(r.heartsCollected, r.hearts.length, `hearts month ${month} seed ${seed}`);
  assert.equal(r.obstacles.filter(o => o.hit).length, 0);
 }
});
test('difficulty grows, monthly layouts change, and heart heights vary', () => {
 let previous;
 for (let month = 1; month <= 12; month++) {
  const r = createRun(42, { month });
  assert.ok(new Set(r.hearts.map(h => h.y)).size > 10);
  if (previous) { assert.notDeepEqual(r.gaps, previous.gaps); assert.ok(r.gaps.length + r.obstacles.length >= previous.gaps.length + previous.obstacles.length); }
  previous = r;
 }
});
test('third consecutive monthly run win doubles reward; reload cannot duplicate; defeat or fall resets', () => {
 let s = initialState(); awardRun(20, true, true, s);
 for (let month = 1; month <= 4; month++) {
  s.currentMonth = month; const result = awardRun(20, true, false, s);
  assert.equal(result.multiplier, month >= 3 ? 2 : 1);
  assert.equal(result.love, month >= 3 ? 50 : 25);
  const before = s.love; s = JSON.parse(JSON.stringify(s)); awardRun(20, true, false, s); assert.equal(s.love, before);
 }
 s.currentMonth = 5; awardRun(20, false, false, s);
 s.currentMonth = 6; assert.equal(awardRun(20, true, false, s).streak, 1);
 s.currentMonth = 7; recordFall(8, s);
 s.currentMonth = 9; assert.equal(awardRun(30, true, false, s).streak, 1);
 s.currentMonth = 10; awardRun(30, true, false, s);
 s.currentMonth = 12; assert.equal(awardRun(30, true, false, s).love, 70);
});

test('legacy saved wins count toward the third-win boost', () => {
 const s = initialState(); s.currentMonth = 3;
 s.flags['run:1'] = { hearts: 20, won: true, love: 25 };
 s.flags['run:2'] = { hearts: 20, won: true, love: 25 };
 assert.equal(awardRun(20, true, false, s).love, 50);
});
