import { dialogScene } from './dialog.js';
import { GameState } from '../core/GameState.js';

const topics = [
  ['ceremonial Uji', 'creamy dengan aroma rumput laut yang lembut', 'houjicha latte', 'menjaga suhu air di kisaran 70°–80°'],
  ['usucha klasik', 'ringan, segar, dan tidak pahit', 'koicha kental', 'mengocok chasen secara merata sampai berbusa halus'],
  ['matcha saring halus', 'licin tanpa gumpalan bubuk', 'iced matcha oat', 'menyaring seduhan lewat saringan dengan sabar'],
  ['matcha hangat kafe', 'manis alami dan earthy di akhir', 'dirty matcha', 'mengontrol slider tuang biar tidak meluber'],
  ['blend ceremonial premium', 'wangi dan kaya umami', 'matcha cold whisk', 'menstabilkan air mendidih sebelum melarutkan bubuk'],
  ['signature green tea', 'seimbang antara umami dan segarnya', 'resep matcha spesial berdua', 'semua teknik meracik dari menakar sampai menyajikan']
];

export default manager => {
  const matchaState = GameState.flags['matcha:' + GameState.currentMonth];
  const spilled = Boolean(matchaState?.spilled);
  const count = Math.max(1, GameState.flags.matchaCount || GameState.currentMonth);
  const [style, taste, nextDrink, skill] = topics[(count - 1) % topics.length];

  const qualityLine = spilled
    ? `Haha, tadi sempat tumpah sedikit di meja waktu menuang, tapi ${style} ini tetap harum kok! Lain kali kita kontrol tuangannya pelan-pelan.`
    : `Warnanya hijau cantik dan busanya halus banget! Hasil ${style} ini terasa ${taste}.`;

  const improveLine = count === 1
    ? `Baru pertama kali nyeduh matcha bareng kamu aja seru banget, apalagi sambil belajar ${skill}.`
    : `Racikan ke-${count} ini kerasa makin rapi di bagian ${skill}.`;

  return dialogScene([
    { speaker: 'narrator', text: `Kalian duduk santai di meja kafe sambil menikmati ${style} yang baru saja kamu racik.`, sprite: 'default', bg: 'caffee' },
    { speaker: 'partner', text: qualityLine, sprite: 'default', bg: 'caffee' },
    { speaker: 'player', text: `${improveLine} Ternyata detail kecil waktu menyeduh matcha ngaruh banget ke rasanya ya.`, sprite: 'default', bg: 'caffee' },
    { speaker: 'partner', text: `Besok-besok kita cobain bikin ${nextDrink} yuk! Pasti makin nikmat.`, sprite: 'default', bg: 'caffee' },
    { speaker: 'partner', text: 'Matchanya udah mau habis nih... habis ini kita mau ngapain lagi?', sprite: 'default', bg: 'caffee' }
  ], () => 'story_cafe_other_action')(manager);
};
