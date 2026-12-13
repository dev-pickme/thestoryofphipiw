import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, prepareSalary } from '../src/core/GameState.js';
import { salary } from '../src/config/balance.js';
import { createRun, jump, step, won } from '../src/minigames/run/simulation.js';
test('short campaign pays 10–15k; longer campaigns pay 10–30k', () => {
 for (const months of [1, 6, 12]) {
  const max = months === 1 ? 15000 : 30000;
  for (let i = 0; i < 100; i++) { const value = salary(() => i / 100, months); assert.ok(value >= 10000 && value <= max); assert.equal(value % 1000, 0); }
  assert.equal(salary(() => .999, months), max);
 }
 const s = initialState(); s.flags['salaryOffer:1'] = 5000; assert.equal(prepareSalary(s), 10000);
 s.flags['salary:1'] = 5000; assert.equal(prepareSalary(s), 5000, 'already paid salaries remain immutable');
});
test('one-month challenge is harder but all 20 hearts remain collectible across 100 seeds', () => {
 for (let seed = 0; seed < 100; seed++) {
  const normal = createRun(seed, { month: 1, totalMonths: 6 }), r = createRun(seed, { month: 1, totalMonths: 1 });
  assert.ok(r.difficulty > normal.difficulty); assert.ok(r.gaps.length > normal.gaps.length); assert.equal(r.hearts.length, 20);
  for (let frame = 0; frame < 10000 && !r.done; frame++) {
   const next = [...r.obstacles, ...r.gaps].filter(o => o.x > r.x - 50).sort((a,b) => a.x-b.x)[0];
   if (next && next.x - r.x < 165 && next.x > r.x && r.y === 0) jump(r);
   step(r, 1 / 120);
  }
  assert.ok(won(r)); assert.equal(r.heartsCollected, 20); assert.ok(r.obstacles.every(o => !o.hit));
 }
 const tutorial = createRun(42, { gaps: false, totalMonths: 1 }); assert.equal(tutorial.difficulty, 1); assert.equal(tutorial.gaps.length, 0);
});
