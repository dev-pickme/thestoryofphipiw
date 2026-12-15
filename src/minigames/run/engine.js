import { BALANCE } from '../../config/balance.js';
import { GameState, update } from '../../core/GameState.js';
import { manifest, images } from '../../assets/manifest.js';
import { el, img } from '../../ui/dom.js';
import { audio } from '../../core/Audio.js';
import { createRun, step, jump, releaseJump, won } from './simulation.js';
import { Button } from '../../ui/Button.js';
import { save } from '../../core/Save.js';
export function startRunner(root, manager, onFinish, options = {}) {
 const run = createRun((GameState.seed + (GameState.flags.runPrologue ? 0 : GameState.currentMonth)) >>> 0, { gaps: !GameState.flags.runPrologue, month: GameState.currentMonth, totalMonths: GameState.totalMonths, ...options });
 const retryKey = 'retries:' + (GameState.flags.runPrologue ? 'prologue' : GameState.currentMonth);
 const energy = el('div', 'run-energy');
 const cells = Array.from({length:3}, () => img(manifest.energy_full));
 energy.append(...cells); root.append(energy);
 let retryCleanup;
 function exhausted() {
  GameState.flags['exhausted:' + (GameState.flags.runPrologue ? 'prologue' : GameState.currentMonth)] = true;
  save();
  const overlay = el('div', 'energy-overlay'), panel = el('section', 'energy-panel');
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Energi habis');
  const retries = GameState.flags[retryKey] || 0, cost = (retries + 1) * 5000;
  panel.append(el('h1', '', 'Energi Habis'), el('p', '', 'Istirahat dulu, yuk! Hati terkumpul: ' + run.heartsCollected));
  if (retries < 3) {
   const retry = Button('Lari Ulang −' + cost.toLocaleString('id-ID'), () => {
    if (GameState.money < cost) return;
    GameState.flags[retryKey] = retries + 1; update({money: GameState.money - cost}); save();
    controller.abort(); root.replaceChildren(); retryCleanup = startRunner(root, manager, onFinish, options);
   });
   retry.disabled = GameState.money < cost;
   panel.append(retry);
   if (retry.disabled) panel.append(el('p', '', 'Uang belum cukup untuk lari ulang.'));
  }
  panel.append(Button(retries >= 3 ? 'Lanjutkan permainan' : 'Selesaikan Lari', () => { overlay.remove(); onFinish(run.heartsCollected, false, false); }));
  overlay.append(panel); root.append(overlay); panel.querySelector('button:not(:disabled)').focus();
 }
 const canvas = el('canvas', 'run-canvas'); canvas.width = 1920; canvas.height = 1080; canvas.setAttribute('aria-label', 'Lintasan lari. Space atau ketuk untuk melompat.');
 const ctx = canvas.getContext('2d', { alpha: false }); ctx.imageSmoothingEnabled = false;
 const gender = GameState.character, other = gender === 'male' ? 'female' : 'male';
 const player = img(manifest[gender + '_run'], 'runner'), opponent = img(manifest[other + '_run'], 'runner shadow');
 const tracks = el('div', 'race-tracks'), pFill = el('div', 'race-fill'), oFill = el('div', 'race-fill'), pIcon = img(manifest[gender + '_run']), oIcon = img(manifest[other + '_run']);
 for (const [fill, icon, name] of [[oFill, oIcon, 'Lawan'], [pFill, pIcon, 'Kamu']]) { const bar = el('div', 'race-track'); bar.setAttribute('aria-label', name); bar.append(fill, icon); tracks.append(bar); }
 const counter = el('div', 'run-counter'), countText = el('span', '', '0/' + run.hearts.length), instructions = el('p', 'run-instructions', '');
 instructions.dataset.figmaNode = '34:1196'; instructions.textContent = 'Space / Tap untuk Lompat';
 const birdSprites = run.birds.map(bird => { const sprite = img(manifest.bird, 'run-bird'); sprite.setAttribute('aria-hidden', 'true'); return { bird, sprite }; });
 const countdown = el('div', 'run-countdown', '3'); countdown.setAttribute('role', 'status'); countdown.setAttribute('aria-label', 'Bersiap: 3'); root.append(countdown); let countdownLeft = 3, lastCount = 3;
 counter.append(el('span', '', 'Kumpulkan'), img(manifest.loveIcon), countText);
 root.append(canvas, ...birdSprites.map(entry => entry.sprite), opponent, player, tracks, img(manifest.raceFlag, 'race-flag'), counter, instructions);
 const controller = new AbortController(), signal = controller.signal;
 const down = () => { if (!run.done && countdownLeft <= 0 && !manager.paused && !manager.transitioning) { audio.unlock(); if (jump(run)) audio.sfx(); } };
 canvas.addEventListener('pointerdown', e => { e.preventDefault(); canvas.setPointerCapture(e.pointerId); down(); }, { signal });
 canvas.addEventListener('pointerup', () => releaseJump(run), { signal });
 canvas.addEventListener('pointercancel', () => releaseJump(run), { signal });
 document.addEventListener('keydown', e => { if (e.code === 'Space' && !e.target.closest('#modal, #global')) { e.preventDefault(); if (!e.repeat) down(); } }, { signal });
 document.addEventListener('keyup', e => { if (e.code === 'Space') releaseJump(run); }, { signal });
 const ground = 827, playerScreen = 151;
 let raf, last = performance.now(), accumulator = 0, oldHearts = -1, oldPose = '', oldOpponentPose = '', stopped = false;
 // Scenery is rendered from repository layers; GIFs stay animated as DOM images.
 function tile(key, y, height, speed, offset = 0) {
  const image = images[key]; if (!image) return; const width = image.naturalWidth / image.naturalHeight * height, start = -((run.x * speed + offset) % width);
  for (let x = start; x < 1920; x += width) ctx.drawImage(image, x, y, width, height);
 }
 function drawObject(key, x, bottom, width, height) { const image = images[key]; if (image && x > -400 && x < 2200) ctx.drawImage(image, x, bottom - height, width, height); }
 function frame(now) {
  if (stopped) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!manager.paused && !document.hidden && innerWidth >= innerHeight) {
   if (countdownLeft > 0) { countdownLeft = Math.max(0, countdownLeft - dt); const count = Math.ceil(countdownLeft); if (count !== lastCount) { lastCount = count; countdown.textContent = String(count); countdown.setAttribute('aria-label', 'Bersiap: ' + count); if (count) audio.sfx(); else countdown.remove(); } }
   else { accumulator += dt; while (accumulator >= 1 / 120) { step(run, 1 / 120); accumulator -= 1 / 120; } }
  }
  ctx.fillStyle = '#61c2fd'; ctx.fillRect(0, 0, 1920, 1080);
  tile('sky_run', 0, 1080, .05); tile('cloud_run', -120, 850, .18); tile('gbk_run', -100, 1100, .4, -1100);
  ctx.fillStyle = '#302e29'; ctx.fillRect(0, ground, 1920, 1080 - ground);
  const camera = run.x - playerScreen;
  const floor = images.platform_base, floorWidth = 247, floorStep = 221;
  // Clip the same world-space gaps used by collision: no invisible floor over a hole.
  ctx.save(); ctx.beginPath(); let solidStart = camera - 247;
  for (const gap of run.gaps) {
   if (gap.x + gap.width <= solidStart) continue;
   if (gap.x >= camera + 2167) break;
   if (gap.x > solidStart) ctx.rect(solidStart - camera, ground - 35, gap.x - solidStart, 400);
   solidStart = gap.x + gap.width;
  }
  if (solidStart < camera + 2167) ctx.rect(solidStart - camera, ground - 35, camera + 2167 - solidStart, 400);
  ctx.clip();
  for (let x = Math.floor((camera - 247) / floorStep) * floorStep; x < camera + 1920; x += floorStep) ctx.drawImage(floor, x - camera, ground - 35, floorWidth, 356);
  ctx.restore();
  drawObject('start', -camera + 100, ground, 49, 307);
  drawObject('finish', BALANCE.RUN.length - camera + 100, ground, 165, 445);
  ctx.font = '64px Jersey20'; ctx.fillStyle = '#fff';
  if (100 - camera > -200) ctx.fillText('Start', 45 - camera, ground - 335);
  if (BALANCE.RUN.length - camera < 1920) ctx.fillText('Finish', BALANCE.RUN.length - camera + 50, ground - 470);
  for (const o of run.obstacles) drawObject(o.big ? 'rintangan_pagar_besar' : 'rintangan_pagar_kecil', o.x - camera, ground, o.width, o.height);
  for (const { bird, sprite } of birdSprites) sprite.style.transform = 'translate(' + (bird.x - camera) + 'px,' + (ground - bird.y - bird.height) + 'px)';
  for (const h of run.hearts) if (!h.taken) drawObject('cinta_item', h.x - camera - 29, ground - h.y + 29, 58, 58);
  const pose = run.y !== 0 ? 'jump' : 'run'; if (pose !== oldPose) { player.src = manifest[gender + '_' + pose]; oldPose = pose; }
  player.style.transform = 'translate(' + (playerScreen - 54) + 'px,' + (ground - 150 - run.y) + 'px)';
  const opponentY = run.opponentY;
  const opponentPose = opponentY > 0 ? 'jump' : 'run'; if (opponentPose !== oldOpponentPose) { opponent.src = manifest[other + '_' + opponentPose]; oldOpponentPose = opponentPose; }
  opponent.style.transform = 'translate(' + Math.max(-150, Math.min(1940, run.opponentX - camera - 54)) + 'px,' + (ground - 150 - opponentY) + 'px)'; opponent.style.opacity = run.opponentStun > 0 ? '.18' : '.4';
  player.style.opacity = run.stun > 0 ? '.55' : '1';
  const pp = run.x / BALANCE.RUN.length, op = run.opponentX / BALANCE.RUN.length;
  pFill.style.width = pp * 100 + '%'; oFill.style.width = op * 100 + '%'; pIcon.style.left = pp * 1668 + 'px'; oIcon.style.left = op * 1668 + 'px';
  if (oldHearts !== run.heartsCollected) { if (oldHearts >= 0) audio.sfx('heart'); oldHearts = run.heartsCollected; countText.textContent = oldHearts + '/' + run.hearts.length; }
  cells.forEach((cell, i) => { cell.src = manifest[i < run.energy ? 'energy_full' : 'energy_empty']; });
  energy.setAttribute('aria-label', 'Energi ' + run.energy + ' dari 3');
  if (run.exhausted) { stopped = true; exhausted(); return; }
  if (run.done) { stopped = true; onFinish(run.heartsCollected, won(run), run.fallen); } else raf = requestAnimationFrame(frame);
 }
 raf = requestAnimationFrame(frame);
 return () => { stopped = true; cancelAnimationFrame(raf); controller.abort(); retryCleanup?.(); };
}

