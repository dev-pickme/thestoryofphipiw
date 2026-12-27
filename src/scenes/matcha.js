import { scene, background, withHUD } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { GameState, update } from '../core/GameState.js';
import { save } from '../core/Save.js';
import { audio } from '../core/Audio.js';
import { renderStepPill, renderTutorial, mountPourSlider } from './meracikHelpers.js';

const base = import.meta.env.BASE_URL + 'assets/gameplay/meracik/';
const matchaAsset = name => base + 'matcha/' + name + '.png';
const kopiAsset = name => base + 'kopi/' + name + '.png';

export default scene((m, root) => {
  background(root, 'cs_darker');

  const stage = el('div', 'coffee-stage matcha-stage');
  const meja = el('div', 'coffee-meja');
  meja.append(img(kopiAsset('meja')));
  const stepPill = el('div', 'coffee-step-pill');
  stage.append(meja, stepPill);
  root.append(stage);

  const key = 'matcha:' + GameState.currentMonth;
  const state = GameState.flags[key] ??= {
    step: 0,
    temperature: 0,
    overheated: false,
    spilled: false,
    heatAwarded: false,
    dissolveAwarded: false,
    serveAwarded: false
  };
  if (state.step === undefined) state.step = 0;

  // step: 0 buka kaleng, 1 tuang matcha, 2 transisi bowl ke kiri, 3 memanaskan air,
  // 4 tuang air panas 40ml, 5 kocok matcha (~15x rotasi), 6 saring matcha ke server,
  // 7 sajikan matcha ke cangkir, 8 selesai bersih, 9 selesai tumpah
  let pourLevel = 0, pourTarget = 0, pourCompleted = false, transitionTimer = 0, seamlessKettle = false;
  let emitted = 0, landed = 0, spawnAcc = 0, powderSoundTimer = 0;
  let heating = false, heatDone = false, cooling = false, coolTimer = 0, dingPlayed = false, bubbleTimer = 0;
  const POWDER_TOTAL = 120;
  const TARGET_WHISK_ROTATIONS = 15;
  const TARGET_WHISK_RAD = TARGET_WHISK_ROTATIONS * Math.PI * 2;
  const activeParticles = [];
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (stage.isConnected) fn(); }, ms); timers.add(id); return id; };
  let raf, last = performance.now();

  const active = () => !m.paused && !document.hidden && (!document.body.classList.contains('mobile-portrait') || document.body.classList.contains('portrait-stage'));
  function persist() { update({ flags: GameState.flags }); save(); }

  function makeBowl(cls = '') {
    const bowlBack = el('div', 'matcha-bowl-back' + (cls ? ' ' + cls : ''));
    bowlBack.append(img(matchaAsset('bowl_back')));
    const fillWrap = el('div', 'matcha-fill-wrap' + (cls ? ' ' + cls : ''));
    fillWrap.append(img(matchaAsset('matcha_fill')));
    const liquidOval = el('div', 'matcha-liquid-oval' + (cls ? ' ' + cls : ''));
    const bowlFront = el('div', 'matcha-bowl-front' + (cls ? ' ' + cls : ''));
    bowlFront.append(img(matchaAsset('bowl_front')));
    return { bowlBack, fillWrap, liquidOval, bowlFront };
  }

  // Warna permukaan matcha di side-view bowl berinterpolasi halus dari seduhan olive ke busa celadon cerah.
  function applyBowlFroth(liquidOval, frothy) {
    const t = Math.max(0, Math.min(1, frothy));
    const mix = (a, b) => Math.round(a + (b - a) * t);
    const inner = `rgb(${mix(106, 165)}, ${mix(132, 200)}, ${mix(44, 82)})`;
    const mid = `rgb(${mix(92, 142)}, ${mix(116, 174)}, ${mix(34, 62)})`;
    const outer = `rgb(${mix(72, 114)}, ${mix(94, 142)}, ${mix(24, 46)})`;
    liquidOval.style.setProperty('--liq-inner', inner);
    liquidOval.style.setProperty('--liq-mid', mid);
    liquidOval.style.setProperty('--liq-outer', outer);
    liquidOval.style.setProperty('--foam-sheen', (t * 0.65).toFixed(3));
  }

  // Posisi ujung corong gooseneck teko kopi (711x446, ujung di 5,93) saat terangkat & miring -60deg.
  function kettleSpoutPos(level) {
    const theta = (-level * 60) * Math.PI / 180;
    const cx = 1373.5 - level * 100;
    const cy = 577 - level * 273;
    const lx = 5 - 355.5;
    const ly = 93 - 223;
    return {
      x: cx + lx * Math.cos(theta) - ly * Math.sin(theta),
      y: cy + lx * Math.sin(theta) + ly * Math.cos(theta)
    };
  }

  // Posisi bibir kiri mangkok (404x206 dari left:1090 top:245) saat diangkat & dimiringkan -65.34deg di atas saringan.
  function strainBowlLipPos(level) {
    const theta = (-level * 65.34) * Math.PI / 180;
    const cx = 1292 - level * 146;
    const cy = 348 - level * 122;
    const lx = -172;
    const ly = -82;
    return {
      x: cx + lx * Math.cos(theta) - ly * Math.sin(theta),
      y: cy + lx * Math.sin(theta) + ly * Math.cos(theta)
    };
  }

  // Posisi ujung corong porselen server (488x488, spout di 56,360 dari 1024) saat miring -45deg di atas cangkir.
  function serveSpoutPos(level) {
    const theta = (-level * 45) * Math.PI / 180;
    const cx = 1225.5 - level * 66;
    const cy = 373 - level * 67;
    const lx = 56 * (488 / 1024) - 244;
    const ly = 360 * (488 / 1024) - 244;
    return {
      x: cx + lx * Math.cos(theta) - ly * Math.sin(theta),
      y: cy + lx * Math.sin(theta) + ly * Math.cos(theta)
    };
  }

  function createMatchaStreamSvg(cls) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'matcha-strain-svg' + (cls ? ' ' + cls : ''));
    svg.setAttribute('viewBox', '0 0 1920 1080');
    const main = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    main.setAttribute('class', 'matcha-strain-path');
    const hi = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    hi.setAttribute('class', 'matcha-strain-hi');
    svg.append(main, hi);
    return { svg, main, hi };
  }

  // Titik tuang bubuk matcha mengikuti mulut kaleng saat miring (center 1196.3, 540.2 - level*85.45).
  function tinMouth(level) {
    const theta = (-level * 105) * Math.PI / 180;
    const cx = 1196.31;
    const cy = 540.21 - level * 85.45;
    const lx = -34 + Math.random() * 68;
    const ly = -146;
    return {
      x: cx + lx * Math.cos(theta) - ly * Math.sin(theta),
      y: cy + lx * Math.sin(theta) + ly * Math.cos(theta)
    };
  }

  function spawnPowder(stream, flow) {
    const isPuff = Math.random() < 0.28;
    const node = el('span', 'matcha-powder-particle' + (isPuff ? ' is-puff' : ''));
    const mouth = tinMouth(pourLevel);
    const startX = mouth.x + (Math.random() - 0.5) * 20;
    const startY = mouth.y + (Math.random() - 0.5) * 12;
    const endX = 960 + (Math.random() - 0.5) * 165;
    const vy = 45 + Math.random() * 80 + flow * 115;
    const dy = Math.max(50, 782 - startY);
    const fall = (-vy + Math.sqrt(vy * vy + 2 * 920 * dy)) / 920;
    node.style.left = startX + 'px';
    node.style.top = startY + 'px';
    stream.append(node);
    activeParticles.push({
      node,
      x: startX,
      y: startY,
      vx: (endX - startX) / fall + (Math.random() - 0.5) * 24,
      vy,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 240,
      isPuff
    });
  }

  function spawnOpenMist(x, y, count = 10, green = '#86c941') {
    for (let i = 0; i < count; i++) {
      const p = el('span', 'matcha-dust-puff');
      p.style.left = x + (Math.random() - 0.5) * 140 + 'px';
      p.style.top = y + (Math.random() - 0.5) * 20 + 'px';
      p.style.background = green;
      stage.append(p);
      const anim = p.animate([
        { transform: 'translate(0, 0) scale(0.6)', opacity: 0.9 },
        { transform: `translate(${(Math.random() - 0.5) * 70}px, ${-40 - Math.random() * 45}px) scale(1.4)`, opacity: 0 }
      ], { duration: 480 + Math.random() * 240, easing: 'ease-out', fill: 'forwards' });
      anim.onfinish = () => p.remove();
    }
  }

  function renderPrep() {
    stage.replaceChildren(meja, stepPill);
    renderStepPill(stepPill, 0, 4);

    const s = state.step;
    const tutorial = renderTutorial([
      ['Buka kaleng matcha', s >= 1],
      ['Tuangkan bubuk matcha ke mangkok', s >= 2]
    ], 'Persiapan');
    const items = tutorial.querySelectorAll('li');

    if (s === 0) {
      const tin = el('div', 'matcha-tin-idle');
      tin.append(img(matchaAsset('kaleng')));

      const lid = el('button', 'matcha-lid');
      lid.type = 'button';
      lid.setAttribute('aria-label', 'Klik untuk buka kaleng');
      lid.append(img(matchaAsset('tutup_kaleng')));

      const cue = el('div', 'coffee-direction-cue matcha-lid-cue', 'Klik untuk buka kaleng');
      stage.append(tutorial, tin, lid, cue);

      let opening = false;
      lid.onclick = () => {
        if (opening || !active()) return;
        opening = true;
        lid.disabled = true;
        cue.remove();
        audio.sfx('tinOpen');
        items[0]?.classList.add('is-done');
        lid.classList.add('is-opening');
        spawnOpenMist(960, 628, 12);
        later(() => tin.classList.add('is-moving-to-pour'), 140);
        later(() => { state.step = 1; persist(); render(); }, 720);
      };
      return;
    }

    if (s === 1) {
      pourLevel = 0;
      pourTarget = 0;
      pourCompleted = false;
      transitionTimer = 0;
      emitted = 0;
      landed = 0;
      spawnAcc = 0;
      powderSoundTimer = 0;
      activeParticles.length = 0;

      const { bowlBack, fillWrap, bowlFront } = makeBowl('is-entering');
      const stream = el('div', 'matcha-pour-stream');
      const tin = el('div', 'matcha-tin-pour');
      tin.append(img(matchaAsset('kaleng')));

      const meter = el('div', 'coffee-grind-meter matcha-meter');
      meter.style.left = '50%';
      const meterText = el('span', '', 'Tuangkan bubuk matcha');
      const meterWrap = el('div', 'coffee-progress-wrap');
      const meterFill = el('div', 'coffee-progress-fill');
      meterFill.style.setProperty('--progress', '0');
      meterWrap.append(meterFill);
      meter.append(meterText, meterWrap);

      const { slider, cue, setPour, stopSliding } = mountPourSlider({
        label: 'Slide ke atas untuk menuangkan matcha',
        cueText: 'Slide ke atas untuk menuangkan matcha',
        cueClass: 'matcha-pour-cue',
        isActive: active,
        isDone: () => pourCompleted,
        onTarget: v => { pourTarget = v; }
      });

      stage.append(tutorial, bowlBack, stream, fillWrap, bowlFront, tin, meter, slider, cue);

      stage._applyMatchaPour = () => {
        slider.style.setProperty('--pour', pourLevel.toFixed(4));
        tin.style.setProperty('--pour-level', pourLevel.toFixed(4));
      };

      stage._setBowlFill = ratio => {
        const clamped = Math.max(0, Math.min(1, ratio));
        fillWrap.style.setProperty('--fill', clamped.toFixed(3));
        meterFill.style.setProperty('--progress', clamped.toFixed(3));
      };

      stage._completeMatchaPrep = () => {
        if (pourCompleted) return;
        pourCompleted = true;
        stopSliding();
        setPour(0);
        cue.remove();
        stage._setBowlFill(1);
        meterFill.classList.add('is-done');
        items[1]?.classList.add('is-done');
        audio.sfx('ting');
        audio.sfx('heart');
        spawnOpenMist(960, 775, 14, '#7ac33b');
        later(() => {
          tin.classList.add('is-leaving');
          slider.classList.add('is-leaving');
          meter.classList.add('is-leaving');
        }, 420);
      };
      return;
    }

    // s === 2: Figma 147:2364 (persiapan_4), mangkok bergeser halus ke kiri menuju Fase Memanaskan Air
    const { bowlBack, fillWrap, bowlFront } = makeBowl();
    fillWrap.style.setProperty('--fill', '1');
    stage.append(tutorial, bowlBack, fillWrap, bowlFront);
    later(() => {
      bowlBack.classList.add('is-shifting');
      fillWrap.classList.add('is-shifting');
      bowlFront.classList.add('is-shifting');
    }, 520);
    later(() => { state.step = 3; persist(); render(); }, 1220);
  }

  function showDoneActions({ allowReplay = true } = {}) {
    if (stage.querySelector('.matcha-done-actions')) return;
    const actions = el('div', 'matcha-done-actions');
    const standalone = Boolean(GameState.flags.standaloneMinigame);
    if (allowReplay) {
      const replayBtn = el('button', 'button matcha-replay-btn', 'Main Lagi');
      replayBtn.onclick = () => {
        if (!active()) return;
        audio.sfx('click');
        state.step = 0;
        state.temperature = 0;
        state.overheated = false;
        state.spilled = false;
        state.heatAwarded = false;
        state.dissolveAwarded = false;
        state.serveAwarded = false;
        persist();
        render();
      };
      actions.append(replayBtn);
    }
    const backBtn = el('button', 'button', standalone ? 'Kembali ke Menu Minigame' : 'Lanjut Nikmati Matcha');
    backBtn.onclick = () => {
      if (!active()) return;
      audio.sfx('place');
      if (standalone) {
        delete GameState.flags.standaloneMinigame;
        m.go('minigame_menu');
      } else {
        GameState.dialogIndex = 0;
        m.go('story_matcha');
      }
    };
    actions.append(backBtn);
    stage.append(actions);
  }

  // Fase Memanaskan Air (Langkah 2/4 - Figma 144:1854, 146:2154, 146:2197, 157:1354)
  function renderHeat() {
    stage._tickStep = null;
    stage.replaceChildren(meja, stepPill);
    renderStepPill(stepPill, 1, 4);

    heating = false;
    heatDone = false;
    cooling = false;
    coolTimer = 0;
    dingPlayed = false;
    bubbleTimer = 0;
    state.temperature = 0;
    state.overheated = false;

    const tutorial = renderTutorial([
      ['Hidupkan kompor elektrik', false],
      ['Tunggu air panas hingga 70° dan matikan kompor', false]
    ], 'Memanaskan Air');
    const tutorialItems = tutorial.querySelectorAll('li');

    const { bowlBack, fillWrap, bowlFront } = makeBowl('is-left');
    fillWrap.style.setProperty('--fill', '1');

    const kompor = el('div', 'coffee-kompor');
    kompor.append(img(kopiAsset('kompor')));

    const cattle = el('div', 'coffee-cattle');
    cattle.append(img(kopiAsset('cattle')));

    stage.append(tutorial, bowlBack, fillWrap, bowlFront, kompor, cattle);

    const steam = el('div', 'coffee-steam');
    steam.append(el('span', 'coffee-steam-puff'), el('span', 'coffee-steam-puff'), el('span', 'coffee-steam-puff'));

    const glow = el('div', 'coffee-stove-glow');

    const powerBtn = el('button', 'coffee-stove-power');
    powerBtn.type = 'button';
    powerBtn.setAttribute('aria-label', 'Tombol daya kompor');

    const promptBox = el('div', 'coffee-stove-prompt', 'Nyalakan kompor');

    const thermo = el('div', 'coffee-thermo matcha-thermo');
    const thermoFill = el('div', 'coffee-thermo-fill');
    const thermoBadge = el('div', 'coffee-thermo-badge', '0°');
    thermo.append(thermoFill, thermoBadge);

    stage.append(steam, glow, powerBtn, promptBox, thermo);

    function updateThermo() {
      const temp = Math.floor(state.temperature);
      const ratio = Math.max(0, Math.min(1, state.temperature / 100));
      thermoFill.style.setProperty('--temp', ratio.toFixed(3));
      thermoBadge.style.setProperty('--temp', ratio.toFixed(3));
      thermoBadge.textContent = temp + '°';

      const ready = temp >= 70 && temp <= 80;
      const hot = temp > 80;
      const warming = temp < 70;
      thermoFill.classList.toggle('is-ready', ready);
      thermoFill.classList.toggle('is-hot', hot);
      thermoBadge.classList.toggle('is-warming', warming);
      thermoBadge.classList.toggle('is-ready', ready);
      thermoBadge.classList.toggle('is-hot', hot);
    }

    function completeHeat(message) {
      heatDone = true;
      cooling = false;
      tutorialItems[1]?.classList.add('is-done');
      promptBox.hidden = true;
      powerBtn.disabled = true;
      state.step = 4;
      if (!state.heatAwarded) {
        state.heatAwarded = true;
        GameState.love += 5;
      }
      audio.sfx('heart');
      persist();

      const toast = el('div', 'coffee-heat-toast', message);
      stage.append(toast);
      thermo.classList.add('is-leaving');
      kompor.classList.add('is-leaving');
      glow.classList.add('is-leaving');
      cattle.classList.remove('is-boiling');
      cattle.classList.add('is-moving-to-dissolve');
      later(() => audio.sfx('place'), 760);
      bowlBack.classList.add('is-recentering');
      fillWrap.classList.add('is-recentering');
      bowlFront.classList.add('is-recentering');
      seamlessKettle = true;
      later(() => { render(); }, 950);
    }

    function toggleStove() {
      if (!active() || heatDone || cooling) return;
      audio.sfx('click');
      if (!heating) {
        heating = true;
        tutorialItems[0]?.classList.add('is-done');
        glow.classList.add('is-on');
        if (state.temperature >= 70) {
          promptBox.textContent = 'Matikan kompor';
          promptBox.hidden = false;
        } else {
          promptBox.hidden = true;
        }
        return;
      }

      if (state.temperature < 70) {
        heating = false;
        glow.classList.remove('is-on');
        promptBox.textContent = 'Nyalakan kompor';
        promptBox.hidden = false;
        return;
      }

      // Matikan kompor setelah >= 70°
      heating = false;
      glow.classList.remove('is-on');
      cattle.classList.remove('is-boiling');
      steam.classList.remove('is-active');
      powerBtn.disabled = true;
      promptBox.hidden = true;

      if (state.overheated) {
        // Jika mencapai 100°, air harus didinginkan/distabilkan 10 detik menuju 80°.
        cooling = true;
        coolTimer = 10;
        const meter = el('div', 'coffee-grind-meter matcha-cool-meter');
        meter.style.left = '50%';
        const label = el('span', '', 'Menstabilkan suhu ke 80° (00:10)');
        const wrap = el('div', 'coffee-progress-wrap');
        const fill = el('div', 'coffee-progress-fill');
        fill.style.setProperty('--progress', '0');
        wrap.append(fill);
        meter.append(label, wrap);
        stage.append(meter);

        stage._tickCooldown = dt => {
          coolTimer = Math.max(0, coolTimer - dt);
          const ratio = 1 - coolTimer / 10;
          state.temperature = 100 - 20 * ratio;
          updateThermo();
          fill.style.setProperty('--progress', ratio.toFixed(3));
          label.textContent = `Menstabilkan suhu ke 80° (00:${String(Math.ceil(coolTimer)).padStart(2, '0')})`;
          if (coolTimer <= 0) {
            stage._tickCooldown = null;
            fill.classList.add('is-done');
            meter.classList.add('is-leaving');
            audio.sfx('ting');
            completeHeat('+5 hati! Suhu stabil 80°');
          }
        };
        return;
      }

      audio.sfx('ting');
      completeHeat('+5 hati! Suhu pas ' + Math.floor(state.temperature) + '°');
    }

    powerBtn.onclick = toggleStove;

    stage._updateHeat = updateThermo;
    stage._onReach70 = () => {
      if (dingPlayed) return;
      dingPlayed = true;
      audio.sfx('ting');
      cattle.classList.add('is-boiling');
      steam.classList.add('is-active');
      promptBox.textContent = 'Matikan kompor';
      promptBox.hidden = false;
    };
    stage._onOverheat100 = () => {
      if (state.overheated) return;
      state.overheated = true;
      promptBox.textContent = 'Terlalu panas! Matikan kompor';
      promptBox.hidden = false;
    };

    updateThermo();
  }

  // Fase Larutkan Matcha (Langkah 3/4 - Figma 144:1897, 144:2047, 147:2297, 147:2408, 148:2450, 148:2555, 154:1166)
  function renderDissolve() {
    stage._tickStep = null;
    stage.replaceChildren(meja, stepPill);
    renderStepPill(stepPill, 2, 4);

    const s = state.step;
    const finished = s >= 7;
    const tutorial = renderTutorial([
      ['Tuang air panas secara perlahan sebanyak 40ml', s >= 5],
      ['Kocok matcha hingga berbusa', s >= 6],
      ['Saring matcha ke server', s >= 7]
    ], 'Larutkan Matcha');
    const items = tutorial.querySelectorAll('li');
    stage.append(tutorial);

    // Sub-step 1 (step 4): Tuang air panas 40ml menggunakan slider vertikal (Figma 144:1897 & 144:2047)
    if (s === 4) {
      let waterLevel = 0, waterTarget = 0, mlPoured = 0, done = false, soundTimer = 0, steamTimer = 0;

      const { bowlBack, fillWrap, liquidOval, bowlFront } = makeBowl();
      fillWrap.style.setProperty('--fill', '1');
      applyBowlFroth(liquidOval, 0);

      const kettle = el('div', 'matcha-kettle-pour' + (seamlessKettle ? ' is-from-heat' : ''));
      seamlessKettle = false;
      kettle.append(img(kopiAsset('cattle')));

      const waterSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      waterSvg.setAttribute('class', 'matcha-water-svg');
      waterSvg.setAttribute('viewBox', '0 0 1920 1080');
      const waterMain = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      waterMain.setAttribute('class', 'matcha-water-path');
      const waterHi = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      waterHi.setAttribute('class', 'matcha-water-hi');
      waterSvg.append(waterMain, waterHi);

      const ripple = el('div', 'matcha-water-ripple');
      const steamWrap = el('div', 'matcha-hot-steam');
      steamWrap.append(el('span', 'coffee-steam-puff'), el('span', 'coffee-steam-puff'), el('span', 'coffee-steam-puff'));

      const meter = el('div', 'coffee-grind-meter matcha-ml-meter');
      const meterText = el('span', '', 'Tuang air panas (0 / 40 ml)');
      const meterWrap = el('div', 'coffee-progress-wrap');
      const meterFill = el('div', 'coffee-progress-fill');
      meterFill.style.setProperty('--progress', '0');
      meterWrap.append(meterFill);
      meter.append(meterText, meterWrap);

      const { slider, cue, setPour, stopSliding } = mountPourSlider({
        label: 'Slide ke atas untuk menuangkan air',
        cueText: 'Slide ke atas untuk menuangkan air',
        cueClass: 'matcha-water-cue',
        isActive: active,
        isDone: () => done,
        onTarget: v => { waterTarget = v; }
      });

      stage.append(bowlBack, fillWrap, liquidOval, bowlFront, waterSvg, ripple, steamWrap, kettle, meter, slider, cue);

      stage._tickStep = dt => {
        const rate = waterTarget < waterLevel ? 14 : 10;
        waterLevel += (waterTarget - waterLevel) * (1 - Math.exp(-rate * dt));
        if (Math.abs(waterTarget - waterLevel) < 0.0005) waterLevel = waterTarget;

        slider.style.setProperty('--pour', waterLevel.toFixed(4));
        kettle.style.setProperty('--pour-level', waterLevel.toFixed(4));

        const lowering = waterTarget <= 0.18 || waterTarget < waterLevel - 0.04;
        const effective = lowering ? 0 : Math.min(waterLevel, waterTarget);
        const flow = lowering ? 0 : Math.max(0, (effective - 0.18) / 0.82);
        const activePour = !done && flow > 0.02;

        waterSvg.classList.toggle('is-on', activePour);
        ripple.classList.toggle('is-on', activePour);
        steamWrap.classList.toggle('is-on', activePour || mlPoured > 8);

        if (activePour) {
          const spout = kettleSpoutPos(waterLevel);
          const ratio = Math.min(1, mlPoured / 40);
          const targetY = 786 - ratio * 6;
          const midX = (spout.x + 960) * 0.5 - 26 * flow;
          const midY = (spout.y + targetY) * 0.5 + 14;
          const d = `M ${spout.x.toFixed(1)} ${spout.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} 960 ${targetY.toFixed(1)}`;
          const w = 3.5 + flow * 7.5;
          waterMain.setAttribute('d', d);
          waterHi.setAttribute('d', d);
          waterMain.style.strokeWidth = w.toFixed(1);
          waterHi.style.strokeWidth = Math.max(1.4, w * 0.36).toFixed(1);

          // Semakin tinggi slider, semakin deras aliran air panas (14-30 ml/detik).
          mlPoured = Math.min(40, mlPoured + dt * (5 + flow * 22));
          soundTimer += dt;
          if (soundTimer >= Math.max(0.11, 0.22 - flow * 0.09)) {
            soundTimer = 0;
            audio.sfx('pour');
          }
          steamTimer += dt;
          if (steamTimer >= 0.26) {
            steamTimer = 0;
            spawnOpenMist(960, 775, 2, 'rgba(235, 248, 224, 0.85)');
          }
        }

        const ratio = Math.min(1, mlPoured / 40);
        liquidOval.style.setProperty('--liq-opacity', Math.min(0.95, ratio * 1.45).toFixed(3));
        liquidOval.style.setProperty('--liq-fill', Math.max(0.18, ratio).toFixed(3));
        fillWrap.style.opacity = String(Math.max(0.15, 1 - ratio * 0.85));
        meterFill.style.setProperty('--progress', ratio.toFixed(3));
        meterText.textContent = `Tuang air panas (${Math.round(mlPoured)} / 40 ml)`;

        if (!done && mlPoured >= 40) {
          done = true;
          mlPoured = 40;
          waterTarget = 0;
          stopSliding();
          setPour(0);
          cue.remove();
          waterSvg.classList.remove('is-on');
          ripple.classList.remove('is-on');
          meterFill.classList.add('is-done');
          items[0]?.classList.add('is-done');
          audio.sfx('ting');
          later(() => {
            kettle.classList.add('is-leaving');
            slider.classList.add('is-leaving');
            meter.classList.add('is-leaving');
          }, 260);
          later(() => { state.step = 5; persist(); render(); }, 920);
        }
      };
      return;
    }

    // Sub-step 2 (step 5): Kocok matcha hingga berbusa (~15 rotasi - Figma 147:2297 & 147:2408)
    if (s === 5) {
      let totalRad = 0, lastAngle = null, dragging = false, done = false;
      let whiskSoundRad = 0, spinDeg = 0, targetWx = 0, targetWy = 0, targetWrot = 0, wx = 0, wy = 0, wrot = 0;
      let bubbleSpawnTimer = 0;

      const { bowlBack, fillWrap, liquidOval, bowlFront } = makeBowl();
      fillWrap.style.opacity = '0.15';
      liquidOval.style.setProperty('--liq-opacity', '0.96');
      liquidOval.style.setProperty('--liq-fill', '1');
      applyBowlFroth(liquidOval, 0);

      const chasen = el('div', 'matcha-chasen');
      chasen.append(img(matchaAsset('chasen')));

      const topview = el('div', 'matcha-topview');
      const topviewImg = img(matchaAsset('topview_bowl'));
      const tvLiquid = el('div', 'matcha-topview-liquid');
      const tvFroth = el('div', 'matcha-topview-froth');
      const tvSwirl = el('div', 'matcha-topview-swirl');
      const tvFoam = el('div', 'matcha-topview-foam');
      const tvBubbles = el('div', 'matcha-topview-bubbles');
      tvLiquid.append(tvFroth, tvSwirl, tvFoam, tvBubbles);

      const tvGuide = el('div', 'matcha-topview-guide', '↻');
      const tvHit = el('button', 'matcha-topview-hit');
      tvHit.type = 'button';
      tvHit.setAttribute('aria-label', 'Putar untuk mengocok matcha hingga berbusa');
      topview.append(topviewImg, tvLiquid, tvGuide, tvHit);

      const cue = el('div', 'coffee-direction-cue matcha-whisk-cue', 'Kocok matcha secara merata');

      const meter = el('div', 'coffee-grind-meter matcha-whisk-meter');
      const meterText = el('span', '', `Aduk perlahan bubuk matcha (0/${TARGET_WHISK_ROTATIONS})`);
      const meterWrap = el('div', 'coffee-progress-wrap');
      const meterFill = el('div', 'coffee-progress-fill');
      meterFill.style.setProperty('--progress', '0');
      meterWrap.append(meterFill);
      meter.append(meterText, meterWrap);

      stage.append(bowlBack, fillWrap, liquidOval, chasen, bowlFront, topview, cue, meter);

      function spawnFoamBubble() {
        const dot = el('span', 'matcha-foam-dot');
        const ang = Math.random() * Math.PI * 2;
        const rad = 28 + Math.random() * 138;
        const size = 4 + Math.random() * 9;
        dot.style.width = size + 'px';
        dot.style.height = size + 'px';
        dot.style.left = (198 + Math.cos(ang) * rad - size / 2).toFixed(1) + 'px';
        dot.style.top = (192 + Math.sin(ang) * rad - size / 2).toFixed(1) + 'px';
        tvBubbles.append(dot);
        if (tvBubbles.children.length > 26) tvBubbles.firstElementChild?.remove();
      }

      function applyWhiskVisuals(ratio, dirSign = 1) {
        tvFroth.style.setProperty('--froth', ratio.toFixed(3));
        tvSwirl.style.setProperty('--froth', ratio.toFixed(3));
        tvFoam.style.setProperty('--froth', ratio.toFixed(3));
        spinDeg += dirSign * 4;
        tvSwirl.style.setProperty('--spin', spinDeg.toFixed(1));
        applyBowlFroth(liquidOval, ratio);

        const turns = Math.min(TARGET_WHISK_ROTATIONS, Math.floor(totalRad / (Math.PI * 2)));
        meterFill.style.setProperty('--progress', ratio.toFixed(3));
        meterText.textContent = `Aduk perlahan bubuk matcha (${turns}/${TARGET_WHISK_ROTATIONS})`;
      }

      function finishWhisk() {
        if (done) return;
        done = true;
        dragging = false;
        totalRad = TARGET_WHISK_RAD;
        tvHit.disabled = true;
        tvHit.classList.remove('is-whisking');
        tvGuide.classList.add('is-hidden');
        cue.remove();
        targetWx = 0;
        targetWy = 0;
        targetWrot = 0;
        for (let i = 0; i < 8; i++) spawnFoamBubble();
        applyWhiskVisuals(1);
        meterFill.classList.add('is-done');
        meterText.textContent = `Matcha berbusa! (${TARGET_WHISK_ROTATIONS}/${TARGET_WHISK_ROTATIONS})`;
        items[1]?.classList.add('is-done');
        audio.sfx('ting');
        later(() => {
          chasen.classList.add('is-leaving');
          topview.classList.add('is-leaving');
          meter.classList.add('is-leaving');
        }, 420);
        later(() => { state.step = 6; persist(); render(); }, 1080);
      }

      function handleSwirlPoint(clientX, clientY) {
        if (done || !active()) return;
        const rect = topview.getBoundingClientRect();
        const scale = rect.width / 600 || 1;
        const dx = (clientX - rect.left) / scale - 300;
        const dy = (clientY - rect.top) / scale - 300;
        const dist = Math.hypot(dx, dy);
        if (dist < 22) return;

        const angle = Math.atan2(dy, dx);
        const normR = Math.min(1, dist / 185);
        targetWx = Math.cos(angle) * normR * 36;
        targetWy = Math.sin(angle) * normR * 7;
        targetWrot = Math.cos(angle) * normR * -7;

        if (lastAngle !== null) {
          let delta = angle - lastAngle;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta <= -Math.PI) delta += Math.PI * 2;
          const stepRad = Math.min(0.95, Math.abs(delta));
          if (stepRad > 0.005) {
            totalRad = Math.min(TARGET_WHISK_RAD, totalRad + stepRad);
            whiskSoundRad += stepRad;
            bubbleSpawnTimer += stepRad;
            if (whiskSoundRad >= 2.2) {
              whiskSoundRad = 0;
              audio.sfx('whisk');
            }
            if (bubbleSpawnTimer >= 3.2) {
              bubbleSpawnTimer = 0;
              spawnFoamBubble();
            }
            const ratio = totalRad / TARGET_WHISK_RAD;
            applyWhiskVisuals(ratio, Math.sign(delta) || 1);
            if (totalRad >= TARGET_WHISK_RAD) finishWhisk();
          }
        }
        lastAngle = angle;
      }

      tvHit.onpointerdown = e => {
        if (done || !active()) return;
        try { tvHit.setPointerCapture(e.pointerId); } catch {}
        dragging = true;
        lastAngle = null;
        tvHit.classList.add('is-whisking');
        tvGuide.classList.add('is-hidden');
        handleSwirlPoint(e.clientX, e.clientY);
      };
      tvHit.onpointermove = e => {
        if (!dragging || done || !active()) return;
        handleSwirlPoint(e.clientX, e.clientY);
      };
      const stopWhisk = () => {
        dragging = false;
        lastAngle = null;
        tvHit.classList.remove('is-whisking');
        targetWx = 0;
        targetWy = 0;
        targetWrot = 0;
      };
      tvHit.onpointerup = stopWhisk;
      tvHit.onpointercancel = stopWhisk;
      tvHit.onkeydown = e => {
        if (done || !active() || ![' ', 'Enter', 'ArrowRight', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        tvGuide.classList.add('is-hidden');
        totalRad = Math.min(TARGET_WHISK_RAD, totalRad + Math.PI * 2);
        const ratio = totalRad / TARGET_WHISK_RAD;
        targetWx = Math.cos(totalRad * 0.7) * 28;
        targetWy = Math.sin(totalRad * 0.7) * 6;
        spawnFoamBubble();
        audio.sfx('whisk');
        applyWhiskVisuals(ratio, 1);
        if (totalRad >= TARGET_WHISK_RAD) finishWhisk();
      };

      stage._tickStep = dt => {
        const smooth = 1 - Math.exp(-18 * dt);
        wx += (targetWx - wx) * smooth;
        wy += (targetWy - wy) * smooth;
        wrot += (targetWrot - wrot) * smooth;
        chasen.style.setProperty('--wx', wx.toFixed(1) + 'px');
        chasen.style.setProperty('--wy', wy.toFixed(1) + 'px');
        chasen.style.setProperty('--wrot', wrot.toFixed(2) + 'deg');
      };
      return;
    }

    // Sub-step 3 (step 6): Saring matcha ke server (Figma 148:2450, 148:2555, 154:1166)
    const serverWrap = el('div', 'matcha-server-wrap is-entering');
    const serverImg = img(matchaAsset('server'));
    const serverFill = el('div', 'matcha-server-fill');
    serverFill.style.setProperty('--fill', '0');
    const serverRipple = el('div', 'matcha-server-ripple');
    serverWrap.append(serverImg, serverFill, serverRipple);

    const strainer = el('div', 'matcha-strainer is-entering');
    strainer.append(img(matchaAsset('strainer')));

    stage.append(serverWrap, strainer);

    let strainLevel = 0, strainTarget = 0, strainFill = 0, strainDone = false;
    let strainSoundTimer = 0, dropTimer = 0;

    const strainBowl = el('div', 'matcha-strain-bowl');
    const { bowlBack, fillWrap, liquidOval, bowlFront } = makeBowl();
    fillWrap.style.opacity = '0.2';
    liquidOval.style.setProperty('--liq-opacity', '0.96');
    liquidOval.style.setProperty('--liq-fill', '1');
    applyBowlFroth(liquidOval, 1);
    strainBowl.append(bowlBack, fillWrap, liquidOval, bowlFront);

    const upperStream = createMatchaStreamSvg('');
    const lowerStream = createMatchaStreamSvg('is-lower');

    const meter = el('div', 'coffee-grind-meter matcha-strain-meter');
    const meterText = el('span', '', 'Saring matcha ke server (0%)');
    const meterWrap = el('div', 'coffee-progress-wrap');
    const meterFill = el('div', 'coffee-progress-fill');
    meterFill.style.setProperty('--progress', '0');
    meterWrap.append(meterFill);
    meter.append(meterText, meterWrap);

    const { slider, cue, setPour, stopSliding } = mountPourSlider({
      label: 'Slide ke atas untuk menyaring matcha',
      cueText: 'Slide ke atas untuk menyaring matcha',
      cueClass: 'matcha-strain-cue',
      isActive: active,
      isDone: () => strainDone,
      onTarget: v => { strainTarget = v; }
    });

    stage.append(lowerStream.svg, strainBowl, upperStream.svg, meter, slider, cue);

    function spawnStrainDrop() {
      const drop = el('span', 'matcha-strain-drop');
      drop.style.left = (954 + (Math.random() - 0.5) * 26).toFixed(1) + 'px';
      drop.style.top = '474px';
      stage.append(drop);
      const anim = drop.animate([
        { transform: 'translateY(0) scale(1)', opacity: 0.95 },
        { transform: 'translateY(264px) scale(0.85)', opacity: 0.85 }
      ], { duration: 420 + Math.random() * 140, easing: 'cubic-bezier(.45,0,.9,.75)', fill: 'forwards' });
      anim.onfinish = () => drop.remove();
    }

    stage._tickStep = dt => {
      const rate = strainTarget < strainLevel ? 14 : 10;
      strainLevel += (strainTarget - strainLevel) * (1 - Math.exp(-rate * dt));
      if (Math.abs(strainTarget - strainLevel) < 0.0005) strainLevel = strainTarget;

      slider.style.setProperty('--pour', strainLevel.toFixed(4));
      strainBowl.style.setProperty('--pour', strainLevel.toFixed(4));

      const lowering = strainTarget <= 0.16 || strainTarget < strainLevel - 0.04;
      const effective = lowering ? 0 : Math.min(strainLevel, strainTarget);
      const flow = lowering ? 0 : Math.max(0, (effective - 0.16) / 0.84);
      const activePour = !strainDone && flow > 0.02;

      upperStream.svg.classList.toggle('is-on', activePour);
      lowerStream.svg.classList.toggle('is-on', activePour);
      serverRipple.classList.toggle('is-on', activePour);

      if (activePour) {
        const lip = strainBowlLipPos(strainLevel);
        const mx = 964;
        const my = 414;
        const dUp = `M ${lip.x.toFixed(1)} ${lip.y.toFixed(1)} Q ${((lip.x + mx) * 0.5 - 14).toFixed(1)} ${((lip.y + my) * 0.5 + 8).toFixed(1)} ${mx} ${my}`;
        const w = 5 + flow * 9;
        upperStream.main.setAttribute('d', dUp);
        upperStream.hi.setAttribute('d', dUp);
        upperStream.main.style.strokeWidth = w.toFixed(1);
        upperStream.hi.style.strokeWidth = Math.max(1.5, w * 0.34).toFixed(1);

        const dLo = `M ${mx} 478 Q ${(mx - 4).toFixed(1)} 605 960 738`;
        lowerStream.main.setAttribute('d', dLo);
        lowerStream.hi.setAttribute('d', dLo);
        lowerStream.main.style.strokeWidth = Math.max(3.5, w * 0.68).toFixed(1);
        lowerStream.hi.style.strokeWidth = Math.max(1.2, w * 0.22).toFixed(1);

        strainFill = Math.min(1, strainFill + dt * (0.14 + flow * 0.36));
        strainSoundTimer += dt;
        if (strainSoundTimer >= Math.max(0.12, 0.24 - flow * 0.1)) {
          strainSoundTimer = 0;
          audio.sfx('pour');
        }
        dropTimer += dt;
        if (dropTimer >= Math.max(0.08, 0.2 - flow * 0.1)) {
          dropTimer = 0;
          spawnStrainDrop();
          if (Math.random() < 0.45) audio.sfx('drip');
        }
      }

      serverFill.style.setProperty('--fill', strainFill.toFixed(3));
      liquidOval.style.setProperty('--liq-opacity', Math.max(0.08, 0.96 - strainFill * 0.88).toFixed(3));
      fillWrap.style.opacity = String(Math.max(0, 0.2 * (1 - strainFill)));
      meterFill.style.setProperty('--progress', strainFill.toFixed(3));
      meterText.textContent = `Saring matcha ke server (${Math.round(strainFill * 100)}%)`;

      if (!strainDone && strainFill >= 1) {
        strainDone = true;
        strainFill = 1;
        strainTarget = 0;
        stopSliding();
        setPour(0);
        cue.remove();
        upperStream.svg.classList.remove('is-on');
        lowerStream.svg.classList.remove('is-on');
        serverRipple.classList.remove('is-on');
        serverFill.style.setProperty('--fill', '1');
        meterFill.classList.add('is-done');
        items[2]?.classList.add('is-done');
        state.step = 7;
        if (!state.dissolveAwarded) {
          state.dissolveAwarded = true;
          GameState.love += 5;
        }
        audio.sfx('ting');
        audio.sfx('heart');
        persist();

        const toast = el('div', 'coffee-heat-toast', '+5 hati! Matcha siap disaring');
        stage.append(toast);
        later(() => {
          strainBowl.classList.add('is-leaving');
          strainer.classList.add('is-leaving');
          slider.classList.add('is-leaving');
          meter.classList.add('is-leaving');
          serverWrap.classList.add('is-to-serve');
        }, 300);
        later(() => { render(); }, 1050);
      }
    };
  }

  // Fase 4: Sajikan Matcha (Langkah 4/4 - Figma 144:1941, 149:2606, 154:1107)
  function renderServe() {
    stage._tickStep = null;
    stage.replaceChildren(meja, stepPill);
    renderStepPill(stepPill, 3, 4);

    const s = state.step;
    const finished = s >= 8;
    const wasSpilled = s === 9 || Boolean(state.spilled);

    const tutorial = renderTutorial([
      ['Tuangkan matcha dari server ke cangkir', finished && !wasSpilled]
    ], 'Sajikan Matcha');
    const taskItem = tutorial.querySelector('li');
    if (finished && wasSpilled) taskItem?.classList.add('is-spilled');

    const cupWrap = el('div', 'matcha-cup-wrap' + (finished ? '' : ' is-entering'));
    const cupImg = img(matchaAsset('glass_empty'));
    const cupLiquid = el('div', 'matcha-cup-liquid');
    cupLiquid.style.setProperty('--fill', finished ? '1' : '0');
    const cupRipple = el('div', 'matcha-cup-ripple');
    const cupSpill = el('div', 'matcha-cup-spill' + (finished && wasSpilled ? ' is-on' : ''));
    cupWrap.append(cupSpill, cupImg, cupLiquid, cupRipple);

    stage.append(tutorial, cupWrap);

    const standalone = Boolean(GameState.flags.standaloneMinigame);
    if (finished) {
      const msg = wasSpilled
        ? 'Yah, matcha tumpah! (+0 hati)'
        : (!standalone ? '+5 hati & +5K! Matcha siap disajikan' : '+5 hati! Matcha siap disajikan');
      stage.append(el('div', 'coffee-heat-toast', msg));
      showDoneActions({ allowReplay: !wasSpilled || standalone });
      return;
    }

    let serveLevel = 0, serveTarget = 0, cupFill = 0, serveDone = false;
    let soundTimer = 0, dropTimer = 0;

    const serveServer = el('div', 'matcha-serve-server');
    serveServer.append(img(matchaAsset('server')));

    const stream = createMatchaStreamSvg('matcha-serve-svg');

    const meter = el('div', 'coffee-grind-meter matcha-serve-meter');
    const meterText = el('span', '', 'Isi gelas sampai penuh');
    const meterWrap = el('div', 'coffee-progress-wrap');
    const meterFill = el('div', 'coffee-progress-fill');
    meterFill.style.setProperty('--progress', '0');
    const targetMark = el('div', 'matcha-serve-target-line');
    meterWrap.append(meterFill, targetMark);
    meter.append(meterText, meterWrap);

    const { slider, cue, setPour, stopSliding } = mountPourSlider({
      label: 'Slide ke atas untuk menuangkan matcha',
      cueText: 'Slide ke atas untuk menuangkan matcha',
      cueClass: 'matcha-serve-cue',
      isActive: active,
      isDone: () => serveDone,
      onTarget: v => { serveTarget = v; }
    });

    stage.append(stream.svg, serveServer, meter, slider, cue);

    function spawnCupDrop(sx, sy, targetY) {
      const drop = el('span', 'matcha-strain-drop');
      drop.style.left = (sx - 4 + (Math.random() - 0.5) * 14).toFixed(1) + 'px';
      drop.style.top = sy.toFixed(1) + 'px';
      stage.append(drop);
      const dy = Math.max(40, targetY - sy);
      const anim = drop.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 0.95 },
        { transform: `translate(${(948 - sx).toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.82)`, opacity: 0.85 }
      ], { duration: 290 + Math.random() * 110, easing: 'cubic-bezier(.45,0,.9,.75)', fill: 'forwards' });
      anim.onfinish = () => drop.remove();
    }

    function finishServe(spilledNow) {
      if (serveDone) return;
      serveDone = true;
      serveTarget = 0;
      stopSliding();
      setPour(0);
      cue.remove();
      stream.svg.classList.remove('is-on');
      cupRipple.classList.remove('is-on');

      if (spilledNow) {
        state.spilled = true;
        state.step = 9;
        cupLiquid.style.setProperty('--fill', '1');
        cupSpill.classList.add('is-on');
        meterFill.classList.remove('is-done');
        meterFill.classList.add('is-warning');
        meterFill.style.setProperty('--progress', '1');
        meterText.textContent = 'Matcha tumpah! (+0 hati)';
        taskItem?.classList.add('is-spilled');
        audio.sfx('spill');
        for (let i = 0; i < 6; i++) spawnCupDrop(948 + (Math.random() - 0.5) * 70, 742, 888);
      } else {
        state.spilled = false;
        state.step = 8;
        cupLiquid.style.setProperty('--fill', '1');
        meterFill.classList.remove('is-warning');
        meterFill.classList.add('is-done');
        meterFill.style.setProperty('--progress', '1');
        meterText.textContent = 'Pas! Matcha siap disajikan';
        taskItem?.classList.add('is-done');
        if (!state.serveAwarded) {
          state.serveAwarded = true;
          GameState.love += 5;
          if (!standalone) GameState.money += 5000;
        }
        audio.sfx('ting');
        audio.sfx('heart');
      }
      if (!state.storyRecorded) {
        state.storyRecorded = true;
        GameState.flags.matchaCount = (GameState.flags.matchaCount || 0) + 1;
      }
      persist();

      const msg = spilledNow
        ? 'Yah, matcha tumpah! (+0 hati)'
        : (!standalone ? '+5 hati & +5K! Matcha siap disajikan' : '+5 hati! Matcha siap disajikan');
      stage.append(el('div', 'coffee-heat-toast', msg));
      later(() => {
        serveServer.classList.add('is-leaving');
        slider.classList.add('is-leaving');
        meter.classList.add('is-leaving');
      }, 280);
      later(() => { showDoneActions({ allowReplay: !spilledNow || standalone }); }, 880);
    }

    stage._tickStep = dt => {
      const rate = serveTarget < serveLevel ? 14 : 10;
      serveLevel += (serveTarget - serveLevel) * (1 - Math.exp(-rate * dt));
      if (Math.abs(serveTarget - serveLevel) < 0.0005) serveLevel = serveTarget;

      slider.style.setProperty('--pour', serveLevel.toFixed(4));
      serveServer.style.setProperty('--pour', serveLevel.toFixed(4));

      const lowering = serveTarget <= 0.16 || serveTarget < serveLevel - 0.04;
      const effective = lowering ? 0 : Math.min(serveLevel, serveTarget);
      const flow = lowering ? 0 : Math.max(0, (effective - 0.16) / 0.84);
      const activePour = !serveDone && flow > 0.02;

      stream.svg.classList.toggle('is-on', activePour);
      cupRipple.classList.toggle('is-on', activePour);

      if (activePour) {
        const spout = serveSpoutPos(serveLevel);
        const targetY = 742 - Math.min(1, cupFill) * 10;
        const d = `M ${spout.x.toFixed(1)} ${spout.y.toFixed(1)} Q ${(spout.x - 18).toFixed(1)} ${(spout.y + 118).toFixed(1)} 948 ${targetY.toFixed(1)}`;
        const w = 5 + flow * 9;
        stream.main.setAttribute('d', d);
        stream.hi.setAttribute('d', d);
        stream.main.style.strokeWidth = w.toFixed(1);
        stream.hi.style.strokeWidth = Math.max(1.5, w * 0.34).toFixed(1);

        // Semakin tinggi slider, semakin cepat aliran ke cangkir; melewati 1.08 akan tumpah.
        const fillRate = cupFill < 0.9 ? 0.14 + flow * 0.42 : 0.07 + flow * 0.14;
        cupFill += dt * fillRate;
        soundTimer += dt;
        if (soundTimer >= Math.max(0.11, 0.22 - flow * 0.09)) {
          soundTimer = 0;
          audio.sfx('pour');
        }
        dropTimer += dt;
        if (dropTimer >= Math.max(0.09, 0.2 - flow * 0.09)) {
          dropTimer = 0;
          spawnCupDrop(spout.x, spout.y, targetY);
        }
      }

      const clampedVisual = Math.min(1, cupFill);
      cupLiquid.style.setProperty('--fill', clampedVisual.toFixed(3));
      meterFill.style.setProperty('--progress', clampedVisual.toFixed(3));

      if (!serveDone) {
        if (cupFill >= 1.08) {
          finishServe(true);
          return;
        }
        if (cupFill >= 0.9 && serveTarget <= 0.16 && serveLevel <= 0.24) {
          finishServe(false);
          return;
        }
        if (cupFill > 1.0) {
          meterFill.classList.remove('is-done');
          meterFill.classList.add('is-warning');
          meterText.textContent = 'Hampir tumpah! Turunkan slider!';
        } else if (cupFill >= 0.9) {
          meterFill.classList.remove('is-warning');
          meterFill.classList.add('is-done');
          meterText.textContent = 'Pas! Turunkan slider untuk berhenti';
        }
      }
    };
  }

  function render() {
    stage._tickStep = null;
    if (state.step <= 2) { renderPrep(); return; }
    if (state.step === 3) { renderHeat(); return; }
    if (state.step <= 6) { renderDissolve(); return; }
    renderServe();
  }

  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (active()) {
      stage._tickStep?.(dt);
      if (state.step === 1) {
        const stream = stage.querySelector('.matcha-pour-stream');
        const rate = pourTarget < pourLevel ? 15 : 11;
        pourLevel += (pourTarget - pourLevel) * (1 - Math.exp(-rate * dt));
        if (Math.abs(pourTarget - pourLevel) < 0.0005) pourLevel = pourTarget;
        stage._applyMatchaPour?.();

        const lowering = pourTarget <= 0.22 || pourTarget < pourLevel - 0.035;
        const effective = lowering ? 0 : Math.min(pourLevel, pourTarget);
        const flow = lowering ? 0 : Math.max(0, (effective - 0.22) / 0.78);
        if (!pourCompleted && stream && flow > 0 && emitted < POWDER_TOTAL) {
          spawnAcc += dt * (8 + flow * 58);
          while (spawnAcc >= 1 && emitted < POWDER_TOTAL) {
            spawnAcc -= 1;
            emitted++;
            spawnPowder(stream, flow);
          }
        } else {
          spawnAcc = 0;
        }

        powderSoundTimer += dt;
        for (let i = activeParticles.length - 1; i >= 0; i--) {
          const p = activeParticles[i];
          p.vy += 920 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          p.node.style.left = p.x + 'px';
          p.node.style.top = p.y + 'px';
          p.node.style.transform = `rotate(${p.rot.toFixed(0)}deg)`;
          p.node.style.opacity = p.y > 760 ? String(Math.max(0, 1 - (p.y - 760) / 30)) : (p.isPuff ? '0.78' : '1');
          if (p.y >= 782) {
            p.node.remove();
            activeParticles.splice(i, 1);
            landed++;
            stage._setBowlFill?.(landed / POWDER_TOTAL);
            if (powderSoundTimer >= 0.09) { powderSoundTimer = 0; audio.sfx('powder'); }
            if (landed >= POWDER_TOTAL) stage._completeMatchaPrep?.();
          }
        }

        if (pourCompleted) {
          transitionTimer += dt;
          if (transitionTimer >= 1.15) {
            state.step = 2;
            persist();
            render();
          }
        }
      }

      if (state.step === 3) {
        if (heating && !heatDone) {
          const rate = state.temperature < 70 ? 11 : state.temperature <= 80 ? 3.8 : 7.5;
          state.temperature = Math.min(100, state.temperature + dt * rate);
          if (state.temperature >= 70 && !dingPlayed) stage._onReach70?.();
          if (state.temperature >= 100) stage._onOverheat100?.();
          if (state.temperature >= 55) {
            bubbleTimer += dt;
            if (bubbleTimer >= 0.34) { bubbleTimer = 0; audio.sfx('bubble'); }
          }
          stage._updateHeat?.();
        }
        if (cooling) stage._tickCooldown?.(dt);
      }
    }
    raf = requestAnimationFrame(tick);
  }

  render();
  raf = requestAnimationFrame(tick);
  return withHUD(root, () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers.clear(); });
});
