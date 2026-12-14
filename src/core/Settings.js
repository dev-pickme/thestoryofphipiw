export const defaultSettings = () => ({ bgm: true, sfx: true, fullscreen: false, bgmVolume: .60, sfxVolume: .65, autoDialog: false });
export function normalizeSettings(value = {}) {
 const s = defaultSettings();
 for (const key of ['bgm', 'sfx', 'autoDialog']) if (typeof value?.[key] === 'boolean') s[key] = value[key];
 for (const key of ['bgmVolume', 'sfxVolume']) if (Number.isFinite(value?.[key])) s[key] = Math.max(0, Math.min(1, value[key]));
 return s;
}
