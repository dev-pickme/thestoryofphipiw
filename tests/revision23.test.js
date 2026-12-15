import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, won } from '../src/minigames/run/simulation.js';
import { normalizeSettings } from '../src/core/Settings.js';
test('three separate collisions exhaust energy without repeatedly charging the same obstacle', () => {
 const r = createRun(1, {gaps:false}); r.gaps=[]; r.birds=[]; r.hearts=[];
 for (let i=0;i<3;i++) {
  r.obstacles=[{x:r.x,width:100,height:120,hit:false}];
  step(r,1/120); assert.equal(r.energy,2-i);
  step(r,1/120); assert.equal(r.energy,2-i);
 }
 assert.equal(r.done,true); assert.equal(r.exhausted,true); assert.equal(won(r),false);
 assert.equal(createRun(1).energy,3);
});
test('dialogue preferences migrate and remain independent of effects', () => {
 const s=normalizeSettings({sfx:false,dialogue:true,dialogueVolume:2});
 assert.equal(s.dialogue,true); assert.equal(s.dialogueVolume,1); assert.equal(s.sfx,false);
});
