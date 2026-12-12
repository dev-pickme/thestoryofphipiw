import { scene, background } from './helpers.js';
import { el } from '../ui/dom.js';
import { Button } from '../ui/Button.js';
export default scene((m, root) => { background(root, 'main'); root.append(el('p', 'start-title', 'The Story of'), el('p', 'start-name', 'PhiPiw'), Button('Mulai Cerita', () => m.go('select_character'), 'start-button')); });

