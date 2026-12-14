import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, advanceMonth, reset, GameState } from '../src/core/GameState.js';
import { validSave, recordEnding, readEndingHistory, ENDING_HISTORY_KEY } from '../src/core/Save.js';
import { endingFor, maxLovePossible } from '../src/config/balance.js';

test('all selectable durations can be saved and reach ending after their final month', () => {
 for (const months of [1, 6, 12]) {
  const state = initialState(); state.totalMonths = months; state.deadline.month = months;
  assert.equal(validSave(state), true);
  for (let month = 1; month <= months; month++) assert.equal(advanceMonth(state), month === months ? 'ending' : 'loading_work');
 }
 for (const months of [3, 0, 13]) { const state = initialState(); state.totalMonths = months; assert.equal(validSave(state), false); }
});

test('ending is capped by duration and target follows current balance', () => {
 assert.deepEqual([1, 6, 12].map(maxLovePossible), [103, 352, 745]);
 assert.equal(endingFor(1000, 1), 'teman');
 assert.equal(endingFor(1000, 6), 'gebetan');
 assert.equal(endingFor(1000, 12), 'happy');
});

test('ending history persists independently of game resets', () => {
 const values = new Map();
 const previous = globalThis.localStorage;
 globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
 try {
  assert.deepEqual(readEndingHistory(), []);
  recordEnding('teman'); recordEnding('happy'); recordEnding('teman');
  assert.deepEqual(readEndingHistory(), ['happy', 'teman']);
  reset('female', 12);
  assert.equal(GameState.totalMonths, 12);
  assert.ok(values.has(ENDING_HISTORY_KEY));
  assert.deepEqual(readEndingHistory(), ['happy', 'teman']);
 } finally { if (previous === undefined) delete globalThis.localStorage; else globalThis.localStorage = previous; }
});
