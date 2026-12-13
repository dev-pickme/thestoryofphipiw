import { BALANCE } from '../../config/balance.js';
export function seeded(seed) { let value = seed >>> 0; return () => { value = (Math.imul(1664525, value) + 1013904223) >>> 0; return value / 4294967296; }; }
export function makeLevel(seed, { gaps = true } = {}) {
 const random = seeded(seed), obstacles = [], hearts = [], holes = [];
 // Alternating fences and gaps leave ample landing space and keep hearts on solid ground.
 for (let i = 0; i < BALANCE.RUN.hearts / 2; i++) {
  const base = 700 + i * 1360, hazardX = base + 620 + random() * 90;
  hearts.push({ x: base, y: 110, taken: false }, { x: base + 300, y: 110, taken: false });
  if (gaps && i % 2 === 1) holes.push({ x: hazardX, width: 160 + random() * 40 });
  else obstacles.push({ x: hazardX, width: 58, height: 117, big: false, hit: false });
 }
 return { obstacles, hearts, gaps: holes };
}

