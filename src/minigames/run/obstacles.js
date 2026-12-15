import { BALANCE } from '../../config/balance.js';
export function seeded(seed) { let value = seed >>> 0; return () => { value = (Math.imul(1664525, value) + 1013904223) >>> 0; return value / 4294967296; }; }
export function makeLevel(seed, { gaps = true, month = 1, totalMonths = 6, extreme = false } = {}) {
 const difficulty = gaps ? Math.max(1, Math.min(12, extreme ? 12 : totalMonths === 1 ? 12 : month)) : 1;
 const random = seeded(seed + difficulty * 7919), obstacles = [], hearts = [], holes = [];
 const count = BALANCE.RUN.hearts + (gaps && month > 6 ? 10 : 0);
 const sections = gaps ? 12 + Math.round(difficulty / 2) : 10, spacing = 20000 / sections;
 for (let i = 0; i < sections; i++) {
  const base = 300 + i * spacing, hazardX = base + spacing * .72 + random() * 30;
  const n = Math.floor((i + 1) * count / sections) - Math.floor(i * count / sections);
  for (let j = 0; j < n; j++) hearts.push({ x: base + (j + 1) * spacing * .45 / (n + 1) + random() * 30, y: 55 + random() * 70, taken: false });
  // Clear approach and landing zones; all hearts remain reachable on solid ground.
  if (gaps && i % 2 === 1) holes.push({ x: hazardX, width: 160 + (difficulty - 1) * 7 + random() * 40, opponentAvoid: true });
  else { const big = gaps && difficulty >= 8 && random() < .32; obstacles.push({ x: hazardX, width: big ? 74 : 58, height: big ? 158 + random() * 18 : 117, big, hit: false, opponentHit: false, opponentAvoid: random() < .5 }); }
 }
 const birds = [];
 const birdCount = gaps ? 5 + Math.floor(difficulty / 2) : 3;
 for (let i = 0; i < birdCount; i++) {
  const ideal = 500 + (i + 1) * (BALANCE.RUN.length - 1000) / (birdCount + 1);
  for (let attempt = 0; attempt < 36; attempt++) {
   const x = Math.max(350, Math.min(BALANCE.RUN.length - 350, ideal + (random() - .5) * 760));
   const intersects = (left, right, from, to) => left < to && right > from;
   const blockedByGround = [...obstacles, ...holes].some(h => intersects(x - 75, x + 75, h.x - 165, h.x + h.width + 165));
   const blockedByHeart = hearts.some(h => Math.abs(h.x - x) < 150);
   const blockedByBird = birds.some(b => Math.abs(b.x - x) < 420);
   if (!blockedByGround && !blockedByHeart && !blockedByBird) {
    birds.push({ x, y: 75, width: 150, height: 100, hit: false, opponentHit: false, opponentAvoid: random() < .58 }); break;
   }
  }
 }
 return { obstacles, hearts, gaps: holes, birds, difficulty };
}
