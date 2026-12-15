import { manifest, images } from '../assets/manifest.js';
import { audio } from '../core/Audio.js';
import { el, img } from './dom.js';
import { Button } from './Button.js';
export function RunLoading(root, {asset, manager, done}) {
 root.classList.add('cream');
 const subtitle = el('p','loading-subtitle','Memuat minigame Lari Bersama'), bar = el('div','loading-bar'), fill = el('div','loading-fill');
 bar.setAttribute('role','progressbar'); bar.setAttribute('aria-label','Memuat minigame'); bar.setAttribute('aria-valuemin','0'); bar.setAttribute('aria-valuemax','100'); bar.append(fill);
 root.append(el('h1','loading-title','Loading'),subtitle,img(manifest[asset],'loading-art run-character'),bar);
 let disposed = false;
 const keys = ['sky_run','cloud_run','gbk_run','platform_base','start','finish','rintangan_pagar_besar','rintangan_pagar_kecil','cinta_item','bird','raceFlag','loveIcon','energy_full','energy_empty','male_run','male_jump','female_run','female_jump'];
 async function load() {
  let completed = 0;
  const progress = () => { if (!disposed) { const value = Math.round(++completed / (keys.length + 2) * 100); fill.style.width = value + '%'; bar.setAttribute('aria-valuenow',value); } };
  try {
   for (const key of keys) { const image = images[key] || new Image(); if (!image.src) image.src = manifest[key]; await image.decode(); images[key] = image; progress(); }
   await document.fonts.ready; progress();
   let track = audio.tracks.get('minigame_run');
   if (!track) { track = new Audio(import.meta.env.BASE_URL + 'bgm/minigame_run.mp3'); track.loop = true; audio.tracks.set('minigame_run',track); audio.routeMusic(track); }
   if (track.readyState < 4) await new Promise((resolve,reject) => {
    const cleanup = () => { clearTimeout(timeout); track.removeEventListener('canplaythrough',ready); track.removeEventListener('error',fail); };
    const ready = () => { cleanup(); resolve(); }, fail = () => { cleanup(); reject(new Error('Musik belum siap')); };
    const timeout = setTimeout(fail,30000);
    track.addEventListener('canplaythrough',ready); track.addEventListener('error',fail); track.preload = 'auto'; track.load();
   });
   progress(); if (disposed) return; bar.hidden = true;
   const start = Button('Mulai Lari',() => { if (manager.paused || manager.transitioning) return; audio.unlock(); done(); },'run-start'); root.append(start); start.focus();
  } catch { if (disposed) return; subtitle.textContent = 'Aset belum siap. Coba muat kembali.'; const retry = Button('Coba Lagi',() => { retry.remove(); load(); },'run-start'); root.append(retry); }
 }
 load(); return () => { disposed = true; root.classList.remove('cream'); };
}
