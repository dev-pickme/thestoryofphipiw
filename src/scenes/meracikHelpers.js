import { el } from '../ui/dom.js';

export function renderStepPill(stepPill, phase, total = 5) {
  stepPill.replaceChildren(el('span', '', 'Langkah'), el('span', '', `${Math.min(total, phase + 1)}/${total}`));
}

export function renderTutorial(items, titleText = 'Persiapan', progressInsertIndex = -1) {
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

export function mountPourSlider({ label, cueText = 'Geser slider ke atas', cueClass = 'coffee-pour-cue', isActive, isDone, onTarget }) {
  const slider = el('div', 'coffee-pour-slider');
  slider.setAttribute('role', 'slider');
  slider.setAttribute('tabindex', '0');
  slider.setAttribute('aria-label', label);
  slider.setAttribute('aria-valuemin', '0');
  slider.setAttribute('aria-valuemax', '100');
  slider.setAttribute('aria-valuenow', '0');

  const track = el('div', 'coffee-pour-track');
  const fill = el('div', 'coffee-pour-fill');
  const thumb = el('div', 'coffee-pour-thumb');
  track.append(fill, thumb);
  slider.append(track);
  const cue = el('div', `coffee-direction-cue ${cueClass}`, cueText);

  function setPour(value) {
    const clamped = Math.max(0, Math.min(1, value));
    slider.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
    onTarget(clamped);
  }

  let sliding = false;
  function updateFromPointer(e) {
    const rect = track.getBoundingClientRect();
    const scale = rect.height / track.offsetHeight || 1;
    const margin = 28 * scale;
    const ratio = 1 - (e.clientY - rect.top - margin) / Math.max(1, rect.height - margin * 2);
    setPour(ratio);
  }

  slider.onpointerdown = e => {
    if (!isActive() || isDone()) return;
    try { slider.setPointerCapture(e.pointerId); } catch {}
    sliding = true;
    updateFromPointer(e);
  };
  slider.onpointermove = e => {
    if (!sliding || !isActive() || isDone()) return;
    updateFromPointer(e);
  };
  slider.onpointerup = slider.onpointercancel = () => { sliding = false; };
  slider.onkeydown = e => {
    if (!isActive() || isDone()) return;
    const cur = Number(slider.getAttribute('aria-valuenow') || 0) / 100;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setPour(cur + 0.14); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setPour(cur - 0.14); }
    if (e.key === 'End' || e.key === 'PageUp') { e.preventDefault(); setPour(1); }
    if (e.key === 'Home' || e.key === 'PageDown') { e.preventDefault(); setPour(0); }
  };

  return { slider, cue, setPour, stopSliding: () => { sliding = false; } };
}
