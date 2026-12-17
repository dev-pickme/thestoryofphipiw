import { scene, background, withHUD } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { GameState, update } from '../core/GameState.js';
import { save } from '../core/Save.js';
import { audio } from '../core/Audio.js';

const asset = name => import.meta.env.BASE_URL + 'assets/gameplay/meracik/kopi/' + name + '.png';
const phases = ['Persiapan', 'Menghaluskan Beans', 'Memanaskan Air', 'Blooming', 'Sajikan Kopi'];

export default scene((m, root) => {
  background(root, 'cs_darker');

  const stage = el('div', 'coffee-stage');
  const meja = el('div', 'coffee-meja');
  meja.append(img(asset('meja')));
  const stepPill = el('div', 'coffee-step-pill');
  stage.append(meja, stepPill);
  root.append(stage);

  const key = 'coffee:' + GameState.currentMonth;
  const state = GameState.flags[key] ??= { step: 0, temperature: 0, overheated: false, cooled: false };

  let progress = 0, heating = false, timer = 0, raf, last = performance.now(), dragging = null;
  let pourLevel = 0, pourTarget = 0, pourProgress = 0, pourCompleted = false, pourTimer = 0, beanSpawnTimer = 0, beanSoundTimer = 0;
  let beansEmitted = 0, beansLanded = 0, spawnAcc = 0, lastWholeGram = 0;
  const BEAN_TOTAL = 90;
  const TARGET_GRAMS = 13.5;
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (stage.isConnected) fn(); }, ms); timers.add(id); return id; };
  let grindIdleTimer = 0, grindSoundTimer = 0, holdTime = 0, holdingBottom = false, holdCompleted = false, detachTimer = 0, isRotatingGif = false;
  let heatDone = false, heatFinishTimer = 0, dingPlayed = false;
  const activeBeans = [];

  const active = () => !m.paused && !document.hidden && !document.body.classList.contains('mobile-portrait');
  function persist() { update({ flags: GameState.flags }); save(); }

  function next(reward = false) {
    if (reward) { GameState.love += 5; audio.sfx('heart'); }
    state.step++;
    progress = 0;
    timer = 0;
    persist();
    render();
  }

  function renderStepPill(phase) {
    stepPill.replaceChildren(el('span', '', 'Langkah'), el('span', '', `${Math.min(5, phase + 1)}/5`));
  }

  function renderTutorial(items, titleText = 'Persiapan', progressInsertIndex = -1) {
    const box = el('section', 'coffee-tutorial');
    box.append(el('h1', '', titleText));
    const list = el('ul');
    items.forEach(([text, done], index) => {
      const li = el('li', done ? 'is-done' : '', text);
      list.append(li);
      if (index === progressInsertIndex) {
        const wrap = el('div', 'coffee-progress-wrap');
        const fill = el('div', 'coffee-progress-fill' + (done ? ' is-done' : ''));
        fill.style.setProperty('--progress', done ? '1' : '0');
        wrap.append(fill);
        box.append(list, wrap);
        const tail = el('ul');
        box._tailList = tail;
        box._progressFill = fill;
      }
    });
    if (box._tailList) {
      items.slice(progressInsertIndex + 1).forEach(([text, done]) => {
        box._tailList.append(el('li', done ? 'is-done' : '', text));
      });
      box.append(box._tailList);
    } else {
      box.append(list);
    }
    return box;
  }

  // Titik tuang biji mengikuti mulut sachet yang sedang miring (origin 939.6, 428; sisi atas sachet).
  function beanMouth(level, flow) {
    const theta = (-level * 107) * Math.PI / 180;
    const lx = -32.6 + (0.1 + 0.22 * flow) * 362, ly = -53;
    return {
      x: 939.6 + lx * Math.cos(theta) - ly * Math.sin(theta),
      y: 428 + lx * Math.sin(theta) + ly * Math.cos(theta)
    };
  }

  function spawnBean(stream, flow) {
    const node = img(asset('biji_kopi'), 'coffee-bean-particle');
    const mouth = beanMouth(pourLevel, flow);
    const startX = mouth.x + (Math.random() - 0.5) * 22;
    const startY = mouth.y + (Math.random() - 0.5) * 10;
    const endX = 723 + (Math.random() - 0.5) * 150;
    const vy = 40 + Math.random() * 90 + flow * 120;
    const dy = Math.max(60, 845 - startY);
    const fall = (-vy + Math.sqrt(vy * vy + 2 * 980 * dy)) / 980;
    node.style.left = startX + 'px';
    node.style.top = startY + 'px';
    stream.append(node);
    activeBeans.push({
      node,
      x: startX,
      y: startY,
      vx: (endX - startX) / fall,
      vy,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 320
    });
  }

  function renderPrep() {
    stage.replaceChildren(meja, stepPill);
    renderStepPill(0);

    const s = state.step;
    const sachet = el('button', 'coffee-sachet-wrap' + (s === 0 ? ' is-clickable' : ''));
    sachet.type = 'button';
    sachet.setAttribute('aria-label', s === 0 ? 'Buka bungkus kopi' : 'Bungkus kopi terbuka');
    sachet.append(img(asset(s === 0 ? 'coffee_sachet_default' : 'coffee_sachet_opened')));

    const tray = el('div', 'coffee-tray');
    tray.append(img(asset('tray_empty')));

    const trayFill = el('div', 'coffee-tray-fill');
    trayFill.append(img(asset('tray_fill')));

    const tutorial = renderTutorial([
      ['Buka bungkus kopi', s >= 1],
      ['Tuangkan biji kopi di Tray', false]
    ]);

    stage.append(sachet, tutorial, tray, trayFill);

    if (s === 0) {
      const cue = el('div', 'coffee-direction-cue', 'Klik untuk buka bungkus ↓');
      cue.style.left = '925px';
      cue.style.top = '285px';
      stage.append(cue);
      sachet.onclick = () => {
        if (!active()) return;
        audio.sfx('rip');
        state.step = 1;
        persist();
        renderPrep();
        const opened = stage.querySelector('.coffee-sachet-wrap');
        opened?.classList.add('is-pop');
      };
      return;
    }

    pourLevel = 0;
    pourTarget = 0;
    pourProgress = 0;
    pourCompleted = false;
    pourTimer = 0;
    beansEmitted = 0;
    beansLanded = 0;
    spawnAcc = 0;
    lastWholeGram = 0;
    activeBeans.length = 0;
    sachet.classList.add('is-pouring');

    const stream = el('div', 'coffee-pour-stream');
    stage.insertBefore(stream, tray);

    const slider = el('div', 'coffee-pour-slider');
    slider.setAttribute('role', 'slider');
    slider.setAttribute('tabindex', '0');
    slider.setAttribute('aria-label', 'Tuangkan biji kopi');
    slider.setAttribute('aria-valuemin', '0');
    slider.setAttribute('aria-valuemax', '100');
    slider.setAttribute('aria-valuenow', '0');

    const track = el('div', 'coffee-pour-track');
    const fill = el('div', 'coffee-pour-fill');
    const thumb = el('div', 'coffee-pour-thumb');
    track.append(fill, thumb);
    slider.append(track);
    const pourCue = el('div', 'coffee-direction-cue coffee-pour-cue', 'Geser slider ke atas');

    const gramBox = el('div', 'coffee-gram-box');
    const gramLabel = el('p', 'coffee-gram-label', 'Tuangkan sebanyak 13.5 Gram');
    const gramReadout = el('div', 'coffee-gram-readout');
    const gramNum = el('span', 'coffee-gram-num', '0');
    const gramUnit = el('span', 'coffee-gram-unit', 'Gram');
    gramReadout.append(gramNum, gramUnit);
    gramBox.append(gramLabel, gramReadout);

    stage.append(slider, pourCue, gramBox);

    // Slider hanya mengubah target; tilt sachet & thumb mengejar target dengan lerp agar mulus.
    function setPour(value) {
      pourTarget = Math.max(0, Math.min(1, value));
      slider.setAttribute('aria-valuenow', String(Math.round(pourTarget * 100)));
    }
    stage._applyPour = () => {
      slider.style.setProperty('--pour', pourLevel.toFixed(4));
      sachet.style.setProperty('--tilt', (-(pourLevel * 107)).toFixed(2) + 'deg');
    };

    let sliding = false;
    function updateFromPointer(e) {
      const rect = track.getBoundingClientRect();
      const scale = rect.height / track.offsetHeight || 1;
      const margin = 28 * scale;
      const ratio = 1 - (e.clientY - rect.top - margin) / Math.max(1, rect.height - margin * 2);
      setPour(ratio);
    }

    slider.onpointerdown = e => {
      if (!active() || pourCompleted) return;
      try { slider.setPointerCapture(e.pointerId); } catch {}
      sliding = true;
      updateFromPointer(e);
    };
    slider.onpointermove = e => {
      if (!sliding || !active() || pourCompleted) return;
      updateFromPointer(e);
    };
    slider.onpointerup = slider.onpointercancel = () => { sliding = false; };
    slider.onkeydown = e => {
      if (!active() || pourCompleted) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setPour(pourTarget + 0.12); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setPour(pourTarget - 0.12); }
    };

    stage._setTrayFill = ratio => {
      const clamped = Math.max(0, Math.min(1, ratio));
      trayFill.style.setProperty('--tray-fill', clamped.toFixed(3));
      const grams = clamped * TARGET_GRAMS;
      const whole = Math.floor(grams);
      if (whole > lastWholeGram) {
        lastWholeGram = whole;
        audio.sfx('gram');
        gramNum.classList.remove('is-tick');
        void gramNum.offsetWidth;
        gramNum.classList.add('is-tick');
      }
      gramNum.textContent = grams <= 0 ? '0' : grams >= TARGET_GRAMS ? '13.5' : grams.toFixed(1).replace(/\.0$/, '');
    };

    stage._completePrep = () => {
      if (pourCompleted) return;
      pourCompleted = true;
      sliding = false;
      setPour(0.5);
      pourCue.remove();
      stage._setTrayFill(1);
      gramBox.classList.add('is-done');
      trayFill.classList.add('is-filled');
      const items = tutorial.querySelectorAll('li');
      items[1]?.classList.add('is-done');
      GameState.love += 5;
      audio.sfx('heart');
      persist();
    };
  }

  function renderGrind() {
    stage.replaceChildren(meja, stepPill);
    renderStepPill(1);

    const s = state.step; // 2: drag tray, 3: drag handle, 4: rotate handle, 5: hold Catch Cup 3s
    const tutorial = renderTutorial([
      ['Masukan biji kopi kedalam grinder', s >= 3],
      ['Tutup grinder dengan handle', s >= 4],
      ['Putar grinder untuk menghaluskan kopi', s >= 5],
      ['Putar Catch Cup untuk membuka hasil gillingan biji kopi', false]
    ], 'Menghaluskan Beans');

    const grinderUnit = el('div', 'coffee-grinder-unit');
    const grinderTop = el('div', 'coffee-grinder-top');
    const body = el('div', 'coffee-body-grinder');
    body.append(img(asset('body_grinder')));
    const bottom = el('button', 'coffee-bottom-grinder' + (s === 5 ? ' is-holdable' : ''));
    bottom.type = 'button';
    bottom.disabled = s !== 5;
    bottom.setAttribute('aria-label', 'Catch Cup');
    bottom.append(img(asset('bottom_grinder')));

    const handleStage = el('div', 'coffee-handle-stage' + (s >= 4 ? ' is-attached' : ''));
    const handleImg = img(asset('handle_standby'));
    handleStage.append(handleImg);

    grinderTop.append(body);
    if (s >= 4) grinderTop.append(handleStage);
    grinderUnit.append(bottom, grinderTop);
    stage.append(tutorial, grinderUnit);
    if (s < 4) stage.append(handleStage);

    function stageDrag(node, target, onSuccess, keepPositionOnSuccess = false) {
      let dragState = null;
      node.onpointerdown = e => {
        if (!active()) return;
        try { node.setPointerCapture(e.pointerId); } catch {}
        dragState = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
        node.classList.add('is-dragging');
      };
      node.onpointermove = e => {
        if (!dragState || !active()) return;
        const scale = stage.getBoundingClientRect().width / 1920;
        dragState.dx = (e.clientX - dragState.x) / scale;
        dragState.dy = (e.clientY - dragState.y) / scale;
        node.style.translate = `${dragState.dx}px ${dragState.dy}px`;
        if (node._mirror) node._mirror.style.translate = `${dragState.dx}px ${dragState.dy}px`;
      };
      node.onpointerup = e => {
        if (!dragState) return;
        const r = target.getBoundingClientRect();
        const hit = active() && e.clientX >= r.left - 40 && e.clientX <= r.right + 40 && e.clientY >= r.top - 40 && e.clientY <= r.bottom + 40;
        const { dx, dy } = dragState;
        dragState = null;
        node.classList.remove('is-dragging');
        if (!hit || !keepPositionOnSuccess) {
          node.style.translate = '';
          if (node._mirror) node._mirror.style.translate = '';
        }
        if (hit) onSuccess(dx, dy);
      };
      node.onpointercancel = () => {
        dragState = null;
        node.classList.remove('is-dragging');
        node.style.translate = '';
        if (node._mirror) node._mirror.style.translate = '';
      };
      node.onkeydown = e => {
        if (active() && ['Enter', ' '].includes(e.key)) { e.preventDefault(); onSuccess(0, 0); }
      };
    }

    if (s === 2) {
      const tray = el('button', 'coffee-tray-drag');
      tray.type = 'button';
      tray.setAttribute('aria-label', 'Seret tray biji kopi ke grinder');
      const trayImg = img(asset('tray_fill'));
      tray.append(trayImg);
      const cue = el('div', 'coffee-direction-cue', 'Seret ke grinder ↗');
      cue.style.left = '810px';
      cue.style.top = '660px';
      stage.append(tray, cue);
      let pouringToGrinder = false;
      stageDrag(tray, body, (dx, dy) => {
        if (pouringToGrinder) return;
        pouringToGrinder = true;
        tray.disabled = true;
        cue.remove();
        audio.sfx('pour');
        tray.style.left = (520 + dx) + 'px';
        tray.style.top = (830 + dy) + 'px';
        tray.style.translate = '';
        trayImg.src = asset('tray_empty');
        tray.classList.add('is-emptied');
        requestAnimationFrame(() => requestAnimationFrame(() => tray.classList.add('is-exiting')));
        setTimeout(() => {
          if (!stage.isConnected) return;
          state.step = 3;
          persist();
          renderGrind();
        }, 620);
      }, true);
    }

    if (s === 3) {
      const hitbox = el('button', 'coffee-handle-hitbox');
      hitbox.type = 'button';
      hitbox.setAttribute('aria-label', 'Pasang handle ke atas grinder');
      hitbox._mirror = handleStage;
      const cue = el('div', 'coffee-direction-cue', 'Pasang ke atas grinder ↖');
      cue.style.left = '1360px';
      cue.style.top = '620px';
      stage.insertBefore(hitbox, handleStage);
      stage.append(cue);
      stageDrag(hitbox, body, () => {
        audio.sfx('click');
        state.step = 4;
        progress = 0;
        persist();
        renderGrind();
      });
    }

    if (s === 4) {
      progress = 0;
      grindIdleTimer = 0;
      grindSoundTimer = 0;
      isRotatingGif = false;

      const meterBox = el('div', 'coffee-grind-meter');
      const meterLabel = el('span', '', 'Giling biji kopi sampai halus');
      const meterWrap = el('div', 'coffee-progress-wrap');
      const meterFill = el('div', 'coffee-progress-fill');
      meterFill.style.setProperty('--progress', '0');
      meterWrap.append(meterFill);
      meterBox.append(meterLabel, meterWrap);

      const hitbox = el('button', 'coffee-grind-hitbox');
      hitbox.type = 'button';
      hitbox.setAttribute('aria-label', 'Putar handle searah jarum jam');
      const cue = el('div', 'coffee-direction-cue', 'Putar searah jarum jam ↻');
      cue.style.left = '880px';
      cue.style.top = '230px';
      stage.append(hitbox, cue, meterBox);

      let prevAngle = null;
      const angleAt = e => {
        const rect = stage.getBoundingClientRect();
        const scale = rect.width / 1920;
        const cx = rect.left + 1208 * scale;
        const cy = rect.top + 366 * scale;
        return Math.atan2(e.clientY - cy, e.clientX - cx);
      };

      const setRotating = rotating => {
        if (isRotatingGif === rotating) return;
        isRotatingGif = rotating;
        handleImg.src = rotating ? asset('handle_rotating').replace('.png', '.gif') : asset('handle_standby');
      };

      const addProgress = amount => {
        progress = Math.min(100, progress + amount);
        meterFill.style.setProperty('--progress', (progress / 100).toFixed(3));
        grindIdleTimer = 0;
        setRotating(true);
        if (grindSoundTimer >= 0.14) {
          grindSoundTimer = 0;
          audio.sfx('grind');
        }
        if (progress >= 100) {
          setRotating(false);
          meterFill.classList.add('is-done');
          GameState.love += 5;
          audio.sfx('heart');
          state.step = 5;
          persist();
          renderGrind();
        }
      };

      stage._stopRotating = () => setRotating(false);

      hitbox.onpointerdown = e => {
        if (!active()) return;
        hitbox.setPointerCapture(e.pointerId);
        prevAngle = angleAt(e);
      };
      hitbox.onpointermove = e => {
        if (prevAngle === null || !active()) return;
        const a = angleAt(e);
        const delta = Math.atan2(Math.sin(a - prevAngle), Math.cos(a - prevAngle));
        prevAngle = a;
        if (delta > 0.01 && delta < 1.2) addProgress((delta / (Math.PI * 6)) * 100);
      };
      hitbox.onpointerup = hitbox.onpointercancel = () => { prevAngle = null; setRotating(false); };
      hitbox.onkeydown = e => {
        if (active() && e.key === 'ArrowRight') {
          e.preventDefault();
          addProgress(6);
        }
      };
    }

    if (s === 5) {
      holdTime = 0;
      holdingBottom = false;
      holdCompleted = false;
      detachTimer = 0;

      const meterBox = el('div', 'coffee-grind-meter');
      const meterLabel = el('span', '', 'Tahan Catch Cup selama 3 detik');
      const meterWrap = el('div', 'coffee-progress-wrap');
      const meterFill = el('div', 'coffee-progress-fill');
      meterFill.style.setProperty('--progress', '0');
      meterWrap.append(meterFill);
      meterBox.append(meterLabel, meterWrap);
      stage.append(meterBox);

      const startHold = () => {
        if (!active() || holdCompleted) return;
        holdingBottom = true;
        bottom.classList.add('is-holding');
      };
      const stopHold = () => {
        if (holdCompleted) return;
        holdingBottom = false;
        holdTime = 0;
        bottom.classList.remove('is-holding');
        meterFill.style.setProperty('--progress', '0');
        meterFill.classList.remove('is-done');
        meterLabel.textContent = 'Tahan Catch Cup selama 3 detik';
      };

      bottom.onpointerdown = e => { bottom.setPointerCapture(e.pointerId); startHold(); };
      bottom.onpointerup = bottom.onpointercancel = stopHold;
      bottom.onkeydown = e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); startHold(); } };
      bottom.onkeyup = stopHold;

      stage._updateHold = ratio => {
        meterFill.style.setProperty('--progress', Math.min(1, ratio).toFixed(3));
        if (ratio >= 1) meterFill.classList.add('is-done');
        meterLabel.textContent = ratio >= 1 ? 'Catch Cup terbuka!' : 'Tahan Catch Cup selama 3 detik';
      };

      stage._completeDetach = () => {
        if (holdCompleted) return;
        holdCompleted = true;
        holdingBottom = false;
        bottom.classList.remove('is-holding');
        bottom.disabled = true;
        meterBox.remove();
        grinderTop.classList.add('is-exiting');
        bottom.classList.add('is-detached');
        tutorial._tailList?.firstElementChild?.classList.add('is-done');
        GameState.love += 5;
        audio.sfx('heart');
        persist();
      };
    }
  }

  function renderHeat() {
    stage.replaceChildren(meja, stepPill);
    renderStepPill(2);

    heating = false;
    heatDone = false;
    heatFinishTimer = 0;
    dingPlayed = false;
    state.temperature = 0;
    state.overheated = false;

    const catchCup = el('button', 'coffee-bottom-grinder is-detached');
    catchCup.type = 'button';
    catchCup.disabled = true;
    catchCup.setAttribute('aria-label', 'Catch Cup');
    catchCup.append(img(asset('bottom_grinder')));

    const tutorial = renderTutorial([
      ['Hidupkan kompor elektrik', false],
      ['Tunggu air panas hingga 80° dan matikan kompor', false]
    ], 'Memanaskan Air');
    const tutorialItems = tutorial.querySelectorAll('li');

    const kompor = el('div', 'coffee-kompor');
    kompor.append(img(asset('kompor')));

    const cattle = el('div', 'coffee-cattle');
    cattle.append(img(asset('cattle')));

    const steam = el('div', 'coffee-steam');
    steam.append(el('span', 'coffee-steam-puff'), el('span', 'coffee-steam-puff'), el('span', 'coffee-steam-puff'));

    const glow = el('div', 'coffee-stove-glow');

    const powerBtn = el('button', 'coffee-stove-power');
    powerBtn.type = 'button';
    powerBtn.setAttribute('aria-label', 'Tombol daya kompor');

    const promptBox = el('div', 'coffee-stove-prompt', 'Nyalakan kompor');

    const thermo = el('div', 'coffee-thermo');
    const thermoFill = el('div', 'coffee-thermo-fill');
    const thermoBadge = el('div', 'coffee-thermo-badge', '0°');
    thermo.append(thermoFill, thermoBadge);

    stage.append(catchCup, tutorial, kompor, cattle, steam, glow, powerBtn, promptBox, thermo);

    function updateThermo() {
      const temp = Math.floor(state.temperature);
      const ratio = Math.max(0, Math.min(1, state.temperature / 100));
      thermoFill.style.setProperty('--temp', ratio.toFixed(3));
      thermoBadge.style.setProperty('--temp', ratio.toFixed(3));
      thermoBadge.textContent = temp + '°';

      const ready = temp === 80;
      const hot = temp > 80;
      const warming = temp > 0 && temp < 80;
      thermoFill.classList.toggle('is-ready', ready);
      thermoFill.classList.toggle('is-hot', hot);
      thermoBadge.classList.toggle('is-warming', warming);
      thermoBadge.classList.toggle('is-hot', hot);
    }

    function toggleStove() {
      if (!active() || heatDone) return;
      audio.sfx('click');
      if (!heating) {
        heating = true;
        tutorialItems[0]?.classList.add('is-done');
        glow.classList.add('is-on');
        if (state.temperature >= 80) {
          promptBox.textContent = 'Matikan kompor';
          promptBox.hidden = false;
        } else {
          promptBox.hidden = true;
        }
        return;
      }

      if (state.temperature < 80) {
        heating = false;
        glow.classList.remove('is-on');
        promptBox.textContent = 'Nyalakan kompor';
        promptBox.hidden = false;
        return;
      }

      // Matikan kompor setelah >= 80°
      heatDone = true;
      heating = false;
      glow.classList.remove('is-on');
      cattle.classList.remove('is-boiling');
      steam.classList.remove('is-active');
      tutorialItems[1]?.classList.add('is-done');
      promptBox.hidden = true;
      powerBtn.disabled = true;

      const isOver80 = Math.floor(state.temperature) > 80;
      const reward = isOver80 ? 3 : 5;
      GameState.love += reward;
      audio.sfx('heart');

      const toast = el('div', 'coffee-heat-toast', isOver80 ? '+3 hati (air > 80°)' : '+5 hati! Suhu pas 80°');
      stage.append(toast);
      persist();
    }

    powerBtn.onclick = toggleStove;

    stage._updateHeat = updateThermo;
    stage._onReach80 = () => {
      if (dingPlayed) return;
      dingPlayed = true;
      audio.sfx('ting');
      cattle.classList.add('is-boiling');
      steam.classList.add('is-active');
      promptBox.textContent = 'Matikan kompor';
      promptBox.hidden = false;
    };

    updateThermo();
  }

  // Fase 4: Blooming (Figma 72:3578, 123:1191, 72:3631, 84:2280, 84:2320, 123:1297)
  // sub-tahap: 0 seret Catch Cup, 1 seret catle, 2 tuang merata, 3 menunggu filter 5 detik, 4 lepas driper.
  function renderBloom() {
    stage.replaceChildren(meja, stepPill);
    stage._tickBloom = null;
    renderStepPill(3);

    if (state.bloom === undefined) state.bloom = ({ 7: 0, 8: 1, 9: 3, 10: 4 })[state.step] ?? 0;
    const sub = state.bloom;
    const FILTER_X = 950, FILTER_Y = 461;

    const tutorial = renderTutorial([
      [sub >= 1 ? 'Masukan bubuk kopi kedalam filter' : 'Masukan bubuk kopi kedalam driper', sub >= 1],
      ['Tuangkan air merata ke kopi', sub >= 3],
      ['Tunggu kopi selesai terfilter', sub >= 4],
      ['Lepaskan driper dari server', false]
    ], 'Blooming');
    const items = tutorial.querySelectorAll('li');

    // driper + server (734x734, bawah-tengah) memakai aset terpisah driper_empty, driper_fill, & server_fill_full.
    const rig = el('div', 'bloom-rig');
    const serverPart = el('div', 'bloom-part bloom-server');
    serverPart.append(img(asset('driper_server_empty')));
    const serverFill = img(asset('server_fill_full'), 'bloom-server-fill');
    serverPart.append(serverFill);

    const driperPart = el('div', 'bloom-driper' + (sub >= 4 ? ' is-ready' : ''));
    const driperEmpty = img(asset('driper_empty'), 'bloom-driper-empty');
    const driperFill = img(asset('driper_fill'), 'bloom-driper-fill' + (sub >= 1 ? ' is-filled' : '') + (sub >= 3 ? ' is-wet' : ''));
    driperPart.append(driperEmpty, driperFill);
    rig.append(serverPart, driperPart);

    const layer = el('div', 'bloom-fx-layer');
    stage.append(tutorial, rig, layer);
    serverFill.style.setProperty('--coffee', sub >= 4 ? '1' : '0');

    const promptAt = (text, x, y) => {
      const box = el('div', 'coffee-stove-prompt', text);
      box.style.left = x + 'px';
      box.style.top = y + 'px';
      stage.append(box);
      return box;
    };
    const meterBox = (label, leftCss) => {
      const box = el('div', 'coffee-grind-meter');
      box.style.left = leftCss;
      const text = el('span', '', label);
      const wrap = el('div', 'coffee-progress-wrap');
      const fill = el('div', 'coffee-progress-fill');
      fill.style.setProperty('--progress', '0');
      wrap.append(fill);
      box.append(text, wrap);
      stage.append(box);
      return { box, text, fill };
    };
    const cattleNode = (x, y, rot) => {
      const node = el('button', 'bloom-cattle');
      node.type = 'button';
      node.setAttribute('aria-label', 'Catle');
      node.style.left = x + 'px';
      node.style.top = y + 'px';
      if (rot) node.style.transform = `rotate(${rot}deg)`;
      node.append(img(asset('cattle')));
      return node;
    };
    function dragTo(node, targetEl, onDrop) {
      let ds = null;
      node.onpointerdown = e => {
        if (!active() || node.disabled) return;
        try { node.setPointerCapture(e.pointerId); } catch {}
        ds = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
        node.classList.remove('is-snapback');
        node.classList.add('is-dragging');
      };
      node.onpointermove = e => {
        if (!ds || !active()) return;
        const scale = stage.getBoundingClientRect().width / 1920;
        ds.dx = (e.clientX - ds.x) / scale;
        ds.dy = (e.clientY - ds.y) / scale;
        node.style.translate = `${ds.dx}px ${ds.dy}px`;
      };
      node.onpointerup = e => {
        if (!ds) return;
        const r = targetEl.getBoundingClientRect();
        const hit = active() && e.clientX >= r.left - 30 && e.clientX <= r.right + 30 && e.clientY >= r.top - 30 && e.clientY <= r.bottom + 30;
        const { dx, dy } = ds;
        ds = null;
        node.classList.remove('is-dragging');
        if (hit) onDrop(dx, dy);
        else { node.classList.add('is-snapback'); node.style.translate = ''; }
      };
      node.onpointercancel = () => { ds = null; node.classList.remove('is-dragging'); node.classList.add('is-snapback'); node.style.translate = ''; };
      node.onkeydown = e => { if (active() && ['Enter', ' '].includes(e.key)) { e.preventDefault(); onDrop(0, 0); } };
    }
    const target = el('div', 'bloom-target');
    stage.append(target);

    function groundFall(fromX, fromY) {
      const node = el('span', 'bloom-ground');
      layer.append(node);
      const ex = FILTER_X + (Math.random() - 0.5) * 120, ey = FILTER_Y + Math.random() * 12;
      const anim = node.animate([
        { transform: `translate(${fromX}px, ${fromY}px)`, opacity: 1 },
        { transform: `translate(${ex}px, ${ey}px)`, opacity: 0.95 }
      ], { duration: 360 + Math.random() * 160, easing: 'cubic-bezier(.45,0,.9,.6)', fill: 'forwards' });
      anim.onfinish = () => node.remove();
    }

    if (sub === 0) {
      const cup = el('button', 'coffee-bottom-grinder bloom-cup');
      cup.type = 'button';
      cup.setAttribute('aria-label', 'Catch Cup');
      cup.style.left = '427px';
      cup.style.top = '783px';
      cup.append(img(asset('bottom_grinder')));
      const cattle = cattleNode(1209, 539);
      cattle.disabled = true;
      const prompt = promptAt('Seret Catch Cup ke driper', 620.5, 672);
      stage.append(cup, cattle);

      dragTo(cup, target, (dx, dy) => {
        cup.disabled = true;
        prompt.remove();
        cup.classList.remove('is-dragging');
        cup.style.translate = '';
        cup.style.left = (427 + dx) + 'px';
        cup.style.top = (783 + dy) + 'px';
        cup.style.transition = 'left .5s cubic-bezier(.22,1,.36,1), top .5s cubic-bezier(.22,1,.36,1), transform .55s cubic-bezier(.22,1,.36,1), opacity .5s ease';
        void cup.offsetWidth;
        audio.sfx('place');
        cup.style.left = '948.5px';
        cup.style.top = '234px';
        later(() => { cup.style.transform = 'rotate(-120deg)'; }, 520);
        later(() => {
          driperFill.classList.add('is-filled', 'is-growing');
          let n = 0;
          const timer = setInterval(() => {
            if (!stage.isConnected || n++ > 34) { clearInterval(timer); return; }
            groundFall(FILTER_X - 3 + (Math.random() - 0.5) * 18, 386);
            if (n % 4 === 0) audio.sfx('bean');
          }, 30);
          timers.add(timer);
        }, 1050);
        later(() => {
          cup.style.transform = 'rotate(0deg) translate(160px, -140px)';
          cup.style.opacity = '0';
        }, 2200);
        later(() => {
          items[0]?.classList.add('is-done');
          state.bloom = 1;
          persist();
          renderBloom();
        }, 2800);
      });
    }

    if (sub === 1) {
      const cattle = cattleNode(1209, 539);
      const prompt = promptAt('Seret catle ke atas driper', 1564.5, 449);
      stage.append(cattle);
      dragTo(cattle, target, (dx, dy) => {
        cattle.disabled = true;
        prompt.remove();
        cattle.classList.remove('is-dragging');
        cattle.style.translate = '';
        cattle.style.left = (1209 + dx) + 'px';
        cattle.style.top = (539 + dy) + 'px';
        void cattle.offsetWidth;
        cattle.classList.add('is-posing');
        audio.sfx('place');
        cattle.style.left = '886.5px';
        cattle.style.top = '-145px';
        cattle.style.transform = 'rotate(-60deg)';
        later(() => { state.bloom = 2; persist(); renderBloom(); }, 620);
      });
    }

    if (sub === 2) {
      const cattle = cattleNode(886.5, -145, -60);
      cattle.classList.add('is-posing', 'is-pouring');
      cattle.disabled = true;

      const zoom = el('div', 'bloom-zoom');
      zoom.tabIndex = 0;
      zoom.setAttribute('aria-label', 'Tuangkan air merata ke kopi');
      zoom.append(img(asset('driper_standby')));
      const canvas = el('canvas', 'bloom-wet');
      canvas.width = 579;
      canvas.height = 579;
      const ripple = el('div', 'bloom-ripple');
      zoom.append(canvas, ripple);
      const ctx = canvas.getContext('2d');
      ctx.beginPath();
      ctx.arc(289.5, 289.5, 178, 0, Math.PI * 2);
      ctx.clip();

      const water = el('div', 'bloom-water');
      const meter = meterBox('Tuangkan sampai merata', 'calc(50% + 606px)');
      const prompt = promptAt('Putar secara merata air diatas kopi driper', 1565.5, 346);
      stage.append(zoom, cattle, water);

      // grid cakupan di dalam lingkaran bubuk kopi
      const cells = [];
      for (let gx = -150; gx <= 150; gx += 34) for (let gy = -150; gy <= 150; gy += 34) {
        if (Math.hypot(gx, gy) <= 160) cells.push({ x: 289.5 + gx, y: 289.5 + gy, done: false });
      }
      let covered = 0, down = false, lastPoint = null, finished = false, soundAt = 0;

      const blob = (x, y) => {
        const g = ctx.createRadialGradient(x, y, 4, x, y, 52);
        g.addColorStop(0, 'rgba(32,12,4,.55)');
        g.addColorStop(1, 'rgba(32,12,4,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 52, y - 52, 104, 104);
      };
      const mark = (x, y) => {
        blob(x, y);
        for (const c of cells) if (!c.done && Math.hypot(c.x - x, c.y - y) <= 56) { c.done = true; covered++; }
      };
      const setProgress = () => {
        const ratio = covered / cells.length;
        meter.fill.style.setProperty('--progress', Math.min(1, ratio).toFixed(3));
        if (ratio >= 0.96) finish();
      };
      const setCattleX = lx => {
        const dx = Math.max(-130, Math.min(130, (lx - 289.5) * 0.55));
        cattle.style.translate = `${dx}px 0`;
        water.style.translate = `${dx}px 0`;
      };
      const pointFrom = e => {
        const r = canvas.getBoundingClientRect();
        const s = r.width / 579 || 1;
        return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
      };
      const brush = e => {
        if (finished || !active()) return;
        const p = pointFrom(e);
        setCattleX(p.x);
        ripple.style.left = p.x + 'px';
        ripple.style.top = p.y + 'px';
        if (Math.hypot(p.x - 289.5, p.y - 289.5) > 205) { lastPoint = null; return; }
        if (lastPoint) {
          const dist = Math.hypot(p.x - lastPoint.x, p.y - lastPoint.y), steps = Math.max(1, Math.ceil(dist / 14));
          for (let i = 1; i <= steps; i++) mark(lastPoint.x + (p.x - lastPoint.x) * i / steps, lastPoint.y + (p.y - lastPoint.y) * i / steps);
        } else mark(p.x, p.y);
        lastPoint = p;
        const now = performance.now();
        if (now - soundAt > 150) { soundAt = now; audio.sfx('pour'); }
        setProgress();
      };

      zoom.onpointerdown = e => {
        if (!active() || finished) return;
        try { zoom.setPointerCapture(e.pointerId); } catch {}
        down = true;
        lastPoint = null;
        water.classList.add('is-on');
        ripple.classList.add('is-on');
        cattle.classList.add('is-tilting');
        brush(e);
      };
      zoom.onpointermove = e => {
        if (finished || !active()) return;
        if (down) brush(e);
        else setCattleX(pointFrom(e).x);
      };
      zoom.onpointerup = zoom.onpointercancel = () => {
        down = false;
        lastPoint = null;
        water.classList.remove('is-on');
        ripple.classList.remove('is-on');
        cattle.classList.remove('is-tilting');
      };
      zoom.onkeydown = e => {
        if (!active() || finished || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
        e.preventDefault();
        const pending = cells.filter(c => !c.done).slice(0, 7);
        pending.forEach(c => mark(c.x, c.y));
        setCattleX(pending[0]?.x ?? 289.5);
        audio.sfx('pour');
        setProgress();
      };

      function finish() {
        if (finished) return;
        finished = true;
        down = false;
        water.classList.remove('is-on');
        ripple.classList.remove('is-on');
        ctx.fillStyle = 'rgba(28, 10, 3, 0.36)';
        ctx.fillRect(0, 0, 579, 579);
        meter.fill.style.setProperty('--progress', '1');
        meter.fill.classList.add('is-done');
        items[1]?.classList.add('is-done');
        prompt.remove();
        driperFill.classList.add('is-wet');
        audio.sfx('heart');
        cattle.classList.remove('is-tilting');
        cattle.classList.add('is-leaving');
        cattle.style.top = '-720px';
        cattle.style.opacity = '0';
        later(() => {
          zoom.classList.add('is-leaving');
          meter.box.classList.add('is-leaving');
        }, 380);
        later(() => { state.bloom = 3; persist(); renderBloom(); }, 1350);
      }
    }

    if (sub === 3) {
      const meter = meterBox('Tunggu kopi tersaring 00:05', '50%');
      let t = 0, dripAcc = 0, soundAcc = 0, finished = false;
      stage._tickBloom = dt => {
        if (finished) return;
        t += dt;
        const ratio = Math.min(1, t / 5);
        meter.fill.style.setProperty('--progress', ratio.toFixed(3));
        meter.text.textContent = 'Tunggu kopi tersaring 00:0' + Math.max(0, Math.ceil(5 - t));
        serverFill.style.setProperty('--coffee', ratio.toFixed(3));
        dripAcc += dt;
        soundAcc += dt;
        if (dripAcc >= 0.095) {
          dripAcc = 0;
          const drop = el('span', 'bloom-drop');
          layer.append(drop);
          const surface = 988 - ratio * 120;
          const anim = drop.animate([
            { transform: `translate(${FILTER_X - 4}px, 702px)`, opacity: 1 },
            { transform: `translate(${FILTER_X - 4 + (Math.random() - 0.5) * 6}px, ${surface}px)`, opacity: 0.9 }
          ], { duration: 280, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
          anim.onfinish = () => drop.remove();
        }
        if (soundAcc >= 0.34) { soundAcc = 0; audio.sfx('drip'); }
        if (t >= 5) {
          finished = true;
          meter.fill.classList.add('is-done');
          meter.text.textContent = 'Tunggu kopi tersaring 00:05';
          items[2]?.classList.add('is-done');
          audio.sfx('ting');
          later(() => { state.bloom = 4; persist(); renderBloom(); }, 650);
        }
      };
    }

    if (sub === 4) {
      const meter = meterBox('Tunggu kopi tersaring 00:05', '50%');
      meter.fill.style.setProperty('--progress', '1');
      meter.fill.classList.add('is-done');

      const prompt = promptAt('Klik driper untuk melepaskan dari server', 1565.5, 449);
      const hit = el('button', 'bloom-driper-hit');
      hit.type = 'button';
      hit.setAttribute('aria-label', 'Lepaskan driper dari server');
      stage.append(hit);
      let released = false;
      const release = () => {
        if (released || !active()) return;
        released = true;
        hit.disabled = true;
        prompt.remove();
        meter.box.classList.add('is-leaving');
        audio.sfx('place');
        driperPart.classList.add('is-leaving');
        items[3]?.classList.add('is-done');
        GameState.love += 5;
        audio.sfx('heart');
        const toast = el('div', 'coffee-heat-toast', '+5 hati! Blooming selesai');
        toast.style.left = '960px';
        stage.append(toast);
        persist();
        later(() => { state.step = 11; state.bloom = 0; persist(); render(); }, 1050);
      };
      hit.onclick = release;
    }
  }

  function render() {
    if (state.step <= 1) { renderPrep(); return; }
    if (state.step <= 5) { renderGrind(); return; }
    if (state.step === 6) { renderHeat(); return; }
    if (state.step >= 7 && state.step <= 10) { renderBloom(); return; }

    stage.replaceChildren(meja, stepPill);
    const s = state.step;
    const phase = s < 7 ? 2 : s < 11 ? 3 : 4;
    renderStepPill(phase);

    const panel = el('section', 'coffee-panel');
    const title = el('h1');
    const hint = el('p', 'coffee-hint');
    const table = el('div', 'coffee-table');
    const status = el('p', 'coffee-status');
    status.setAttribute('role', 'status');
    panel.append(title, hint, table, status);
    stage.append(panel);

    dragging = null;

    function object(name, x, y, label = name) {
      const node = el('button', 'coffee-object');
      node.type = 'button';
      node.setAttribute('aria-label', label);
      node.style.left = x + '%';
      node.style.top = y + '%';
      node.append(img(asset(name), '', label));
      table.append(node);
      return node;
    }

    function drag(node, target, done, axis) {
      node.onpointerdown = e => { if (!active()) return; node.setPointerCapture(e.pointerId); dragging = { node, x: e.clientX, y: e.clientY }; node.classList.add('is-dragging'); };
      node.onpointermove = e => { if (dragging?.node !== node || !active()) return; const scale = table.getBoundingClientRect().width / table.offsetWidth; node.style.translate = `${(e.clientX - dragging.x) / scale}px ${(e.clientY - dragging.y) / scale}px`; };
      node.onpointerup = e => {
        if (dragging?.node !== node) return;
        const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y, rect = target?.getBoundingClientRect();
        const success = active() && (axis ? (axis === 'up' ? -dy : Math.abs(dx)) > 45 : rect && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom);
        dragging = null; node.classList.remove('is-dragging'); node.style.translate = '';
        if (success) { audio.sfx('pour'); done(); } else status.textContent = 'Coba tarik sampai ke area tujuan.';
      };
      node.onpointercancel = () => { dragging = null; node.style.translate = ''; node.classList.remove('is-dragging'); };
      node.onkeydown = e => { if (active() && ['Enter', ' '].includes(e.key)) { e.preventDefault(); done(); } };
    }

    function meter(label, max = 100) {
      const n = el('progress');
      n.max = max;
      n.value = progress;
      n.setAttribute('aria-label', label);
      table.append(n);
      return n;
    }

    title.textContent = s < 12 ? `FASE ${phase + 1} · ${phases[phase]}` : 'Kopi buatanmu siap!';
    hint.textContent = [
      '', '',
      'Seret tray biji kopi ke body grinder.',
      'Tarik handle ke atas body grinder.',
      'Putar handle searah jarum jam sampai penuh.',
      'Klik dan tahan bagian bawah grinder untuk membukanya.',
      'Tekan ON, panaskan sampai 80°C, lalu matikan.',
      'Seret bubuk dari bottom grinder ke filter driper.',
      'Gerakkan ketel ke seluruh permukaan kopi untuk blooming.',
      'Tunggu kopi terfilter selama 5 detik.',
      'Klik driper untuk melepasnya dari server.',
      'Geser slider ke atas untuk menuangkan kopi ke gelas.',
      'Lima fase selesai · +25 hati'
    ][s];

    if (s === 2) { const target = object('body_grinder', 65, 35); drag(object('tray_fill', 20, 40), target, () => next()); }
    if (s === 3) { const target = object('body_grinder', 60, 45); drag(object('handle_standby', 20, 20), target, () => next()); }
    if (s === 4) {
      object('body_grinder', 45, 45);
      const handle = object('handle_standby', 45, 15), bar = meter('Progres gilingan');
      let angle = null;
      const angleAt = e => { const r = table.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height * .4), e.clientX - (r.left + r.width * .5)); };
      handle.onpointerdown = e => { if (!active()) return; handle.setPointerCapture(e.pointerId); angle = angleAt(e); handle.firstChild.src = asset('handle_rotating').replace('.png', '.gif'); };
      handle.onpointermove = e => { if (angle === null || !active()) return; const a = angleAt(e), delta = Math.atan2(Math.sin(a - angle), Math.cos(a - angle)); angle = a; if (delta > 0 && delta < 1) { progress += delta / (Math.PI * 6) * 100; bar.value = progress; if (Math.random() < 0.2) audio.sfx('grind'); if (progress >= 100) next(); } };
      handle.onpointerup = handle.onpointercancel = () => { angle = null; if (handle.isConnected) handle.firstChild.src = asset('handle_standby'); };
      handle.onkeydown = e => { if (active() && e.key === 'ArrowRight') { e.preventDefault(); bar.value = progress = Math.min(100, progress + 5); audio.sfx('grind'); if (progress === 100) next(); } };
    }
    if (s === 5) {
      const body = object('body_grinder', 45, 20), handle = object('handle_standby', 45, 0), bottom = object('bottom_grinder', 45, 60);
      meter('Membuka grinder');
      const start = () => { if (active()) heating = true; }, stop = () => { heating = false; progress = 0; };
      bottom.onpointerdown = e => { bottom.setPointerCapture(e.pointerId); start(); };
      bottom.onpointerup = bottom.onpointercancel = stop;
      bottom.onkeydown = e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); start(); } };
      bottom.onkeyup = stop;
      body.classList.add('grinder-body');
      handle.classList.add('grinder-body');
    }
    if (s === 6) {
      object('kompor', 45, 50);
      object('cattle', 45, 15);
      const on = el('button', 'coffee-power', heating ? 'OFF' : 'ON');
      on.classList.toggle('is-on', heating);
      on.onclick = () => { if (!active()) return; heating = !heating; audio.sfx('click'); if (!heating && state.temperature >= 80) next(true); else render(); };
      table.append(on);
      meter('Suhu air');
    }
    if (s === 7) { const target = object('driper_server_empty', 65, 40); const bottom = object('bottom_grinder', 20, 40); bottom.append(el('span', 'coffee-grounds', '••••')); drag(bottom, target, () => next()); }
    if (s === 8) {
      const driper = object('driper_standby', 42, 25), kettle = object('cattle', 10, 25);
      driper.classList.add('coffee-top');
      meter('Pemerataan air');
      const covered = new Set();
      let pouring = false;
      kettle.onpointerdown = e => { if (!active()) return; kettle.setPointerCapture(e.pointerId); pouring = true; };
      kettle.onpointermove = e => {
        if (!pouring || !active() || (state.overheated && !state.cooled)) return;
        const r = driper.getBoundingClientRect(), t = table.getBoundingClientRect();
        kettle.style.left = ((e.clientX - t.left) / t.width * 100 - 8) + '%';
        kettle.style.top = ((e.clientY - t.top) / t.height * 100 - 10) + '%';
        kettle.classList.add('is-pouring');
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          covered.add(Math.min(2, Math.floor((e.clientX - r.left) / r.width * 3)) + 3 * Math.min(2, Math.floor((e.clientY - r.top) / r.height * 3)));
          progress = covered.size / 9 * 100;
          table.querySelector('progress').value = progress;
          audio.sfx('pour');
          if (covered.size === 9) next();
        }
      };
      kettle.onpointerup = kettle.onpointercancel = () => { pouring = false; kettle.classList.remove('is-pouring'); };
      kettle.onkeydown = e => { if (active() && e.key === 'ArrowRight' && (!state.overheated || state.cooled)) { e.preventDefault(); table.querySelector('progress').value = progress += 12; if (progress >= 100) next(); } };
    }
    if (s === 9) { object('driper_fill', 45, 20); object('server_fill_full', 45, 55); }
    if (s === 10) { object('server_fill_full', 45, 50); const d = object('driper_fill', 45, 10); d.onclick = () => { if (active()) next(true); }; }
    if (s === 11) {
      const server = object('server_fill_full', 30, 20), glass = el('div', 'coffee-glass');
      glass.setAttribute('aria-label', 'Gelas kosong');
      table.append(glass);
      const slider = el('input', 'coffee-slider');
      slider.type = 'range'; slider.min = 0; slider.max = 100; slider.value = 0;
      slider.setAttribute('aria-label', 'Tuang kopi ke gelas');
      slider.oninput = () => {
        if (!active()) return;
        progress = Math.max(progress, Number(slider.value));
        slider.value = progress;
        glass.style.setProperty('--fill', progress + '%');
        server.style.rotate = (progress * .65) + 'deg';
        if (Math.random() < 0.25) audio.sfx('pour');
        if (progress >= 100) next(true);
      };
      table.append(slider);
    }
    if (s === 12) {
      const glass = el('div', 'coffee-glass');
      glass.style.setProperty('--fill', '100%');
      table.append(glass);
      const b = el('button', 'button coffee-continue', 'Lanjut Ngopi Bareng');
      b.onclick = () => m.go('story_coffee');
      table.append(b);
    }
  }

  function tick(now) {
    const dt = Math.min((now - last) / 1000, .1);
    last = now;
    if (active()) {
      if (state.step === 1) {
        const stream = stage.querySelector('.coffee-pour-stream');
        // Level mengejar target slider secara halus (tidak loncat saat klik slider).
        const rate = pourTarget < pourLevel ? 15 : 11;
        pourLevel += (pourTarget - pourLevel) * (1 - Math.exp(-rate * dt));
        if (Math.abs(pourTarget - pourLevel) < 0.0005) pourLevel = pourTarget;
        stage._applyPour?.();
        // Semakin tinggi slider semakin banyak biji keluar; menarik turun segera menahan tumpahan.
        const lowering = pourTarget <= 0.22 || pourTarget < pourLevel - 0.035;
        const effectiveLevel = lowering ? 0 : Math.min(pourLevel, pourTarget);
        const flow = lowering ? 0 : Math.max(0, (effectiveLevel - 0.22) / 0.78);
        if (!pourCompleted && stream && flow > 0 && beansEmitted < BEAN_TOTAL) {
          spawnAcc += dt * (4 + flow * 44);
          while (spawnAcc >= 1 && beansEmitted < BEAN_TOTAL) {
            spawnAcc -= 1;
            beansEmitted++;
            spawnBean(stream, flow);
          }
        } else {
          spawnAcc = 0;
        }
        beanSoundTimer += dt;
        for (let i = activeBeans.length - 1; i >= 0; i--) {
          const b = activeBeans[i];
          b.vy += 980 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.rot += b.vrot * dt;
          b.node.style.left = b.x + 'px';
          b.node.style.top = b.y + 'px';
          b.node.style.transform = `rotate(${b.rot.toFixed(0)}deg)`;
          b.node.style.opacity = b.y > 820 ? String(Math.max(0, 1 - (b.y - 820) / 35)) : '1';
          if (b.y >= 845) {
            b.node.remove();
            activeBeans.splice(i, 1);
            beansLanded++;
            stage._setTrayFill?.(beansLanded / BEAN_TOTAL);
            if (beanSoundTimer >= 0.045) { beanSoundTimer = 0; audio.sfx('bean'); }
            if (beansLanded >= BEAN_TOTAL) stage._completePrep?.();
          }
        }
        if (pourCompleted) {
          pourTimer += dt;
          if (pourTimer >= 1.1) {
            state.step = 2;
            persist();
            render();
          }
        }
      }
      if (state.step === 4) {
        grindSoundTimer += dt;
        if (isRotatingGif) {
          grindIdleTimer += dt;
          if (grindIdleTimer >= 0.18) stage._stopRotating?.();
        }
      }
      if (state.step === 5) {
        if (holdingBottom && !holdCompleted) {
          holdTime += dt;
          grindSoundTimer += dt;
          if (grindSoundTimer >= 0.28) {
            grindSoundTimer = 0;
            audio.sfx('grind');
          }
          stage._updateHold?.(holdTime / 3);
          if (holdTime >= 3) stage._completeDetach?.();
        }
        if (holdCompleted) {
          detachTimer += dt;
          if (detachTimer >= 1.15) {
            state.step = 6;
            persist();
            render();
          }
        }
      }
      if (state.step === 6) {
        if (heating && !heatDone) {
          const rate = state.temperature < 80 ? 8 : state.temperature < 81 ? 1.35 : 6;
          state.temperature = Math.min(100, state.temperature + dt * rate);
          if (state.temperature >= 100) state.overheated = true;
          if (state.temperature >= 80 && !dingPlayed) stage._onReach80?.();
          stage._updateHeat?.();
        }
        if (heatDone) {
          heatFinishTimer += dt;
          if (heatFinishTimer >= 1.0) {
            state.step = 7;
            persist();
            render();
          }
        }
      }
      if (state.step >= 7 && state.step <= 10) stage._tickBloom?.(dt);
    }
    raf = requestAnimationFrame(tick);
  }

  render();
  raf = requestAnimationFrame(tick);
  return withHUD(root, () => { cancelAnimationFrame(raf); dragging = null; timers.forEach(clearTimeout); timers.clear(); });
});