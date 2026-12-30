import { dialogScene } from './dialog.js';
import { GameState } from '../core/GameState.js';

export default manager => {
  const eatState = GameState.flags['eat:' + GameState.currentMonth] || {};
  const sushi = eatState.sushiTaken || 0;
  const wasabi = eatState.wasabiHit || 0;
  const lines = [
    {
      speaker: 'partner',
      text: wasabi === 0 && sushi >= 10
        ? `Wah, cekatan banget! Kamu berhasil ambil ${sushi} piring sushi tanpa kena jebakan wasabi sama sekali.`
        : wasabi > 0
          ? `Haha, tadi sempat keambil wasabi ${wasabi} kali ya? Untung ${sushi} sushi yang kita ambil tetap enak banget.`
          : `Seru banget rebutan piring sushi di ban berjalan tadi, total ${sushi} sushi kebagian bareng!`,
      sprite: 'default',
      bg: 'caffee'
    },
    {
      speaker: 'player',
      text: 'Iya nih, makan bareng begini bikin suasana akhir pekan jadi makin hangat.',
      sprite: 'default',
      bg: 'caffee'
    },
    {
      speaker: 'partner',
      text: 'Habis kenyang makan sushi ini, kita mau ngapain lagi nih?',
      sprite: 'default',
      bg: 'caffee'
    }
  ];
  return dialogScene(lines, 'story_cafe_other_action')(manager);
};
