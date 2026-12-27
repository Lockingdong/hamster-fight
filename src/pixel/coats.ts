import type { CharId } from '../fighters/types'
import { ramp, type Ramp } from './raster'

export interface Coat {
  fur: Ramp; back: Ramp; belly: Ramp; mark: Ramp; ear: Ramp; skin: Ramp
  /** 腳掌一圈的毛色 */
  sock: Ramp
  /** 眼睛外圈的淺色毛，黑毛才看得到眼睛 */
  ring?: Ramp
  gear: 'band' | 'scarf' | 'mawashi' | 'hat' | 'crown'
  cloth: Ramp
  /** 整體大小與身體胖瘦 */
  size: number; wide: number
  /** 毛流明顯程度，長毛才需要調高 */
  strand?: number
  /** 臉頰、身側、屁股有幾撮大的長毛 */
  locks?: boolean
  /** 白底深斑、深色臉白鼻樑 */
  dapple?: boolean
  /** 皺著眉頭的兇臉 */
  brow?: boolean
}

const PINK = ramp('#a9574f', '#d5837a', '#efab9f', '#fbd3c8')
const GOLD_BELLY = ramp('#b08058', '#cfa479', '#e3c39b', '#efd8b8', '#f7e8d0', '#fcf4e6', '#fffbf4')
const SOOT = ramp('#0f0f15', '#16171e', '#1e2029', '#292b36', '#363946', '#494d5b', '#686d7c')

/** 毛色取自真實黃金鼠：亮金色（使用者照片）、黑色、長毛奶油色、隱性花斑 */
export const COATS: Record<CharId, Coat> = {
  mochi: {
    fur: ramp('#7a4222', '#a65f2a', '#c97f36', '#df9846', '#ebae5e', '#f3c57e', '#f9dca8'),
    back: ramp('#69381e', '#915126', '#b76e30', '#d1883e', '#e1a052', '#edb76e', '#f5d094'),
    belly: GOLD_BELLY, sock: GOLD_BELLY, mark: ramp('#a66832', '#c98842', '#dea156'),
    ear: ramp('#2b2220', '#3f3431', '#564844', '#6f5f58', '#8d7b71'), skin: PINK,
    gear: 'band', cloth: ramp('#571019', '#86191f', '#b52a28', '#d5483a'), size: 1, wide: 1,
  },
  flash: {
    fur: SOOT, back: ramp('#0c0c11', '#121318', '#191a22', '#22242d', '#2d303b', '#3c404c', '#565b69'),
    belly: ramp('#16171e', '#20222b', '#2c2f3a', '#3a3e4a', '#4b505d', '#626774', '#838895'),
    sock: ramp('#8b8f9c', '#aeb2bd', '#cdd0d8', '#e2e4ea', '#f0f1f5', '#fafafc', '#ffffff'),
    mark: ramp('#14141b', '#1c1d26', '#272933'), ring: ramp('#5b606e', '#a4a9b5'),
    ear: ramp('#121219', '#1f2029', '#30323d', '#474a57', '#676b79'), skin: ramp('#8f4c4c', '#bd7672', '#dfa098', '#f4cbc2'),
    gear: 'scarf', cloth: ramp('#12315e', '#1c4f93', '#2f78c9', '#5fa8ee'), size: 0.92, wide: 0.9,
  },
  daifuku: {
    fur: ramp('#a5805c', '#c5a27a', '#dcbf97', '#ead4b0', '#f3e3c6', '#f9efda', '#fef9ec'),
    back: ramp('#94704f', '#b6926a', '#d0b086', '#e1c79f', '#ecd8b6', '#f4e6cc', '#fbf2e0'),
    belly: ramp('#b8a48c', '#d3c3ac', '#e6dac7', '#f1e9db', '#f8f3ea', '#fdfaf5', '#ffffff'),
    sock: ramp('#b8a48c', '#d3c3ac', '#e6dac7', '#f1e9db', '#f8f3ea', '#fdfaf5', '#ffffff'),
    mark: ramp('#c5a27a', '#dcbf97', '#ead4b0'),
    ear: ramp('#4b4448', '#665d61', '#81777a', '#9d9393', '#bab0ad'), skin: PINK,
    gear: 'mawashi', cloth: ramp('#31194f', '#4c2878', '#6c3da4', '#9361cb'), size: 1.14, wide: 1.1, strand: 1.7, locks: true,
  },
  pepper: {
    fur: ramp('#8d8078', '#b3a79d', '#d0c6bc', '#e4dcd3', '#f1ebe4', '#f9f6f1', '#ffffff'),
    back: ramp('#83766e', '#a89b91', '#c7bcb1', '#ddd4ca', '#ece5dd', '#f6f2ec', '#fdfbf8'),
    belly: ramp('#a3978e', '#c4b9af', '#dcd4cb', '#ebe5de', '#f6f2ed', '#fcfaf8', '#ffffff'),
    sock: ramp('#a3978e', '#c4b9af', '#dcd4cb', '#ebe5de', '#f6f2ed', '#fcfaf8', '#ffffff'),
    mark: ramp('#2b1d18', '#3d2a22', '#52392d', '#694b3a', '#82604a', '#9b775c', '#b69275'),
    ring: ramp('#82604a', '#9b775c'),
    ear: ramp('#2b2220', '#3f3431', '#564844', '#6f5f58', '#8d7b71'), skin: PINK,
    gear: 'hat', cloth: ramp('#8e9ab0', '#b9c3d3', '#dbe2ec', '#f2f5f9', '#ffffff'), size: 0.97, wide: 0.97, dapple: true,
  },
  sesame: {
    fur: ramp('#3a404e', '#535b6b', '#6f7889', '#8d96a6', '#abb3c0', '#c8ced8', '#e4e8ee'),
    back: ramp('#2c313d', '#424959', '#5a6273', '#757e8f', '#929baa', '#b0b7c4', '#d0d5de'),
    belly: ramp('#7d8290', '#a3a8b4', '#c4c8d0', '#dcdfe5', '#edeff2', '#f8f9fa', '#ffffff'),
    sock: ramp('#7d8290', '#a3a8b4', '#c4c8d0', '#dcdfe5', '#edeff2', '#f8f9fa', '#ffffff'),
    mark: ramp('#2c313d', '#424959', '#5a6273'),
    ear: ramp('#23252e', '#363944', '#4d515e', '#686d7b', '#878c99'), skin: PINK,
    gear: 'crown', cloth: ramp('#3d0a18', '#651226', '#8f1d33', '#bd3345'), size: 1.2, wide: 1.06, brow: true,
  },
}
