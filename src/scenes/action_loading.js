import { scene, withHUD } from './helpers.js';
import { Loading } from '../ui/Loading.js';
import { BALANCE } from '../config/balance.js';
import { advanceMonth } from '../core/GameState.js';
export function actionLoading(key) { return scene((m, root) => withHUD(root, Loading(root, { title: { NONGKRONG: 'Nongkrong', NONTON: 'Nonton', PULANG: 'Pulang' }[key], subtitle: { NONGKRONG: 'Nongkrong sampe malem di Blok M · +1 cinta', NONTON: 'Menonton film bersama · +7 cinta', PULANG: 'Sampai ketemu Sabtu depan!' }[key], asset: key.toLowerCase(), seconds: BALANCE[key].loadingSec, manager: m, done: () => m.go(key === 'PULANG' ? advanceMonth() : 'story_stasiun') }))); }

