import { BALANCE } from '../../config/balance.js';
import { makeLevel } from './obstacles.js';
import { overlap } from './collision.js';
import { opponentSpeed } from './opponent.js';
export function createRun(seed, options) { return { seed, ...makeLevel(seed, options), x: 0, y: 0, vy: 0, opponentX: 210, opponentY: 0, opponentStun: 0, time: 0, stun: 0, energy: 3, exhausted: false, heartsCollected: 0, done: false, falling: false, fallen: false, playerFinish: null, opponentFinish: null }; }
export function jump(run) { if (run.y === 0 && !run.falling && !run.done) { run.vy = BALANCE.RUN.jump; run.y = .01; return true; } return false; }
export function releaseJump(run) { if (run.vy > BALANCE.RUN.shortJump) run.vy = BALANCE.RUN.shortJump; }
export function step(run, dt) {
 if (run.done) return;
 run.time += dt; run.stun = Math.max(0, run.stun - dt); run.opponentStun = Math.max(0, run.opponentStun - dt);
 if (!run.falling) run.x = Math.min(BALANCE.RUN.length, run.x + BALANCE.RUN.speed * (run.stun > 0 ? .35 : 1) * dt);
 run.opponentX = Math.min(BALANCE.RUN.length, run.opponentX + opponentSpeed(run.time, run.seed) * (run.opponentStun > 0 ? .38 : 1) * dt);
 run.opponentY = opponentLeapHeight(run);
 let overGap = false;
 for (const gap of run.gaps) if (run.x > gap.x + 12 && run.x < gap.x + gap.width - 12) { overGap = true; break; }
 if (run.y !== 0 || overGap || run.falling) {
  run.vy -= BALANCE.RUN.gravity * dt; run.y += run.vy * dt;
  if (run.y <= 0 && !run.falling) {
   if (overGap) run.falling = true;
   else { run.y = 0; run.vy = 0; }
  }
 }
 if (run.falling) { if (run.y < -260) { run.fallen = true; run.done = true; } return; }
 for (const o of run.obstacles) {
  if (!o.hit && overlap(run.x - 24, run.y, 48, 112, o.x, 0, o.width, o.height)) { o.hit = true; run.stun = BALANCE.RUN.stunSec; run.energy = Math.max(0, run.energy - 1); if (!run.energy) { run.exhausted = true; run.done = true; return; } }
  if (!o.opponentHit && overlap(run.opponentX - 24, run.opponentY, 48, 112, o.x, 0, o.width, o.height)) { o.opponentHit = true; run.opponentStun = BALANCE.RUN.stunSec; }
 }
 for (const b of run.birds) {
  if (!b.hit && overlap(run.x - 24, run.y, 48, 112, b.x + 28, b.y, b.width - 56, b.height - 26)) { b.hit = true; run.stun = BALANCE.RUN.stunSec; run.energy = Math.max(0, run.energy - 1); if (!run.energy) { run.exhausted = true; run.done = true; return; } }
  if (!b.opponentHit && overlap(run.opponentX - 24, run.opponentY, 48, 112, b.x + 28, b.y, b.width - 56, b.height - 26)) { b.opponentHit = true; run.opponentStun = BALANCE.RUN.stunSec; }
 }
 for (const h of run.hearts) {
  if (!h.taken && overlap(run.x - 34, run.y, 68, 140, h.x - 24, h.y - 24, 48, 48)) { h.taken = true; run.heartsCollected++; }
 }
 if (run.opponentX >= BALANCE.RUN.length && run.opponentFinish === null) run.opponentFinish = run.time;
 if (run.x >= BALANCE.RUN.length) { run.playerFinish = run.time; run.done = true; }
}
function opponentLeapHeight(run) {
 let height = 0;
 for (let group = 0; group < 3; group++) {
  const hazards = group === 0 ? run.gaps : group === 1 ? run.obstacles : run.birds;
  for (const hazard of hazards) {
   if (hazard.opponentAvoid === false) continue;
   const start = hazard.x - 205, span = hazard.width + 410, phase = (run.opponentX - start) / span;
   if (phase > 0 && phase < 1) height = Math.max(height, Math.sin(phase * Math.PI) * 240);
  }
 }
 return height;
}
export function won(run) { return run.done && !run.exhausted && !run.fallen && (run.opponentFinish === null || run.playerFinish <= run.opponentFinish); }

