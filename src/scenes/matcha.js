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
  const state = GameState.flags[key] ??= { step: 0, temperature: 0, overheated: false, heatAwarded: false };
  if (state.step === undefined) state.step = 0;

  // step: 0 buka kaleng, 1 tuang matcha, 2 transisi bowl ke kiri, 3 memanaskan air, 4 selesai memanaskan air
  let pourLevel = 0, pourTarget = 0, pourCompleted = false, transitionTimer = 0;
  let emitted = 0, landed = 0, spawnAcc = 0, powderSoundTimer = 0;
  let heating = false, heatDone = false, cooling = false, coolTimer = 0, dingPlayed = false, bubbleTimer = 0;
  const POWDER_TOTAL = 120;
  const activeParticles = [];
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (stage.isConnected) fn(); }, ms); timers.add(id); return id; };
  let raf, last = performance.now();

  const active = () => !m.paused && !document.hidden && !document.body.classList.contains('mobile-portrait');
  function persist() { update({ flags: GameState.flags }); save(); }

  function makeBowl(cls = '') {
    const bowlBack = el('div', 'matcha-bowl-back' + (cls ? ' ' + cls : ''));
    bowlBack.append(img(matchaAsset('bowl_back')));
    const fillWrap = el('div', 'matcha-fill-wrap' + (cls ? ' ' + cls : ''));
    fillWrap.append(img(matchaAsset('matcha_fill')));
    const bowlFront = el('div', 'matcha-bowl-front' + (cls ? ' ' + cls : ''));
    bowlFront.append(img(matchaAsset('bowl_front')));
    return { bowlBack, fillWrap, bowlFront };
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

  // Fase Memanaskan Air (Langkah 2/4 - Figma 144:1854, 146:2154, 146:2197, 157:1354)
  function renderHeat() {
    stage.replaceChildren(meja, stepPill);
    renderStepPill(stepPill, 1, 4);

    const finished = state.step >= 4;
    heating = false;
    heatDone = finished;
    cooling = false;
    coolTimer = 0;
    dingPlayed = finished;
    bubbleTimer = 0;
    if (!finished) {
      state.temperature = 0;
      state.overheated = false;
    }

    const tutorial = renderTutorial([
      ['Hidupkan kompor elektrik', finished],
      ['Tunggu air panas hingga 70° dan matikan kompor', finished]
    ], 'Memanaskan Air');
    const tutorialItems = tutorial.querySelectorAll('li');

    const { bowlBack, fillWrap, bowlFront } = makeBowl('is-left');
    fillWrap.style.setProperty('--fill', '1');

    const kompor = el('div', 'coffee-kompor' + (finished ? ' is-static' : ''));
    kompor.append(img(kopiAsset('kompor')));

    const cattle = el('div', 'coffee-cattle' + (finished ? ' is-static' : ''));
    cattle.append(img(kopiAsset('cattle')));

    stage.append(tutorial, bowlBack, fillWrap, bowlFront, kompor, cattle);

    const showDoneActions = () => {
      if (stage.querySelector('.matcha-done-actions')) return;
      const actions = el('div', 'matcha-done-actions');
      const replayBtn = el('button', 'button matcha-replay-btn', 'Main Lagi');
      replayBtn.onclick = () => {
        if (!active()) return;
        audio.sfx('click');
        state.step = 0;
        state.temperature = 0;
        state.overheated = false;
        state.heatAwarded = false;
        persist();
        render();
      };
      const standalone = Boolean(GameState.flags.standaloneMinigame);
      const backBtn = el('button', 'button', standalone ? 'Kembali ke Menu Minigame' : 'Kembali Pilih Minuman');
      backBtn.onclick = () => {
        if (!active()) return;
        audio.sfx('place');
        if (standalone) {
          delete GameState.flags.standaloneMinigame;
          m.go('minigame_menu');
        } else {
          m.go('meracik_choice');
        }
      };
      actions.append(replayBtn, backBtn);
      stage.append(actions);
    };

    if (finished) {
      showDoneActions();
      return;
    }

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
      later(showDoneActions, 650);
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

  function render() {
    if (state.step <= 2) { renderPrep(); return; }
    renderHeat();
  }

  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (active()) {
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
