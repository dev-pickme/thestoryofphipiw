import { scene, background, withHUD } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { GameState } from '../core/GameState.js';
import { audio } from '../core/Audio.js';
import { renderStepPill, renderTutorial, mountPourSlider } from './meracikHelpers.js';

const base = import.meta.env.BASE_URL + 'assets/gameplay/meracik/';
const matchaAsset = name => base + 'matcha/' + name + '.png';
const mejaAsset = base + 'kopi/meja.png';

export default scene((m, root) => {
  background(root, 'cs_darker');

  const stage = el('div', 'coffee-stage matcha-stage');
  const meja = el('div', 'coffee-meja');
  meja.append(img(mejaAsset));
  const stepPill = el('div', 'coffee-step-pill');
  stage.append(meja, stepPill);
  root.append(stage);

  let step = 0; // 0: buka tutup kaleng, 1: tuang bubuk matcha ke bowl, 2: persiapan selesai
  let pourLevel = 0, pourTarget = 0, pourCompleted = false, transitionTimer = 0;
  let emitted = 0, landed = 0, spawnAcc = 0, powderSoundTimer = 0;
  const POWDER_TOTAL = 120;
  const activeParticles = [];
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (stage.isConnected) fn(); }, ms); timers.add(id); return id; };
  let raf, last = performance.now();

  const active = () => !m.paused && !document.hidden && !document.body.classList.contains('mobile-portrait');

  function makeBowl(entering = false) {
    const bowlBack = el('div', 'matcha-bowl-back' + (entering ? ' is-entering' : ''));
    bowlBack.append(img(matchaAsset('bowl_back')));
    const fillWrap = el('div', 'matcha-fill-wrap' + (entering ? ' is-entering' : ''));
    fillWrap.append(img(matchaAsset('matcha_fill')));
    const bowlFront = el('div', 'matcha-bowl-front' + (entering ? ' is-entering' : ''));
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

  function render() {
    stage.replaceChildren(meja, stepPill);
    renderStepPill(stepPill, 0, 5);

    const tutorial = renderTutorial([
      ['Buka kaleng matcha', step >= 1],
      ['Tuangkan bubuk matcha ke mangkok', step >= 2]
    ], 'Persiapan');
    const items = tutorial.querySelectorAll('li');

    if (step === 0) {
      const tin = el('div', 'matcha-tin-idle');
      tin.append(img(matchaAsset('kaleng')));

      const lid = el('button', 'matcha-lid');
      lid.type = 'button';
      lid.setAttribute('aria-label', 'Klik untuk buka kaleng');
      lid.append(img(matchaAsset('tutup_kaleng')));

      const cue = el('div', 'coffee-direction-cue matcha-lid-cue', 'Klik untuk buka kaleng');
      stage.append(tutorial, tin, lid, cue);

      let opening = false;
      const openLid = () => {
        if (opening || !active()) return;
        opening = true;
        lid.disabled = true;
        cue.remove();
        audio.sfx('tinOpen');
        items[0]?.classList.add('is-done');
        lid.classList.add('is-opening');
        spawnOpenMist(960, 628, 12);
        later(() => tin.classList.add('is-moving-to-pour'), 140);
        later(() => { step = 1; render(); }, 720);
      };
      lid.onclick = openLid;
      return;
    }

    if (step === 1) {
      pourLevel = 0;
      pourTarget = 0;
      pourCompleted = false;
      transitionTimer = 0;
      emitted = 0;
      landed = 0;
      spawnAcc = 0;
      powderSoundTimer = 0;
      activeParticles.length = 0;

      const { bowlBack, fillWrap, bowlFront } = makeBowl(true);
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

    // step === 2 (Figma 147:2364 persiapan_4)
    const { bowlBack, fillWrap, bowlFront } = makeBowl(false);
    fillWrap.style.setProperty('--fill', '1');
    const toast = el('div', 'coffee-heat-toast', 'Persiapan Matcha selesai!');
    toast.style.left = '960px';

    const actions = el('div', 'matcha-done-actions');
    const replayBtn = el('button', 'button matcha-replay-btn', 'Main Lagi');
    replayBtn.onclick = () => {
      if (!active()) return;
      audio.sfx('click');
      step = 0;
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

    stage.append(tutorial, bowlBack, fillWrap, bowlFront, toast, actions);
  }

  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (active() && step === 1) {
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
          step = 2;
          render();
        }
      }
    }
    raf = requestAnimationFrame(tick);
  }

  render();
  raf = requestAnimationFrame(tick);
  return withHUD(root, () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers.clear(); });
});
