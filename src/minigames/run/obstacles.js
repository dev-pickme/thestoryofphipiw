import { BALANCE } from '../../config/balance.js';
export function seeded(seed) { let value = seed >>> 0; return () => { value = (Math.imul(1664525, value) + 1013904223) >>> 0; return value / 4294967296; }; }
export function makeLevel(seed) {
 const random = seeded(seed), obstacles = [], hearts = [];
 // Preallocate a fixed pool once per round. Full jump covers 547px; obstacle gap >= 1270px.
 for (let i = 0; i < BALANCE.RUN.hearts / 2; i++) {
  const base = 700 + i * 1360;
  hearts.push({ x: base, y: 110, taken: false }, { x: base + 300, y: 110, taken: false });
  const big = random() > .5;
  const height = big ? 140 : 75;
  obstacles.push({ x: base + 620 + random() * 90, width: height * (big ? 183 : 58) / 117, height, big, hit: false });
 }
 return { obstacles, hearts };
}

