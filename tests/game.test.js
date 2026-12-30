import test from 'node:test';
import assert from 'node:assert/strict';
import { BALANCE, salary, maxLovePossible, endingFor, runReward } from '../src/config/balance.js';
import { initialState, prepareSalary, grantSalary, awardRun, chooseAction, advanceMonth, recordFall, canRun } from '../src/core/GameState.js';
import { normalizeSettings } from '../src/core/Settings.js';
import { validSave } from '../src/core/Save.js';
import { makeLevel } from '../src/minigames/run/obstacles.js';
import { createRun, jump, step, won } from '../src/minigames/run/simulation.js';
test('salary is offered without credit, stays stable across reload, and is claimed only once', () => {
 const s = initialState(); const amount = prepareSalary(s, () => .99);
 assert.equal(amount, 30000); assert.equal(s.money, 0);
 const restored = JSON.parse(JSON.stringify(s)); assert.equal(prepareSalary(restored, () => 0), amount);
 grantSalary(restored); grantSalary(restored); assert.equal(restored.money, amount);
});
test('monthly courses have only small fences and reachable gaps for 100 seeds', () => {
 for (let seed = 0; seed < 100; seed++) {
  const r = createRun(seed); assert.ok(r.gaps.length > 0); assert.ok(r.obstacles.every(o => !o.big && o.height === 117));
  for (const gap of r.gaps) { assert.ok(gap.width >= 160 && gap.width <= 200); assert.ok(!r.hearts.some(h => h.x > gap.x && h.x < gap.x + gap.width)); }
 }
});
test('falling ends the monthly run and cannot be rescued by midair jumping', () => {
 const r = createRun(1);
 for (let i = 0; i < 10000 && !r.done; i++) step(r, 1 / 120);
 assert.ok(r.done && r.fallen); assert.ok(r.x < BALANCE.RUN.length); assert.equal(jump(r), false); assert.equal(won(r), false);
});
test('fall keeps collected hearts, grants no finish bonus, and locks exactly the next month across reload', () => {
 let s = initialState(); s.totalMonths = 6; s.currentMonth = 2;
 recordFall(4, s); recordFall(4, s); assert.equal(s.love, 4); assert.equal(s.flags.injuredUntilMonth, 3);
 s = JSON.parse(JSON.stringify(s)); advanceMonth(s); assert.equal(s.currentMonth, 3); assert.equal(canRun(s), false);
 advanceMonth(s); assert.equal(s.currentMonth, 4); assert.equal(canRun(s), true);
});
test('fall on final month still reaches ending without an extra month', () => {
 const s = initialState(); s.currentMonth = 3; recordFall(2, s); assert.equal(advanceMonth(s), 'ending');
});
test('older volume settings migrate and slider values clamp to valid range', () => {
 assert.deepEqual(normalizeSettings({ bgm: false, sfx: true }), { bgm: false, sfx: true, dialogue: true, dialogueVolume: .60, bgmVolume: .60, sfxVolume: .65, fullscreen: false, autoDialog: false });
 assert.equal(normalizeSettings({ sfxVolume: 5 }).sfxVolume, 1);
 assert.equal(normalizeSettings({ bgmVolume: -2 }).bgmVolume, 0);
});
test('all salaries are reachable, inclusive, and multiples of 1000', () => {
 const values = Array.from({ length: 21 }, (_, i) => salary(() => (i + .1) / 21));
 assert.equal(values[0], 10000); assert.equal(values.at(-1), 30000);
 assert.equal(new Set(values).size, 21); values.forEach(v => assert.equal(v % 1000, 0));
});
test('reload/re-entry cannot duplicate salary, run rewards, or purchases', () => {
 const s = initialState(); assert.equal(grantSalary(s, () => 0), 10000); grantSalary(s, () => .999); assert.equal(s.money, 10000);
 assert.equal(chooseAction('NONTON', s), false); assert.equal(s.money, 10000);
 awardRun(20, true, true, s); awardRun(20, true, true, s); assert.equal(s.love, 25);
 s.money = 50000; assert.equal(chooseAction('NONTON', s), true); chooseAction('NONTON', s); assert.equal(s.money, 0); assert.equal(s.love, 40);
 assert.equal(chooseAction('NONGKRONG', s), false);
});
test('ending thresholds and top ending reflect each duration', () => {
 for (const n of [3, 12]) { const max = maxLovePossible(n); for (const [r, key] of [[0, 'kenal'], [.149, 'kenal'], [.15, 'teman'], [.349, 'teman'], [.35, 'gebetan'], [.599, 'gebetan'], [.60, 'happy'], [1, 'happy']]) assert.equal(endingFor(max * r, n), key); }
 assert.equal(endingFor(maxLovePossible(1), 1), 'teman'); assert.equal(endingFor(maxLovePossible(1) * .35, 1), 'teman');
 assert.equal(endingFor(maxLovePossible(6), 6), 'gebetan'); assert.equal(endingFor(maxLovePossible(6) * .60, 6), 'gebetan');
 assert.equal(endingFor(maxLovePossible(12) * .60, 12), 'happy');
 assert.equal(runReward(0, false), 2); assert.equal(maxLovePossible(1), 70); assert.equal(maxLovePossible(3), 175); assert.equal(maxLovePossible(6), 280); assert.equal(maxLovePossible(12), 550);
});
test('seeded pools are reproducible and obstacles allow full jumps', () => {
 assert.deepEqual(makeLevel(42), makeLevel(42)); assert.notDeepEqual(makeLevel(42), makeLevel(43));
 for (let seed = 0; seed < 100; seed++) { const l = makeLevel(seed); assert.equal(l.hearts.length, 20); for (let i = 1; i < l.obstacles.length; i++) assert.ok(l.obstacles[i].x - l.obstacles[i - 1].x >= BALANCE.RUN.minGap); }
});
test('perfect physical runs collect every heart, clear all fences, and win for 100 seeds', () => {
 for (let seed = 0; seed < 100; seed++) {
  const r = createRun(seed);
  for (let frames = 0; frames < 10000 && !r.done; frames++) {
   const next = [...r.obstacles, ...r.gaps].filter(o => o.x > r.x - 50).sort((a,b) => a.x-b.x)[0];
   if (next && next.x - r.x < 165 && next.x > r.x && r.y === 0) jump(r);
   step(r, 1 / 120);
  }
  assert.ok(r.done); assert.equal(r.heartsCollected, 20, 'seed ' + seed); assert.equal(r.obstacles.filter(o => o.hit).length, 0, 'seed ' + seed); assert.ok(won(r));
 }
});
test('prologue fences stun without holes; idle tutorial still finishes', () => { const r = createRun(1, { gaps: false }); for (let i = 0; i < 10000 && !r.done; i++) step(r, 1 / 120); assert.ok(r.done); assert.equal(r.fallen, false); assert.ok(r.obstacles.some(o => o.hit)); assert.equal(won(r), false); });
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
test('best ending is capped by duration under optimal salaries', () => {
 for (const [months, expected] of [[1, 'teman'], [3, 'happy'], [6, 'gebetan'], [12, 'happy']]) {
  const s = initialState(); s.totalMonths = months; awardRun(20, true, true, s);
  for (let i = 0; i < months; i++) { grantSalary(s, () => .999); awardRun(20, true, false, s); chooseAction(s.money >= 50000 ? 'NONTON' : (s.money >= 10000 ? 'NONGKRONG' : 'PULANG'), s); advanceMonth(s); }
  assert.equal(endingFor(s.love, months), expected, String(months));
 }
});
test('corrupt and completed saves are rejected', () => {
 assert.ok(validSave(initialState()));
 for (const change of [{ money: -1 }, { love: NaN }, { character: 'unknown' }, { currentMonth: 4 }, { totalMonths: 0 }, { scene: 'ending' }, { dialogIndex: -1 }, { flags: null }]) assert.equal(!!validSave({ ...initialState(), ...change }), false);
});

