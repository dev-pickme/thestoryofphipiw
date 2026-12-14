export const SCENE_MUSIC = Object.fromEntries(Object.entries({
 main_menu: ['start', 'select_character', 'select_month', 'main_menu'],
 prologue: ['prologue_start', 'prologue_room'],
 public: ['prologue_gbk_first_meet', 'prologue_gbk_after_minigame', 'prologue_caffee', 'prologue_stasiun', 'story_gbk_after_run', 'story_other_action', 'story_stasiun'],
 minigame_run: ['minigame_run', 'minigame_running', 'loading_run'],
 story_private: ['story_room', 'minigame_selector']
}).flatMap(([track, scenes]) => scenes.map(scene => [scene, track])));
