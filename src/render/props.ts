import type { ProjId } from '../fighters/types'
import { art, rect, type Ctx } from './px'

const K = { o: '#2b1710', d: '#3d2f2a', s: '#57443c', w: '#f4ead9', g: '#c9b9a2' }
const SEED = ['...ooooo.....', '.ooddwddoo...', 'oddwwdddwdoo.', 'owwddddddwwwo', 'oddwwdddwdoo.', '.oosswssoo...', '...ooooo.....']
const BIG_SEED = ['....oooooo.....', '..ooddwdddoo...', '.oddwwddddwdoo.', 'odwwddddddddwwo', 'owddddddddddwwo', '.osswwddddwdoo.', '..oosswsssoo...', '....oooooo.....']
const NUT_KEY = { o: '#2b1710', a: '#6e4524', b: '#8f5c30', c: '#e0a95c', e: '#c88a40', f: '#a56a2c', h: '#f6d59b' }
const PEANUT = [
  ['...oooo...oooo...', '.oohhccoooccccoo.', 'ohhcecccccceccceo', 'occcccecceccccefo', 'oceccccccccecccfo', '.offeeffoffeeffo.', '...oooo..ooooo...'],
  ['.....oooo..', '....ohhcco.', '....occeco.', '....occcfo.', '....oceco..', '...ohcco...', '..ohcccfo..', '.ohccecco..', '.occecccfo.', '.oecccefo..', '..offffo...', '...oooo....'],
  ['...oooo...', '..ohhcco..', '.ohcceceo.', '.occeccfo.', '.oceccfo..', '..occco...', '..ohcco...', '.ohccecfo.', '.oceccceo.', '.occecffo.', '..offffo..', '...oooo...'],
  ['..oooo.....', '.ohhcco....', '.occeco....', '.occcfo....', '..oceco....', '...occho...', '..ofccchoo.', '..occecccho', '..ofccceco.', '...ofecceo.', '....offfo..', '.....ooo...'],
]
const NUT = ['.......oo.......', '......obbo......', '...oooobboooo...', '..obbabbabbabo..', '.obabbabbabbabo.', '.oabbabbabbabao.', 'oaaaaaaaaaaaaaao', '.oooooooooooooo.', '.ohhcccccccceeo.', '.ohhccccccceefo.', '.ohccccccccceeo.', '..occccccceefo..', '..oecccccceeffo.'.slice(0, 15), '...oecccceffo...', '....offeeffo....', '......oooo......']
const HEAP = ['..............ooo..............', '......ooooo..ohhco.ooo.........', '....oohhccoooccccoohhcoo.......', '..oohccecccccceccccceccceoo....', '.ohhccchhcceccchhccccchhcccoo..', '.occceccccccccceccceccccceccfo.', 'ohcccchhccecchhcccccchhccccceeo', 'occeccccccccccccceccccccecccffo', 'offeefffeeffeefffeefffeeffeefff'.slice(0, 31)]

/** 向日葵瓜子：介面的勝場標記也用它 */
export const seedIcon = (c: Ctx, x: number, y: number) => art(c, x, y, ['...o...', '..odo..', '.odwdo.', '.owdwo.', '.owdwo.', '.odwdo.', '..ooo..'], K)

/** 座標是畫面像素；vx 決定朝向 */
export function drawProjectile(c: Ctx, kind: ProjId, x: number, y: number, age: number, vx: number) {
  const dir = vx < 0 ? -1 : 1, q = Math.round
  if (kind === 'seed' || kind === 'superSeed') {
    const big = kind === 'superSeed', col = big ? ['#ffb03a', '#ffd76a', '#fff3c4'] : ['#f2b75a', '#ffe9a8', '#ffffff']
    // 拖在後面的速度線，長短每兩格換一次
    for (const [dy, len] of [[-3, 10], [0, 18], [3, 12]]) {
      const l = len + ((age >> 1) + dy) % 3 * 3
      for (let i = 0; i < l; i += 2) rect(c, q(x) - dir * (6 + i) - (dir > 0 ? 2 : 0), q(y) + dy, 2, 1, col[i < l * 0.35 ? 2 : i < l * 0.7 ? 1 : 0])
    }
    art(c, x, y + (age >> 2) % 2, big ? BIG_SEED : SEED, K, dir < 0)
  } else if (kind === 'peanut') art(c, x, y, PEANUT[(age >> 2) % 4], NUT_KEY, dir < 0)
  else if (kind === 'nut') art(c, x, y, NUT, NUT_KEY, (age >> 3) % 2 > 0)
  else {
    // 陷阱：一堆木屑，從地面冒出來；還沒生效時顏色較淡
    const up = Math.min(HEAP.length, Math.ceil(age / 1.6)), key = age > 22 ? NUT_KEY : { ...NUT_KEY, h: '#efe6d3', c: '#d8c9ae', e: '#c2b194', f: '#a99878' }
    art(c, x, y - up / 2 + 1, HEAP.slice(0, up), key)
  }
}
