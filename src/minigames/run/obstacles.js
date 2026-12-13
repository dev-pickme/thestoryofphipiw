import { BALANCE } from '../../config/balance.js';
export function seeded(seed) { let value = seed >>> 0; return () => { value = (Math.imul(1664525, value) + 1013904223) >>> 0; return value / 4294967296; }; }
export function makeLevel(seed, { gaps = true, month = 1, totalMonths = 6 } = {}) {
 const difficulty = gaps ? Math.max(1, Math.min(12, totalMonths === 1 ? 12 : month)) : 1;
 const random = seeded(seed + difficulty * 7919), obstacles = [], hearts = [], holes = [];
 const count = BALANCE.RUN.hearts + (gaps && month > 6 ? 10 : 0);
 const sections = 10 + Math.floor((difficulty - 1) / 2), spacing = 14000 / sections;
 for (let i = 0; i < sections; i++) {
  const base = 300 + i * spacing, hazardX = base + spacing * .65 + random() * 30;
  const n = Math.floor((i + 1) * count / sections) - Math.floor(i * count / sections);
  for (let j = 0; j < n; j++) hearts.push({ x: base + (j + 1) * spacing * .45 / (n + 1) + random() * 30, y: 55 + random() * 70, taken: false });
  // Clear approach and landing zones; all hearts remain reachable on solid ground.
  if (gaps && (i % 2 === 1 || (difficulty >= 7 && i % 3 === 0))) holes.push({ x: hazardX, width: 160 + (difficulty - 1) * 3 + random() * 40 });
  else obstacles.push({ x: hazardX, width: 58, height: 117, big: false, hit: false });
 }
 return { obstacles, hearts, gaps: holes, difficulty };
}
