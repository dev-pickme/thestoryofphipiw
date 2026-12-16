import { scene, background, withHUD } from './helpers.js';
import { el, img } from '../ui/dom.js';
import { GameState, update } from '../core/GameState.js';
import { save } from '../core/Save.js';
import { audio } from '../core/Audio.js';
const asset = name => import.meta.env.BASE_URL + 'assets/gameplay/meracik/kopi/' + name + '.png';
const phases = ['Persiapan', 'Menghaluskan Beans', 'Memanaskan Air', 'Blooming', 'Sajikan Kopi'];
export default scene((m, root) => {
  background(root, 'cs_light');
  const key = 'coffee:' + GameState.currentMonth;
  const state = GameState.flags[key] ??= { step: 0, temperature: 0, overheated: false, cooled: false };
  const panel = el('section', 'coffee-panel'), title = el('h1'), hint = el('p', 'coffee-hint'), table = el('div', 'coffee-table'), status = el('p', 'coffee-status');
  status.setAttribute('role', 'status');
  panel.append(title, hint, table, status); root.append(panel);
  let progress = 0, heating = false, timer = 0, raf, last = performance.now(), dragging = null;
  const active = () => !m.paused && !document.hidden && !document.body.classList.contains('mobile-portrait');
  function persist() { update({ flags: GameState.flags }); save(); }
  function next(reward = false) {
    if (reward) { GameState.love += 5; audio.sfx('heart'); }
    state.step++; progress = 0; timer = 0; persist(); render();
    if (reward) status.textContent = '+5 hati!';
  }
  function object(name, x, y, label = name) {
    const node = el('button', 'coffee-object'); node.type = 'button'; node.setAttribute('aria-label', label);
    node.style.left = x + '%'; node.style.top = y + '%';
    node.append(img(asset(name), '', label)); table.append(node); return node;
  }
  function beans(x, y) { const n = el('button', 'coffee-object coffee-beans', '● ◒ ●'); n.setAttribute('aria-label', 'Biji kopi'); n.style.left = x + '%'; n.style.top = y + '%'; table.append(n); return n; }
  function drag(node, target, done, axis) {
    node.onpointerdown = e => { if (!active()) return; node.setPointerCapture(e.pointerId); dragging = { node, x: e.clientX, y: e.clientY }; node.classList.add('is-dragging'); };
    node.onpointermove = e => { if (dragging?.node !== node || !active()) return; const scale = table.getBoundingClientRect().width / table.offsetWidth; node.style.translate = `${(e.clientX-dragging.x)/scale}px ${(e.clientY-dragging.y)/scale}px`; };
    node.onpointerup = e => {
      if (dragging?.node !== node) return;
      const dx = e.clientX-dragging.x, dy = e.clientY-dragging.y, rect = target?.getBoundingClientRect();
      const success = active() && (axis ? (axis === 'up' ? -dy : Math.abs(dx)) > 45 : rect && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom);
      dragging = null; node.classList.remove('is-dragging'); node.style.translate = ''; if (success) { audio.sfx('pour'); done(); } else status.textContent = 'Coba tarik sampai ke area tujuan.';
    };
    node.onpointercancel = () => { dragging = null; node.style.translate = ''; node.classList.remove('is-dragging'); };
    node.onkeydown = e => { if (active() && ['Enter', ' '].includes(e.key)) { e.preventDefault(); done(); } };
  }
  function meter(label, max = 100) { const n = el('progress'); n.max = max; n.value = progress; n.setAttribute('aria-label', label); table.append(n); return n; }
  function render() {
    table.replaceChildren(); dragging = null; status.textContent = '';
    const s = state.step, phase = s < 3 ? 0 : s < 7 ? 1 : s < 8 ? 2 : s < 12 ? 3 : 4;
    title.textContent = s < 13 ? `FASE ${phase+1} · ${phases[phase]}` : 'Kopi buatanmu siap!';
    hint.textContent = ['Geser tutup bungkus kopi ke samping.', 'Tarik biji kopi keluar dari sachet ke atas.', 'Seret biji kopi ke tray kosong.', 'Seret tray biji kopi ke body grinder.', 'Tarik handle ke atas body grinder.', 'Putar handle searah jarum jam sampai penuh.', 'Klik dan tahan bagian bawah grinder untuk membukanya.', 'Tekan ON, panaskan sampai 80°C, lalu matikan.', 'Seret bubuk dari bottom grinder ke filter driper.', 'Gerakkan ketel ke seluruh permukaan kopi untuk blooming.', 'Tunggu kopi terfilter selama 5 detik.', 'Klik driper untuk melepasnya dari server.', 'Geser slider ke atas untuk menuangkan kopi ke gelas.', 'Lima fase selesai · +25 hati'][s];
    if (s === 0) drag(object('coffee_sachet_default', 40, 35), null, () => next(), 'side');
    if (s === 1) { object('coffee_sachet_opened', 40, 40); drag(beans(42, 35), null, () => next(), 'up'); }
    if (s === 2) { const target = object('tray_empty', 65, 45); drag(beans(25, 35), target, () => next(true)); }
    if (s === 3) { const target = object('body_grinder', 65, 35); drag(object('tray_fill', 20, 40), target, () => next()); }
    if (s === 4) { const target = object('body_grinder', 60, 45); drag(object('handle_standby', 20, 20), target, () => next()); }
    if (s === 5) {
      object('body_grinder', 45, 45); const handle = object('handle_standby', 45, 15), bar = meter('Progres gilingan'); let angle = null;
      const angleAt = e => { const r = table.getBoundingClientRect(); return Math.atan2(e.clientY-(r.top+r.height*.4), e.clientX-(r.left+r.width*.5)); };
      handle.onpointerdown = e => { if (!active()) return; handle.setPointerCapture(e.pointerId); angle = angleAt(e); handle.firstChild.src = asset('handle_rotating').replace('.png', '.gif'); };
      handle.onpointermove = e => { if (angle === null || !active()) return; const a = angleAt(e), delta = Math.atan2(Math.sin(a-angle), Math.cos(a-angle)); angle = a; if (delta > 0 && delta < 1) { progress += delta / (Math.PI*6)*100; bar.value = progress; if (progress >= 100) next(); } };
      handle.onpointerup = handle.onpointercancel = () => { angle = null; if (handle.isConnected) handle.firstChild.src = asset('handle_standby'); };
      handle.onkeydown = e => { if (active() && e.key === 'ArrowRight') { e.preventDefault(); bar.value = progress = Math.min(100, progress+5); audio.sfx('grind'); if (progress === 100) next(); } };
    }
    if (s === 6) {
      const body = object('body_grinder', 45, 20), handle = object('handle_standby', 45, 0), bottom = object('bottom_grinder', 45, 60); meter('Membuka grinder');
      const start = () => { if (active()) heating = true; }, stop = () => { heating = false; progress = 0; };
      bottom.onpointerdown = e => { bottom.setPointerCapture(e.pointerId); start(); }; bottom.onpointerup = bottom.onpointercancel = stop;
      bottom.onkeydown = e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); start(); } }; bottom.onkeyup = stop;
      body.classList.add('grinder-body'); handle.classList.add('grinder-body');
    }
    if (s === 7) { object('kompor', 45, 50); object('cattle', 45, 15); const on = el('button', 'coffee-power', heating ? 'OFF' : 'ON'); on.classList.toggle('is-on', heating); on.onclick = () => { if (!active()) return; heating = !heating; audio.sfx('click'); if (!heating && state.temperature >= 80) next(true); else render(); }; table.append(on); meter('Suhu air'); }
    if (s === 8) { const target = object('driper_server_empty', 65, 40); const bottom = object('bottom_grinder', 20, 40); bottom.append(el('span', 'coffee-grounds', '••••')); drag(bottom, target, () => next()); }
    if (s === 9) {
      const driper = object('driper_standby', 42, 25), kettle = object('cattle', 10, 25); driper.classList.add('coffee-top'); meter('Pemerataan air');
      const covered = new Set(); let pouring = false;
      kettle.onpointerdown = e => { if (!active()) return; kettle.setPointerCapture(e.pointerId); pouring = true; };
      kettle.onpointermove = e => {
        if (!pouring || !active() || (state.overheated && !state.cooled)) return;
        const r = driper.getBoundingClientRect(), t = table.getBoundingClientRect(); kettle.style.left = ((e.clientX-t.left)/t.width*100-8)+'%'; kettle.style.top = ((e.clientY-t.top)/t.height*100-10)+'%'; kettle.classList.add('is-pouring');
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { covered.add(Math.min(2, Math.floor((e.clientX-r.left)/r.width*3))+3*Math.min(2, Math.floor((e.clientY-r.top)/r.height*3))); progress = covered.size/9*100; table.querySelector('progress').value = progress; audio.sfx('pour'); if (covered.size === 9) next(); }
      };
      kettle.onpointerup = kettle.onpointercancel = () => { pouring = false; kettle.classList.remove('is-pouring'); };
      kettle.onkeydown = e => { if (active() && e.key === 'ArrowRight' && (!state.overheated || state.cooled)) { e.preventDefault(); table.querySelector('progress').value = progress += 12; if (progress >= 100) next(); } };
    }
    if (s === 10) { object('driper_fill', 45, 20); object('server_fill_full', 45, 55); }
    if (s === 11) { object('server_fill_full', 45, 50); const d = object('driper_fill', 45, 10); d.onclick = () => { if (active()) next(true); }; }
    if (s === 12) {
      const server = object('server_fill_full', 30, 20), glass = el('div', 'coffee-glass'); glass.setAttribute('aria-label', 'Gelas kosong'); table.append(glass);
      const slider = el('input', 'coffee-slider'); slider.type = 'range'; slider.min = 0; slider.max = 100; slider.value = 0; slider.setAttribute('aria-label', 'Tuang kopi ke gelas');
      slider.oninput = () => { if (!active()) return; progress = Math.max(progress, Number(slider.value)); slider.value = progress; glass.style.setProperty('--fill', progress+'%'); server.style.rotate = (progress*.65)+'deg'; if (progress >= 100) next(true); }; table.append(slider);
    }
    if (s === 13) { const glass = el('div', 'coffee-glass'); glass.style.setProperty('--fill', '100%'); table.append(glass); const b = el('button', 'button coffee-continue', 'Lanjut Ngopi Bareng'); b.onclick = () => m.go('story_coffee'); table.append(b); }
  }
  function tick(now) {
    const dt = Math.min((now-last)/1000, .1); last = now;
    if (active()) {
      if (state.step === 6 && heating) { progress += dt*70; table.querySelector('progress').value = progress; if (progress >= 100) { heating = false; table.querySelectorAll('.grinder-body').forEach(n => n.classList.add('coffee-exit')); timer += dt; if (timer >= .6) next(true); else heating = true; } }
      if (state.step === 7) { if (heating) { state.temperature = Math.min(100, state.temperature+dt*8); if (state.temperature === 100) state.overheated = true; } table.querySelector('progress').value = state.temperature; status.textContent = `${Math.floor(state.temperature)}°C · ${heating ? 'Kompor menyala' : 'Kompor mati'}`; }
      if (state.step === 9 && state.overheated && !state.cooled) { timer += dt; status.textContent = `Air terlalu panas. Stabil di 80°C dalam ${Math.ceil(10-timer)} detik`; if (timer >= 10) { state.cooled = true; state.temperature = 80; status.textContent = '80°C · Siap blooming'; persist(); } }
      if (state.step === 10) { timer += dt; status.textContent = '00:' + String(Math.max(0, Math.ceil(5-timer))).padStart(2, '0'); if (timer >= 5) next(); }
    }
    raf = requestAnimationFrame(tick);
  }
  render(); raf = requestAnimationFrame(tick);
  return withHUD(root, () => { cancelAnimationFrame(raf); dragging = null; });
});
