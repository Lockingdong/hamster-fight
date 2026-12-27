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
/** 旋轉的瓜子：半長 L、半寬 W，轉一圈分 12 格，第一次用到時畫好 */
const spun = new Map<number, HTMLCanvasElement[]>()
export function spinSeed(c: Ctx, x: number, y: number, L: number, W: number, turn: number) {
  let f = spun.get(L)
  if (!f) spun.set(L, f = Array.from({ length: 12 }, (_, k) => {
    const cv = document.createElement('canvas'), n = cv.width = cv.height = L * 2 + 5, m = L + 2, g = cv.getContext('2d')!, co = Math.cos(k * Math.PI / 6), si = Math.sin(k * Math.PI / 6)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = ((i - m) * co + (j - m) * si) / L, v = (-(i - m) * si + (j - m) * co) / W, w = Math.sqrt(Math.max(0, 1 - u * u)) * (1 - u * 0.22)
      // 殼是深色，三條白紋順著長邊，最外圈描邊
      if (Math.abs(u) > 1.08 || Math.abs(v) > w + 1 / W) continue
      const s = w ? v / w : 9
      rect(g, i, j, 1, 1, Math.abs(v) > w || Math.abs(u) > 0.96 ? K.o : [-0.62, 0, 0.62].some(q => Math.abs(s - q) < 0.17) && Math.abs(u) < 0.8 ? K.w : s < -0.2 ? K.s : K.d)
    }
    return cv
  }))
  const cv = f[((turn % 12) + 12) % 12]
  c.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - cv.height / 2))
}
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
  else if (kind === 'spray') spinSeed(c, x, y, 8, 5, dir * (age >> 1))
  else if (kind === 'drop') {
    // 往下掉的拖尾
    for (const [dx, len] of [[-5, 14], [0, 24], [5, 18]]) for (let i = 0; i < len; i += 2) rect(c, q(x) + dx, q(y) - 10 - i, 2, 2, i < len * 0.35 ? '#fff3c4' : i < len * 0.7 ? '#ffd76a' : '#ffb03a')
    spinSeed(c, x, y, 11, 7, age >> 2)
  }
  else if (kind === 'nut') art(c, x, y, NUT, NUT_KEY, (age >> 3) % 2 > 0)
  else {
    // 陷阱：一堆木屑，從地面冒出來；還沒生效時顏色較淡
    const up = Math.min(HEAP.length, Math.ceil(age / 1.6)), key = age > 22 ? NUT_KEY : { ...NUT_KEY, h: '#efe6d3', c: '#d8c9ae', e: '#c2b194', f: '#a99878' }
    art(c, x, y - up / 2 + 1, HEAP.slice(0, up), key)
  }
}
