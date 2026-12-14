import { el } from './dom.js';
export function Switch(label, checked, onChange) { const row = el('label', 'switch-row'), text = el('span', 'switch-label', label), input = el('input', 'switch-input'), track = el('span', 'switch-track'); input.type = 'checkbox'; input.checked = checked; input.setAttribute('role', 'switch'); input.setAttribute('aria-label', label); input.addEventListener('change', () => onChange(input.checked)); row.append(text, input, track); return row; }

