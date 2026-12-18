import { dialogScene } from './dialog.js';
import { GameState } from '../core/GameState.js';

const topics = [
  ['V60', 'ringan dengan aroma floral', 'French press', 'mengatur kehalusan gilingan'],
  ['French press', 'pekat dan hangat di tenggorokan', 'AeroPress', 'menjaga kestabilan suhu seduh'],
  ['AeroPress', 'lembut dengan manis karamel', 'Kalita Wave', 'teknik blooming melingkar'],
  ['Kalita Wave', 'seimbang dan bersih', 'cold brew', 'konsistensi aliran air'],
  ['cold brew', 'segar dengan sentuhan cokelat', 'moka pot', 'mengatur rasio 13.5 gram kopi'],
  ['moka pot', 'kuat dan berkarakter', 'Vietnam drip', 'kesabaran saat ekstraksi'],
  ['Vietnam drip', 'manis kaya rasa', 'Chemex', 'memilih tingkat sangrai biji'],
  ['Chemex', 'jernih dan ringan', 'siphon', 'kualitas air seduhan'],
  ['siphon', 'harum dan lembut', 'espresso', 'presisi waktu penyaringan'],
  ['espresso', 'intens dengan crema tebal', 'kopi tubruk', 'keseimbangan asam dan pahit'],
  ['kopi tubruk', 'hangat dan penuh nostalgia', 'Japanese iced V60', 'kontrol tuangan dari server'],
  ['Japanese iced V60', 'segar dengan aroma buah', 'resep signature kita berdua', 'semua teknik yang sudah kita pelajari']
];

export default manager => {
  const coffeeState = GameState.flags['coffee:' + GameState.currentMonth];
  const score = coffeeState?.lastScore ?? 100;
  const count = Math.max(1, GameState.flags.coffeeCount || GameState.currentMonth);
  const [method, taste, nextMethod, skill] = topics[(count - 1) % topics.length];

  const qualityLine = score >= 100
    ? `Nilainya ${score}/100! Suhu 80° dan tuanganmu pas banget, hasilnya ${taste}.`
    : `Nilainya ${score}/100! Rasanya ${taste}, cuma tadi airnya sempat agak panas—lain kali kita jaga di 80° ya.`;

  const improveLine = count === 1
    ? `Baru pertama kali nyeduh ${method} bareng kamu aja udah seru, apalagi nanti kita ${skill}.`
    : `Percobaan ke-${count} ini kerasa banget peningkatannya di ${skill}.`;

  return dialogScene([
    { speaker: 'narrator', text: `Kalian duduk santai di kafe sambil menyeruput kopi ${method} yang baru saja diracik.`, sprite: 'default', bg: 'caffee' },
    { speaker: 'partner', text: qualityLine, sprite: 'default', bg: 'caffee' },
    { speaker: 'player', text: `${improveLine} Aku juga makin paham kenapa cara seduh bikin rasa kopi berubah.`, sprite: 'default', bg: 'caffee' },
    { speaker: 'partner', text: `Besok kita coba eksperimen ${nextMethod} yuk! Pasti makin mantap.`, sprite: 'default', bg: 'caffee' },
    { speaker: 'partner', text: 'Ngomong-ngomong kopinya udah mau habis nih... habis ini kita mau ngapain lagi nih?', sprite: 'default', bg: 'caffee' }
  ], () => {
    if (GameState.flags.standaloneCoffee) {
      delete GameState.flags.standaloneCoffee;
      return 'main_menu';
    }
    return 'story_cafe_other_action';
  })(manager);
};
