export const defaultSettings = () => ({ bgm: true, sfx: true, dialogue: true, dialogueVolume: .50, fullscreen: false, bgmVolume: .50, sfxVolume: .50, autoDialog: false });
export function normalizeSettings(value = {}) {
 const s = defaultSettings();
 for (const key of ['bgm', 'sfx', 'dialogue', 'autoDialog']) if (typeof value?.[key] === 'boolean') s[key] = value[key];
 for (const key of ['bgmVolume', 'sfxVolume', 'dialogueVolume']) if (Number.isFinite(value?.[key])) s[key] = Math.max(0, Math.min(1, value[key]));
 return s;
}
