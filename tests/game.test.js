import test from 'node:test';
import assert from 'node:assert/strict';
import { BALANCE, salary, maxLovePossible, endingFor, runReward } from '../src/config/balance.js';
import { initialState, grantSalary, awardRun, chooseAction, advanceMonth } from '../src/core/GameState.js';
import { validSave } from '../src/core/Save.js';
import { makeLevel } from '../src/minigames/run/obstacles.js';
import { createRun, jump, step, won } from '../src/minigames/run/simulation.js';
test('all salaries are reachable, inclusive, and multiples of 1000', () => {
 const values = Array.from({ length: 26 }, (_, i) => salary(() => (i + .1) / 26));
 assert.equal(values[0], 5000); assert.equal(values.at(-1), 30000);
 assert.equal(new Set(values).size, 26); values.forEach(v => assert.equal(v % 1000, 0));
});
test('reload/re-entry cannot duplicate salary, run rewards, or purchases', () => {
 const s = initialState(); assert.equal(grantSalary(s, () => 0), 5000); grantSalary(s, () => .999); assert.equal(s.money, 5000);
 assert.equal(chooseAction('NONTON', s), false); assert.equal(s.money, 5000);
 awardRun(20, true, true, s); awardRun(20, true, true, s); assert.equal(s.love, 25);
 s.money = 50000; assert.equal(chooseAction('NONTON', s), true); chooseAction('NONTON', s); assert.equal(s.money, 0); assert.equal(s.love, 32);
 assert.equal(chooseAction('NONGKRONG', s), false);
});
test('threshold boundaries use same denominator for every duration', () => {
 for (const n of [1, 3, 6, 12]) { const max = maxLovePossible(n); for (const [r, key] of [[0, 'kenal'], [.299, 'kenal'], [.3, 'teman'], [.499, 'teman'], [.5, 'gebetan'], [.849, 'gebetan'], [.85, 'happy'], [1, 'happy']]) assert.equal(endingFor(max * r, n), key); }
 assert.equal(runReward(0, false), 2); assert.equal(maxLovePossible(3), 121);
});
test('seeded pools are reproducible and obstacles allow full jumps', () => {
 assert.deepEqual(makeLevel(42), makeLevel(42)); assert.notDeepEqual(makeLevel(42), makeLevel(43));
 for (let seed = 0; seed < 100; seed++) { const l = makeLevel(seed); assert.equal(l.hearts.length, 20); for (let i = 1; i < l.obstacles.length; i++) assert.ok(l.obstacles[i].x - l.obstacles[i - 1].x >= BALANCE.RUN.minGap); }
});
test('perfect physical runs collect every heart, clear all fences, and win for 100 seeds', () => {
 for (let seed = 0; seed < 100; seed++) {
  const r = createRun(seed);
  for (let frames = 0; frames < 10000 && !r.done; frames++) {
   const next = r.obstacles.find(o => o.x > r.x - 50);
   if (next && next.x - r.x < 165 && next.x > r.x && r.y === 0) jump(r);
   step(r, 1 / 120);
  }
  assert.ok(r.done); assert.equal(r.heartsCollected, 20, 'seed ' + seed); assert.equal(r.obstacles.filter(o => o.hit).length, 0, 'seed ' + seed); assert.ok(won(r));
 }
});
test('collision stuns instead of game over; idle runner still completes', () => { const r = createRun(1); for (let i = 0; i < 10000 && !r.done; i++) step(r, 1 / 120); assert.ok(r.done); assert.ok(r.obstacles.some(o => o.hit)); assert.equal(won(r), false); });
test('all four endings are reachable through affordable three-month transactions', () => {
 for (const [key, runs] of [['happy', 3], ['gebetan', 2], ['teman', 1], ['kenal', 0]]) {
  const s = initialState(); awardRun(20, true, true, s);
  for (let month = 1; month <= 3; month++) {
   grantSalary(s, () => .999);
   if (month <= runs) { awardRun(20, true, false, s); assert.ok(chooseAction(key === 'happy' ? 'NONGKRONG' : 'PULANG', s)); }
   const next = advanceMonth(s); assert.equal(next, month === 3 ? 'ending' : 'loading_work');
  }
  assert.equal(endingFor(s.love, s.totalMonths), key); assert.ok(s.money >= 0);
 }
});
test('Happy Ending remains reachable at each duration under optimal salaries', () => {
 for (const months of [1, 3, 6, 12]) {
  const s = initialState(); s.totalMonths = months; awardRun(20, true, true, s);
  for (let i = 0; i < months; i++) { grantSalary(s, () => .999); awardRun(20, true, false, s); chooseAction(s.money >= 50000 ? 'NONTON' : (s.money >= 10000 ? 'NONGKRONG' : 'PULANG'), s); advanceMonth(s); }
  assert.equal(endingFor(s.love, months), 'happy', String(months));
 }
});
test('corrupt and completed saves are rejected', () => {
 assert.ok(validSave(initialState()));
 for (const change of [{ money: -1 }, { love: NaN }, { character: 'unknown' }, { currentMonth: 4 }, { totalMonths: 0 }, { scene: 'ending' }, { dialogIndex: -1 }, { flags: null }]) assert.equal(!!validSave({ ...initialState(), ...change }), false);
});

