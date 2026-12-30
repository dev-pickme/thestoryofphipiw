import { scene, background, withHUD } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { GameState, update } from '../core/GameState.js';
import { save } from '../core/Save.js';
import { audio } from '../core/Audio.js';
import { manifest } from '../assets/manifest.js';

import { renderTutorial } from './meracikHelpers.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const TOTAL_SERVINGS = 20;
const SUSHI_COUNT = 14;
const BOARD_W = 1600;
const ZONE_X = BOARD_W / 2; // 800px — zona mengambil persis di tengah papan
const ZONE_HALF_W = 108;
const LANES = [
  { id: 0, label: 'Atas', dir: -1, y: 91 },    // kanan -> kiri
  { id: 1, label: 'Tengah', dir: 1, y: 240 },  // kiri -> kanan
  { id: 2, label: 'Bawah', dir: -1, y: 389 }   // kanan -> kiri
];

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

/** Membuat ilustrasi piring berisi sushi (+5 hati) atau jebakan wasabi (-2 hati). */
function buildDishArt(kind, variant = 0) {
  const svg = svgEl('svg', { viewBox: '0 0 124 92', class: 'eat-dish-svg', 'aria-hidden': 'true' });

  // Piring keramik
  const rim = kind === 'wasabi' ? '#c8e6b4' : '#f7f2e7';
  const ring = kind === 'wasabi' ? '#589a32' : '#d2c2a8';
  svg.append(
    svgEl('ellipse', { cx: 62, cy: 52, rx: 56, ry: 34, fill: '#302e29', opacity: 0.28 }),
    svgEl('ellipse', { cx: 62, cy: 48, rx: 54, ry: 33, fill: rim, stroke: '#302e29', 'stroke-width': 3 }),
    svgEl('ellipse', { cx: 62, cy: 47, rx: 41, ry: 23, fill: 'none', stroke: ring, 'stroke-width': 2.5 })
  );

  if (kind === 'wasabi') {
    // Jebakan Wasabi: gundukan pasta hijau mencolok + garis uap pedas
    svg.append(
      svgEl('path', { d: 'M 38 56 Q 40 34 56 26 Q 63 14 70 28 Q 86 35 86 56 Q 62 66 38 56 Z', fill: '#6bc42e', stroke: '#2d4a14', 'stroke-width': 3 }),
      svgEl('path', { d: 'M 47 52 Q 55 30 64 24 Q 72 34 77 52 Q 62 58 47 52 Z', fill: '#97eb51' }),
      svgEl('circle', { cx: 62, cy: 36, r: 4, fill: '#c8ff8c' }),
      svgEl('path', { d: 'M 46 24 Q 42 15 47 9 M 63 16 Q 66 8 61 3 M 79 23 Q 83 14 78 9', fill: 'none', stroke: '#7cd838', 'stroke-width': 3, 'stroke-linecap': 'round' })
    );
    return svg;
  }

  if (variant % 3 === 0) {
    // Salmon Nigiri
    svg.append(
      svgEl('rect', { x: 35, y: 38, width: 54, height: 22, rx: 10, fill: '#fffdf8', stroke: '#302e29', 'stroke-width': 2.5 }),
      svgEl('path', { d: 'M 30 42 Q 62 18 94 42 Q 86 51 62 49 Q 38 51 30 42 Z', fill: '#ff7d52', stroke: '#302e29', 'stroke-width': 2.5 }),
      svgEl('path', { d: 'M 44 33 L 52 44 M 60 29 L 68 43 M 75 33 L 82 43', stroke: '#ffd1b8', 'stroke-width': 2.5, 'stroke-linecap': 'round' })
    );
  } else if (variant % 3 === 1) {
    // Tamago Nigiri (telur kuning + nori)
    svg.append(
      svgEl('rect', { x: 36, y: 39, width: 52, height: 20, rx: 9, fill: '#fffdf8', stroke: '#302e29', 'stroke-width': 2.5 }),
      svgEl('rect', { x: 33, y: 27, width: 58, height: 18, rx: 7, fill: '#ffca3a', stroke: '#302e29', 'stroke-width': 2.5 }),
      svgEl('rect', { x: 56, y: 26, width: 12, height: 34, rx: 2, fill: '#263829', stroke: '#302e29', 'stroke-width': 2 })
    );
  } else {
    // Maki Sushi (2 potong roll)
    for (const [cx, cy] of [[47, 45], [76, 48]]) {
      svg.append(
        svgEl('ellipse', { cx, cy, rx: 16, ry: 13, fill: '#263829', stroke: '#302e29', 'stroke-width': 2.5 }),
        svgEl('ellipse', { cx, cy: cy - 1, rx: 12, ry: 9, fill: '#fffdf8' }),
        svgEl('circle', { cx: cx - 2, cy: cy - 1, r: 4.5, fill: '#ff6d4d' }),
        svgEl('circle', { cx: cx + 4, cy: cy, r: 3.2, fill: '#79c942' })
      );
    }
  }
  return svg;
}

function buildServingsDeck() {
  const kinds = [
    ...Array.from({ length: SUSHI_COUNT }, () => 'sushi'),
    ...Array.from({ length: TOTAL_SERVINGS - SUSHI_COUNT }, () => 'wasabi')
  ];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  // Hindari 3 wasabi berurutan agar ritme permainan adil dan seru
  for (let i = 2; i < kinds.length; i++) {
    if (kinds[i] === 'wasabi' && kinds[i - 1] === 'wasabi' && kinds[i - 2] === 'wasabi') {
      const swapIdx = kinds.findIndex((k, idx) => idx > i && k === 'sushi');
      if (swapIdx !== -1) [kinds[i], kinds[swapIdx]] = [kinds[swapIdx], kinds[i]];
    }
  }
  return kinds.map((kind, index) => ({
    id: index + 1,
    kind,
    variant: index,
    laneIndex: index % LANES.length,
    speed: 255 + (index % 4) * 26
  }));
}

export default scene((m, root) => {
  background(root, 'caffee');

  const stage = el('div', 'coffee-stage eat-stage');
  const meja = el('div', 'coffee-meja');
  meja.append(img(manifest.meja));
  const stepPill = el('div', 'coffee-step-pill eat-step-pill');
  stage.append(meja, stepPill);
  root.append(stage);

  const key = 'eat:' + GameState.currentMonth;
  const standalone = Boolean(GameState.flags.standaloneMinigame);
  const state = GameState.flags[key] ??= {
    done: false,
    served: 0,
    resolved: 0,
    sushiTaken: 0,
    wasabiHit: 0,
    missed: 0,
    roundLove: 0
  };

  let deck = [];
  let activePlates = [];
  let spawnTimer = 0.45;
  let raf = 0;
  let last = performance.now();
  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => { timers.delete(id); if (stage.isConnected) fn(); }, ms);
    timers.add(id);
    return id;
  };
  const active = () => !m.paused && !document.hidden && (!document.body.classList.contains('mobile-portrait') || document.body.classList.contains('portrait-stage'));
  const persist = () => { if (!standalone) { update({ flags: GameState.flags }); save(); } };

  function renderGame() {
    stage.replaceChildren(meja, stepPill);
    activePlates = [];
    spawnTimer = 0.35;

    if (state.done) {
      showSummary();
      return;
    }

    state.served = 0;
    state.resolved = 0;
    state.sushiTaken = 0;
    state.wasabiHit = 0;
    state.missed = 0;
    state.roundLove = 0;
    deck = buildServingsDeck();

    const servingStat = el('span', 'eat-serving-stat', `0/${TOTAL_SERVINGS}`);
    stepPill.replaceChildren(el('span', '', 'Sajian'), servingStat);

    const tutorial = renderTutorial([
      ['Ambil sushi pas di zona tengah (+5 ♥)', false],
      ['Hindari jebakan wasabi (-2 ♥)', false]
    ], 'Makan Bersama');
    tutorial.classList.add('eat-tutorial');

    const scoreBox = el('div', 'coffee-gram-box eat-score-box');
    const scoreLabel = el('p', 'coffee-gram-label', 'Skor Hati Ronde');
    const scoreReadout = el('div', 'eat-score-readout');
    const loveStat = el('span', 'eat-love-stat', '0');
    const scoreIcon = img(manifest.loveIcon, 'eat-score-icon');
    scoreReadout.append(scoreIcon, loveStat);
    const progWrap = el('div', 'coffee-progress-wrap eat-progress-wrap');
    const progFill = el('div', 'coffee-progress-fill');
    progFill.style.setProperty('--progress', '0');
    progWrap.append(progFill);
    scoreBox.append(scoreLabel, scoreReadout, progWrap);

    const board = el('div', 'eat-board');
    const colLabels = el('div', 'eat-col-labels');
    colLabels.append(
      el('span', 'eat-col-tag', '← Datang Kiri / Kanan →'),
      el('span', 'eat-col-tag is-center', 'ZONA MENGAMBIL'),
      el('span', 'eat-col-tag', '← Datang Kanan / Kiri →')
    );

    const zoneBox = el('div', 'eat-zone');
    const zoneLabel = el('span', 'eat-zone-label', 'PAS DI SINI');
    zoneBox.append(zoneLabel);

    const chopsticks = el('div', 'eat-chopsticks', '🥢');
    const lanesWrap = el('div', 'eat-lanes');
    const zonePads = [];

    for (const lane of LANES) {
      const track = el('div', 'eat-lane');
      track.dataset.lane = String(lane.id);
      const belt = el('div', 'eat-belt ' + (lane.dir > 0 ? 'is-right' : 'is-left'));
      const dirTag = el('span', 'eat-lane-dir', `${lane.id + 1} ${lane.dir > 0 ? '→' : '←'}`);
      const pad = el('button', 'eat-zone-pad');
      pad.type = 'button';
      pad.setAttribute('aria-label', `Ambil sajian jalur ${lane.id + 1} di zona tengah`);
      pad.onpointerdown = e => { e.preventDefault(); grabBestInLane(lane.id); };
      pad.onkeydown = e => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); grabBestInLane(lane.id); } };
      zonePads.push(pad);
      track.append(belt, dirTag, pad);
      lanesWrap.append(track);
    }

    const plateLayer = el('div', 'eat-plate-layer');
    const fxLayer = el('div', 'eat-fx-layer');
    board.append(colLabels, zoneBox, lanesWrap, plateLayer, chopsticks, fxLayer);

    const controlsHint = el('div', 'coffee-direction-cue eat-controls-hint', 'Klik / Tap piring pas di zona tengah · Tekan 1 / 2 / 3');
    stage.append(tutorial, scoreBox, board, controlsHint);

    function syncStats() {
      const sign = state.roundLove > 0 ? '+' : '';
      servingStat.textContent = `${state.resolved}/${TOTAL_SERVINGS}`;
      loveStat.textContent = `${sign}${state.roundLove}`;
      loveStat.classList.toggle('is-negative', state.roundLove < 0);
      loveStat.classList.toggle('is-positive', state.roundLove > 0);
      const ratio = Math.min(1, state.resolved / TOTAL_SERVINGS);
      progFill.style.setProperty('--progress', ratio.toFixed(3));
      if (state.resolved >= TOTAL_SERVINGS) progFill.classList.add('is-done');
    }

    function spawnFloater(x, y, text, cls) {
      const pop = el('div', 'eat-floater ' + cls, text);
      pop.style.left = x + 'px';
      pop.style.top = y + 'px';
      fxLayer.append(pop);
      const anim = pop.animate([
        { transform: 'translate(-50%, 0) scale(0.9)', opacity: 1 },
        { transform: 'translate(-50%, -56px) scale(1.1)', opacity: 0 }
      ], { duration: 760, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
      anim.onfinish = () => pop.remove();
    }

    function animateChopsticks(x, y) {
      chopsticks.style.left = x + 'px';
      chopsticks.style.top = (y - 34) + 'px';
      chopsticks.classList.remove('is-snapping');
      void chopsticks.offsetWidth;
      chopsticks.classList.add('is-snapping');
    }

    function completeIfFinished() {
      if (state.resolved < TOTAL_SERVINGS || state.done) return;
      state.done = true;
      persist();
      audio.sfx('ting');
      later(() => { showSummary(); }, 650);
    }

    function resolvePlate(plate, reason) {
      if (plate.resolved) return;
      plate.resolved = true;
      plate.el.disabled = true;
      state.resolved++;
      const idx = activePlates.indexOf(plate);
      if (idx !== -1) activePlates.splice(idx, 1);

      if (reason === 'sushi') {
        state.sushiTaken++;
        state.roundLove += 5;
        if (!standalone) GameState.love += 5;
        audio.sfx('ting');
        audio.sfx('heart');
        animateChopsticks(plate.x, plate.lane.y);
        plate.el.classList.add('is-grabbed-sushi');
        spawnFloater(plate.x, plate.lane.y - 26, '+5 ♥', 'is-good');
        later(() => plate.el.remove(), 340);
      } else if (reason === 'wasabi') {
        state.wasabiHit++;
        state.roundLove -= 2;
        if (!standalone) GameState.love = Math.max(0, GameState.love - 2);
        audio.sfx('spill');
        animateChopsticks(plate.x, plate.lane.y);
        plate.el.classList.add('is-grabbed-wasabi');
        board.classList.remove('is-wasabi-shake');
        void board.offsetWidth;
        board.classList.add('is-wasabi-shake');
        spawnFloater(plate.x, plate.lane.y - 26, '-2 ♥ Wasabi!', 'is-bad');
        later(() => plate.el.remove(), 380);
      } else {
        if (plate.kind === 'sushi') state.missed++;
        plate.el.remove();
      }

      persist();
      syncStats();
      completeIfFinished();
    }

    function tryGrabPlate(plate) {
      if (!active() || state.done || !plate || plate.resolved) return;
      if (plate.kind === 'wasabi') {
        resolvePlate(plate, 'wasabi');
        return;
      }
      const inZone = Math.abs(plate.x - ZONE_X) <= ZONE_HALF_W;
      if (inZone) {
        resolvePlate(plate, 'sushi');
      } else {
        audio.sfx('click');
        plate.el.classList.remove('is-miss-wobble');
        void plate.el.offsetWidth;
        plate.el.classList.add('is-miss-wobble');
        spawnFloater(plate.x, plate.lane.y - 22, 'Belum pas!', 'is-warn');
      }
    }

    function grabBestInLane(laneId) {
      if (!active() || state.done) return;
      const candidates = activePlates
        .filter(p => !p.resolved && p.lane.id === laneId)
        .sort((a, b) => Math.abs(a.x - ZONE_X) - Math.abs(b.x - ZONE_X));
      const inZone = candidates.find(p => Math.abs(p.x - ZONE_X) <= ZONE_HALF_W);
      if (inZone) {
        tryGrabPlate(inZone);
      } else if (candidates[0] && Math.abs(candidates[0].x - ZONE_X) <= ZONE_HALF_W + 65) {
        tryGrabPlate(candidates[0]);
      } else {
        audio.sfx('click');
        spawnFloater(ZONE_X, LANES[laneId].y - 16, 'Kosong', 'is-warn');
      }
    }

    stage._onKeyDown = e => {
      if (!active() || state.done) return;
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        grabBestInLane(Number(e.key) - 1);
      }
    };

    function spawnNextServing() {
      if (state.served >= TOTAL_SERVINGS) return false;
      const spec = deck[state.served];
      const lane = LANES[spec.laneIndex];
      const startX = lane.dir > 0 ? -90 : BOARD_W + 90;
      const tooClose = activePlates.some(p => p.lane.id === lane.id && Math.abs(p.x - startX) < 230);
      if (tooClose) return false;

      state.served++;
      const btn = el('button', 'eat-plate is-' + spec.kind);
      btn.type = 'button';
      btn.dataset.kind = spec.kind;
      btn.dataset.id = String(spec.id);
      btn.setAttribute('aria-label', spec.kind === 'wasabi' ? 'Jebakan Wasabi, hindari' : 'Sushi di piring');
      btn.append(buildDishArt(spec.kind, spec.variant));
      btn.style.top = lane.y + 'px';
      btn.style.left = startX + 'px';

      const plate = {
        id: spec.id,
        kind: spec.kind,
        lane,
        x: startX,
        speed: spec.speed,
        el: btn,
        resolved: false
      };
      btn.onpointerdown = e => { e.preventDefault(); tryGrabPlate(plate); };
      btn.onkeydown = e => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); tryGrabPlate(plate); } };
      plateLayer.append(btn);
      activePlates.push(plate);
      return true;
    }

    stage._tickEat = dt => {
      if (state.done) return;
      spawnTimer -= dt;
      if (spawnTimer <= 0 && state.served < TOTAL_SERVINGS) {
        if (spawnNextServing()) spawnTimer = 1.15;
        else spawnTimer = 0.25;
      }

      let anyInZone = false;
      for (let i = activePlates.length - 1; i >= 0; i--) {
        const p = activePlates[i];
        p.x += p.lane.dir * p.speed * dt;
        p.el.style.left = p.x.toFixed(1) + 'px';
        const inZone = Math.abs(p.x - ZONE_X) <= ZONE_HALF_W;
        p.el.classList.toggle('is-in-zone', inZone);
        if (inZone) anyInZone = true;

        if ((p.lane.dir > 0 && p.x > BOARD_W + 115) || (p.lane.dir < 0 && p.x < -115)) {
          resolvePlate(p, 'exit');
        }
      }
      zoneBox.classList.toggle('is-lit', anyInZone);
    };

    syncStats();
  }

  function showSummary() {
    stage.replaceChildren(meja, stepPill);
    stepPill.replaceChildren(el('span', '', 'Sajian'), el('span', '', `${TOTAL_SERVINGS}/${TOTAL_SERVINGS}`));
    const panel = el('section', 'meracik-panel eat-result-box');
    const netSign = state.roundLove > 0 ? '+' : '';

    const header = el('header', 'meracik-header');
    header.append(
      el('h1', '', 'Makan Bersama Selesai!'),
      el('p', '', state.wasabiHit === 0 && state.sushiTaken >= 10
        ? 'Mantap! Pilihan sushimu tepat sasaran dan bebas jebakan wasabi!'
        : 'Kalian selesai menyantap 20 sajian sushi bersama.')
    );

    const statsGrid = el('div', 'eat-summary-grid');
    statsGrid.append(
      statCard('Total Sajian', `${TOTAL_SERVINGS}/${TOTAL_SERVINGS}`),
      statCard('Sushi Terambil', `${state.sushiTaken} (+${state.sushiTaken * 5})`),
      statCard('Jebakan Wasabi', `${state.wasabiHit} (−${state.wasabiHit * 2})`)
    );

    const rewardBadgeWrap = el('div', 'fore-finish-rewards eat-summary-reward');
    const loveBadge = el('span', 'fore-finish-badge');
    loveBadge.append(img(manifest.loveIcon), el('span', '', `${netSign}${state.roundLove} Hati`));
    rewardBadgeWrap.append(loveBadge);

    const actions = el('div', 'eat-result-actions');
    const resetRound = () => {
      state.done = false;
      state.served = 0;
      state.resolved = 0;
      state.sushiTaken = 0;
      state.wasabiHit = 0;
      state.missed = 0;
      state.roundLove = 0;
      persist();
      renderGame();
    };

    if (standalone) {
      const replay = el('button', 'button', 'Main Lagi');
      replay.type = 'button';
      replay.onclick = () => { audio.sfx('click'); resetRound(); };
      const back = el('button', 'button', 'Kembali ke Menu Minigame');
      back.type = 'button';
      back.onclick = () => {
        audio.sfx('place');
        delete GameState.flags.standaloneMinigame;
        m.go('minigame_menu');
      };
      actions.append(replay, back);
    } else {
      const next = el('button', 'button', 'Lanjut Mengobrol');
      next.type = 'button';
      next.onclick = () => {
        audio.sfx('place');
        GameState.dialogIndex = 0;
        m.go('story_eat');
      };
      actions.append(next);
    }

    panel.append(header, statsGrid, rewardBadgeWrap, actions);
    stage.append(panel);
  }

  function statCard(label, value) {
    const c = el('div', 'eat-stat-card');
    c.append(el('small', '', label), el('strong', '', value));
    return c;
  }

  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (active()) stage._tickEat?.(dt);
    raf = requestAnimationFrame(loop);
  }

  const keyHandler = e => stage._onKeyDown?.(e);
  addEventListener('keydown', keyHandler);
  renderGame();
  raf = requestAnimationFrame(loop);

  return withHUD(root, () => {
    cancelAnimationFrame(raf);
    removeEventListener('keydown', keyHandler);
    timers.forEach(clearTimeout);
    timers.clear();
  });
});
