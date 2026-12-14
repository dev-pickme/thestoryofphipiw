import { el } from './dom.js';
import { audio } from '../core/Audio.js';
export function Button(label, action, className = '', disabled = false) { const b = el('button', 'button ' + className, label); b.type = 'button'; b.disabled = disabled; b.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { audio.unlock(); audio.sfx('hover'); } }); b.addEventListener('click', () => { audio.unlock(); audio.sfx(); action?.(); }); return b; }

