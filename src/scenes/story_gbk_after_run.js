import { dialogScene } from './dialog.js';
import lines from '../data/dialogs/story_gbk_after_run.json';
import { GameState } from '../core/GameState.js';
export default manager => {
 const result = GameState.flags['run:' + GameState.currentMonth];
 const extra = result?.multiplier === 2 ? [{ speaker: 'partner', text: 'Juara satu lagi! Tiga kemenangan berturut-turut atau lebih. Kamu resmi jadi pelari kalcer! Hadiah cinta larimu sekarang dua kali lipat selama rentetan menangmu bertahan.', sprite: 'default', bg: 'gbk' }] : [];
 if (GameState.flags['exhausted:' + GameState.currentMonth]) extra.unshift({ speaker: 'partner', text: 'Tadi energimu sampai habis. Tidak apa-apa, hati yang kamu kumpulkan tetap berarti. Lain kali kita atur napas dan hindari rintangan bersama, ya!', sprite: 'default', bg: 'gbk' });
 return dialogScene([...extra, ...lines], 'story_other_action')(manager);
};
