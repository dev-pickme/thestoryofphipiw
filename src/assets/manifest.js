const root = import.meta.env?.BASE_URL ?? './';
const asset = path => root + 'assets/' + path;
export const manifest = {
  raceFlag: asset('level/minigame/run/platform/race_flag.png'),
  fullscreenIcon: asset('level/fullscreen_icon.svg'), settingIcon: asset('level/setting_icon.svg'),
  maleHalf: asset('character/male/male_half_default.png'), femaleHalf: asset('character/female/female_half_default.png'),
  loveIcon: asset('level/love_icon.png'), moneyIcon: asset('level/money_icon.png'), monthIcon: asset('level/month_icon.png'),
  narratorIcon: asset('level/narrator_icon.png'),
  main: asset('level/main.jpg'), menuBackground: asset('level/main/main_background.jpg'), menuCloud: asset('level/main/cloud.png'), cloudPrologue: asset('level/prologue_storyline/cloud_prologue.png'),
  energy_full: asset('level/minigame/run/platform/energy_full.png'), energy_empty: asset('level/minigame/run/platform/energy_empty.png'),
  bird: asset('level/minigame/run/bird.gif'),
  ...Object.fromEntries(['prologue_first', 'room_split', 'cafe0_cs1_gbk1'].map(k => [k, asset('level/prologue_storyline/' + k + '.png')])),
  ...Object.fromEntries(['gbk', 'stasiun', 'stasiun_night', 'caffee', 'cafe1_cs1_gbk1'].map(k => [k, asset('level/prologue_storyline/' + k + '.jpg')])),
  ...Object.fromEntries(['flags', 'matcha', 'sate'].map(k => [k, asset('gameplay/' + k + '.png')])),
  ...Object.fromEntries(['fore_true', 'fore_false', 'fore_result', 'kopi_true', 'kopi_false', 'matcha_true', 'matcha_false'].map(k => [k, asset('gameplay/meracik/' + k + '.png')])),
  ...Object.fromEntries(['cs_light', 'cs_dark'].map(k => [k, asset('level/minigame/meracik/' + k + '.jpg')])),
  cs_darker: asset('level/minigame/meracik/cs_darker.png'),
  ...Object.fromEntries(['biji_kopi', 'coffee_sachet_default', 'coffee_sachet_opened', 'meja', 'tray_empty', 'tray_fill', 'body_grinder', 'bottom_grinder', 'handle_standby', 'kompor', 'cattle', 'driper_empty', 'driper_fill', 'driper_server_empty', 'driper_standby', 'server_fill_full', 'glass_empty', 'glass_fill'].map(k => [k, asset('gameplay/meracik/kopi/' + k + '.png')])),
  ...Object.fromEntries(['kaleng', 'tutup_kaleng', 'bowl_back', 'bowl_front', 'matcha_fill', 'chasen', 'topview_bowl', 'server', 'strainer', 'glass_empty'].map(k => ['matcha_' + k, asset('gameplay/meracik/matcha/' + k + '.png')])),
  handle_rotating: asset('gameplay/meracik/kopi/handle_rotating.gif'),
  sky_run: asset('level/minigame/run/sky_run.jpg'),
  ...Object.fromEntries(['cloud_run', 'gbk_run'].map(k => [k, asset('level/minigame/run/' + k + '.png')])),
  ...Object.fromEntries(['cinta_item', 'finish', 'platform_base', 'rintangan_pagar_kecil', 'rintangan_pagar_besar', 'start'].map(k => [k, asset('level/minigame/run/platform/' + k + '.png')])),
  ...Object.fromEntries(['nongkrong', 'nonton', 'pulang'].map(k => [k, asset('character/together/' + k + '.png')]))
};
for (const gender of ['male', 'female']) {
  for (const pose of ['default', 'default_mute', 'gaming', 'gaming_mute', 'phone', 'phone_mute', 'idle', 'run', 'jump', 'working']) {
    const file = pose === 'working' ? 'work' : pose;
    manifest[gender + '_' + pose] = asset('character/' + gender + '/' + gender + '_' + file + (['idle', 'run', 'jump', 'working'].includes(pose) ? '.gif' : '.png'));
  }
}
export const MINIGAME_ASSETS = {
  run: [
    'sky_run', 'cloud_run', 'gbk_run', 'platform_base', 'start', 'finish',
    'rintangan_pagar_besar', 'rintangan_pagar_kecil', 'cinta_item', 'bird',
    'raceFlag', 'energy_full', 'energy_empty',
    'male_idle', 'male_run', 'male_jump',
    'female_idle', 'female_run', 'female_jump',
    'gbk', 'loveIcon', 'moneyIcon', 'monthIcon'
  ],
  coffee: [
    'cs_darker', 'meja', 'biji_kopi', 'coffee_sachet_default', 'coffee_sachet_opened',
    'tray_empty', 'tray_fill', 'body_grinder', 'bottom_grinder', 'handle_standby',
    'handle_rotating', 'kompor', 'cattle', 'driper_empty', 'driper_fill',
    'driper_server_empty', 'driper_standby', 'server_fill_full', 'glass_empty', 'glass_fill',
    'kopi_true', 'loveIcon', 'moneyIcon', 'monthIcon'
  ],
  matcha: [
    'cs_darker', 'meja', 'kompor', 'cattle',
    'matcha_kaleng', 'matcha_tutup_kaleng', 'matcha_bowl_back', 'matcha_bowl_front',
    'matcha_matcha_fill', 'matcha_chasen', 'matcha_topview_bowl', 'matcha_server',
    'matcha_strainer', 'matcha_glass_empty',
    'matcha_true', 'loveIcon', 'moneyIcon', 'monthIcon'
  ],
  eat: [
    'caffee', 'meja', 'sate',
    'loveIcon', 'moneyIcon', 'monthIcon'
  ]
};
export const images = {};
export async function loadImageKey(key) {
  const url = manifest[key];
  if (!url) throw new Error('Aset tidak terdaftar: ' + key);
  const cached = images[key];
  if (cached && cached.complete && cached.naturalWidth > 0) {
    if (typeof cached.decode === 'function') await cached.decode();
    return cached;
  }
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = () => (img.naturalWidth > 0 ? resolve() : reject(new Error('Aset kosong: ' + key)));
    img.onerror = () => reject(new Error('Gagal memuat: ' + key));
    img.src = url;
  });
  if (typeof img.decode === 'function') await img.decode();
  images[key] = img;
  return img;
}
export async function preloadKeys(keys, onProgress, concurrency = 4) {
  const unique = [...new Set(keys)];
  let loaded = 0, index = 0;
  const failed = [];
  const workers = Math.min(concurrency, Math.max(1, unique.length));
  await Promise.all(Array.from({ length: workers }, async () => {
    while (index < unique.length) {
      const key = unique[index++];
      try { await loadImageKey(key); }
      catch { failed.push(key); }
      onProgress?.({ loaded: ++loaded, total: unique.length, key, failed: [...failed] });
    }
  }));
  return failed;
}
export async function preload(onProgress) {
  let loaded = 0; const entries = Object.entries(manifest); const failed = [];
  // Limit simultaneous decoding, particularly on mobile.
  let index = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (index < entries.length) {
      const [key, url] = entries[index++], img = new Image();
      // Preload the active Saturday background; unused variants load only if selected later.
      if (key.startsWith('cafe') && key !== 'cafe1_cs1_gbk1') { onProgress(++loaded / entries.length); continue; }
      await new Promise(resolve => { img.onload = resolve; img.onerror = () => { failed.push(key); resolve(); }; img.src = url; });
      if (img.naturalWidth) images[key] = img;
      onProgress(++loaded / entries.length);
    }
  }));
  return failed;
}
