import { manifest, preloadKeys } from '../assets/manifest.js';
import { audio } from '../core/Audio.js';
import { el, img } from './dom.js';
import { Button } from './Button.js';

function preloadAudioTrack(name) {
  let track = audio.tracks.get(name);
  if (!track) {
    track = new Audio(import.meta.env.BASE_URL + 'bgm/' + name + '.mp3');
    track.loop = true;
    audio.tracks.set(name, track);
    audio.routeMusic(track);
  }
  if (track.readyState >= 4) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timeout);
      track.removeEventListener('canplaythrough', ready);
      track.removeEventListener('error', fail);
    };
    const ready = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error('Audio belum siap: ' + name)); };
    const timeout = setTimeout(fail, 30000);
    track.addEventListener('canplaythrough', ready);
    track.addEventListener('error', fail);
    track.preload = 'auto';
    track.load();
  });
}

/** Preloads every required element for a minigame and reveals the Play button only after 100% completion. */
export function MinigameLoading(root, {
  gameTitle,
  asset,
  artClass = 'minigame-preview',
  keys = [],
  audioTracks = [],
  playLabel = 'Play Minigame',
  manager,
  done
}) {
  root.classList.add('cream');
  const uniqueKeys = [...new Set(asset ? [asset, ...keys] : keys)];
  const subtitle = el('p', 'loading-subtitle', 'Memuat minigame ' + gameTitle);
  const art = img(manifest[asset], 'loading-art ' + artClass, gameTitle);
  const status = el('p', 'loading-status', 'Menyiapkan elemen... 0%');
  status.setAttribute('aria-live', 'polite');

  const bar = el('div', 'loading-bar');
  const fill = el('div', 'loading-fill');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', 'Memuat minigame ' + gameTitle);
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-valuenow', '0');
  bar.append(fill);

  root.append(el('h1', 'loading-title', 'Loading'), subtitle, art, status, bar);

  let disposed = false;
  let activeButton = null;

  function clearActionButton() {
    activeButton?.remove();
    activeButton = null;
  }

  async function load() {
    clearActionButton();
    bar.hidden = false;
    subtitle.textContent = 'Memuat minigame ' + gameTitle;
    fill.style.width = '0%';
    bar.setAttribute('aria-valuenow', '0');

    const totalSteps = uniqueKeys.length + 1 + audioTracks.length;
    let completed = 0;
    const setProgress = (step, imgCount) => {
      if (disposed) return;
      const pct = Math.min(100, Math.round((step / totalSteps) * 100));
      fill.style.width = pct + '%';
      bar.setAttribute('aria-valuenow', String(pct));
      status.textContent = `Memuat elemen (${Math.min(imgCount, uniqueKeys.length)}/${uniqueKeys.length}) · ${pct}%`;
    };

    const startedAt = performance.now();
    try {
      const failed = await preloadKeys(uniqueKeys, ({ loaded }) => {
        completed = loaded;
        setProgress(completed, loaded);
      });
      if (failed.length) {
        throw new Error('Elemen gagal dimuat: ' + failed.join(', '));
      }

      if (art && !art.complete) {
        await new Promise((resolve, reject) => {
          art.addEventListener('load', resolve, { once: true });
          art.addEventListener('error', () => reject(new Error('Preview minigame gagal dimuat')), { once: true });
        });
      }
      if (!art?.naturalWidth) {
        throw new Error('Preview minigame belum siap');
      }

      await document.fonts.ready;
      completed += 1;
      setProgress(completed, uniqueKeys.length);

      for (const trackName of audioTracks) {
        await preloadAudioTrack(trackName);
        completed += 1;
        setProgress(completed, uniqueKeys.length);
      }

      const elapsed = performance.now() - startedAt;
      if (elapsed < 320) {
        await new Promise(resolve => setTimeout(resolve, 320 - elapsed));
      }
      if (disposed) return;

      bar.hidden = true;
      subtitle.textContent = gameTitle + ' siap dimainkan!';
      status.textContent = `${uniqueKeys.length}/${uniqueKeys.length} elemen termuat · 100%`;

      const playBtn = Button(playLabel, () => {
        if (disposed || manager.paused || manager.transitioning) return;
        audio.unlock();
        done();
      }, 'run-start minigame-play-btn');
      playBtn.dataset.minigamePlay = 'true';
      activeButton = playBtn;
      root.append(playBtn);
      playBtn.focus({ preventScroll: true });
    } catch (error) {
      if (disposed) return;
      bar.hidden = true;
      subtitle.textContent = 'Aset belum siap. Coba muat kembali.';
      status.textContent = error?.message || 'Gagal memuat elemen minigame.';
      const retry = Button('Coba Lagi', () => {
        retry.remove();
        load();
      }, 'run-start minigame-retry-btn');
      activeButton = retry;
      root.append(retry);
      retry.focus({ preventScroll: true });
    }
  }

  load();
  return () => {
    disposed = true;
    clearActionButton();
    root.classList.remove('cream');
  };
}
