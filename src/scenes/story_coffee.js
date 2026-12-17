import { dialogScene } from './dialog.js';
import { GameState } from '../core/GameState.js';
const recipes = [
 ['V60', 'ringan dan wangi', 'French press'], ['French press', 'pekat dan hangat', 'AeroPress'],
 ['AeroPress', 'lembut dan manis', 'Kalita'], ['Kalita', 'seimbang', 'cold brew'],
 ['cold brew', 'segar dan halus', 'moka pot'], ['moka pot', 'kuat dengan aroma cokelat', 'Vietnam drip'],
 ['Vietnam drip', 'manis dan kaya', 'Chemex'], ['Chemex', 'bersih dan ringan', 'siphon'],
 ['siphon', 'harum dan lembut', 'espresso'], ['espresso', 'intens', 'kopi tubruk'],
 ['kopi tubruk', 'hangat dan akrab', 'V60 dengan es'], ['V60 dengan es', 'segar dengan aroma buah', 'resep kreasi kita sendiri']
];
export default manager => {
 const [method, taste, next] = recipes[(GameState.currentMonth-1)%12];
 return dialogScene([
  { speaker:'narrator', text:`Bulan ${GameState.currentMonth}, aroma kopi yang baru kalian racik memenuhi meja.`, sprite:'default', bg:'caffee' },
  { speaker:'player', text:'Ternyata menggiling biji dan meratakan air saat blooming butuh sabar juga, ya.', sprite:'default', bg:'caffee' },
  { speaker:'partner', text:`Tapi hasilnya ${taste}. Aku suka kita bikin ini bareng.`, sprite:'default', bg:'caffee' },
  { speaker:'player', text:`Aku jadi penasaran dengan ${method}. Cara seduh bisa mengubah rasa kopi yang sama.`, sprite:'default', bg:'caffee' },
  { speaker:'partner', text:`Lain kali coba ${next}, yuk! Kita bandingkan rasanya sambil ngopi lagi.`, sprite:'default', bg:'caffee' }
 ], () => {
  if (GameState.flags.standaloneCoffee) {
   delete GameState.flags.standaloneCoffee;
   return 'main_menu';
  }
  return 'story_cafe_other_action';
 })(manager);
};
