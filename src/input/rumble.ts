import { isMuted } from '../audio/sfx'
import type { GameEvent } from '../sim/state'

/** 這個事件要震幾毫秒，0 是不震。輕攻擊不震，手才不會麻 */
export function buzz(e: GameEvent): number {
  if (e.type === 'ko') return 140
  if (e.type !== 'hit') return 0
  if (e.by === 'super') return e.power > 1 ? 80 : 18
  return e.power > 2 ? 55 : e.power > 1 ? 35 : 0
}
/** 手機重擊時震一下，補上小喇叭放不出的低頻。iPhone 的瀏覽器不支援，會直接略過 */
export function rumble(events: GameEvent[]) {
  const ms = Math.max(0, ...events.map(buzz))
  if (ms && !isMuted()) navigator.vibrate?.(ms)
}
