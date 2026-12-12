import { el } from './dom.js';
export function Switch(label, checked, onChange) { const row = el('label', 'switch-row', label), input = el('input'); input.type = 'checkbox'; input.checked = checked; input.setAttribute('role', 'switch'); input.addEventListener('change', () => onChange(input.checked)); row.append(input); return row; }

