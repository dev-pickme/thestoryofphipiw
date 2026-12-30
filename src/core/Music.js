export const SCENE_MUSIC = Object.fromEntries(Object.entries({
 main_menu: ['start', 'select_character', 'select_month', 'main_menu', 'minigame_menu'],
 prologue: ['prologue_start', 'prologue_room'],
 public: ['prologue_gbk_first_meet', 'prologue_gbk_after_minigame', 'prologue_caffee', 'prologue_stasiun', 'story_gbk_after_run', 'story_other_action', 'story_stasiun', 'storyline_buy_fore', 'story_coffee', 'story_matcha', 'story_eat', 'story_cafe_other_action'],
 minigame_run: ['minigame_run', 'minigame_running', 'eat'],
 story_private: ['story_room', 'minigame_selector', 'meracik_choice', 'buy_fore_finish']
}).flatMap(([track, scenes]) => scenes.map(scene => [scene, track])));
