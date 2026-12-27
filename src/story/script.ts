import type { Difficulty } from '../ai/cpu'
import type { CharId } from '../fighters/types'
import type { StageId } from '../render/stage'

/** 全部的故事都在這裡，只有資料。改台詞、順序、強度都改這個檔 */
export type Mood = 'sad' | 'happy'
/** 誰說的（null 是旁白）、說什麼、表情 */
export type Line = [who: CharId | null, text: string, mood?: Mood]
export interface Chapter { foe: CharId; before: Line[]; after: Line[] }
export interface Route { opening: Line[]; chapters: Chapter[]; ending: Line[] }

/** 場景跟著對手走，每隻都有自己的地盤 */
export const HOME: Record<CharId, StageId> = { pepper: 'kitchen', daifuku: 'dojo', flash: 'tubes', mochi: 'sill', sesame: 'storeroom' }
export const STAGES_PER_ROUTE = 4
/** 每一關電腦的強度，0 簡單、1 普通、2 困難 */
export const SKILL: Record<Difficulty, number[]> = { easy: [0, 0.15, 0.3, 0.5], normal: [0.6, 0.8, 1, 1.2], hard: [1.25, 1.4, 1.55, 1.7] }
/** 魔王的血量，比拿來玩的芝麻多 */
export const BOSS_HP: Record<Difficulty, number> = { easy: 1180, normal: 1250, hard: 1300 }

const NIGHT: Line = [null, '入冬的第一個晚上，大家存的瓜子一夜之間全不見了。']
const HILL: Line = [null, '舊倉庫裡，瓜子堆得像一座山。']
const KING: Line = ['sesame', '哼，我是瓜子大王芝麻。終於有人來了。']
const LOST: Line = ['sesame', '……我輸了。瓜子都拿去吧。', 'sad']
/** 四條路線共同的真相 */
const TRUTH: Line[] = [
  ['sesame', '每年冬天，我都在這裡聽你們在廚房裡笑。', 'sad'],
  ['sesame', '我想，瓜子不見了，就會有人來找我了。', 'sad'],
]

export const ROUTES: Record<Exclude<CharId, 'sesame'>, Route> = {
  mochi: {
    opening: [
      NIGHT,
      ['mochi', '昨晚輪到我守夜……我只是瞇了一下下。', 'sad'],
      ['mochi', '這是我的責任，我一定要把瓜子找回來！'],
    ],
    chapters: [
      { foe: 'pepper', before: [
        ['mochi', '瓜子不見了！昨晚你有來廚房嗎？'],
        ['pepper', '我是廚師，我每晚都在廚房。'],
        ['mochi', '……那就是你！'],
        ['pepper', '等一下，你昨晚不是負責守夜嗎？'],
      ], after: [
        ['pepper', '不是我啦。不過地上有一排好大的腳印，比大福的還大。'],
        ['mochi', '比大福還大？那到底有多大啊……'],
      ] },
      { foe: 'flash', before: [
        ['mochi', '閃電！你跑那麼快，是不是在逃跑？'],
        ['flash', '我每天都在跑，這叫練習。'],
        ['mochi', '偷完東西的人都這麼說。'],
        ['flash', '那就等你追到我再說吧！'],
      ], after: [
        ['flash', '好啦，我昨晚練跑的時候，撿到一撮灰色的毛。'],
        ['mochi', '灰色？我們四個沒有人是灰色的啊。'],
      ] },
      { foe: 'daifuku', before: [
        ['mochi', '大福，你嘴巴鼓鼓的，裡面藏了什麼？'],
        ['daifuku', '是臉頰。我本來就長這樣。'],
        ['mochi', '……對不起。可是我還是得查清楚。'],
        ['daifuku', '來吧。打完一場，我再陪你一起想。'],
      ], after: [
        ['daifuku', '那排腳印我也看到了，一路通到舊倉庫。'],
        ['daifuku', '小心一點，那裡很久沒有人去了。'],
      ] },
      { foe: 'sesame', before: [
        HILL,
        ['mochi', '找到了！就是你偷走大家的瓜子！'],
        KING,
        ['mochi', '……終於？'],
        ['sesame', '少囉嗦！想拿回去，就先打贏我！'],
      ], after: [
        LOST,
        ['mochi', '這麼多瓜子，你一個人也吃不完啊。'],
        ['sesame', '我根本沒有吃。', 'sad'],
        ...TRUTH,
      ] },
    ],
    ending: [
      ['mochi', '你早說嘛。守夜剛好還缺一個人。', 'happy'],
      ['sesame', '守夜？要做什麼？'],
      ['mochi', '一起聊天，然後一起不小心睡著。', 'happy'],
      [null, '那年冬天，瓜子罐旁邊多了一頂歪歪的王冠。'],
      [null, '兩個守夜的，都睡得很熟。'],
    ],
  },
  flash: {
    opening: [
      NIGHT,
      ['flash', '跑最快的就是小偷？這是什麼道理！'],
      ['flash', '好，我自己把真正的犯人抓出來。用跑的！'],
    ],
    chapters: [
      { foe: 'mochi', before: [
        ['flash', '守夜的，昨晚是你顧罐子吧？'],
        ['mochi', '我有很認真地……閉著眼睛顧。'],
        ['flash', '你根本就睡著了！'],
        ['mochi', '我、我現在就讓你看看我有多清醒！'],
      ], after: [
        ['mochi', '我睡著之前，看到窗邊有一排好大的腳印。'],
        ['flash', '這麼重要的事，你怎麼不早說？'],
        ['mochi', '說了，就等於承認我睡著了嘛。', 'sad'],
      ] },
      { foe: 'pepper', before: [
        ['flash', '胡椒，瓜子是不是被你煮掉了？'],
        ['pepper', '我煮好的東西，都會先請大家吃。'],
        ['flash', '那你背後那一鍋是什麼？'],
        ['pepper', '別碰！還沒好！'],
      ], after: [
        ['pepper', '那是白開水啦，已經沒有食材了。', 'sad'],
        ['pepper', '不過我在鍋子旁邊，撿到一撮灰色的毛。'],
        ['flash', '不是我的，我全身都是黑的。'],
      ] },
      { foe: 'daifuku', before: [
        ['flash', '大福，那麼多瓜子，只有你吃得完。'],
        ['daifuku', '謝謝。'],
        ['flash', '這不是稱讚！'],
        ['daifuku', '那就用相撲來講道理吧。'],
      ], after: [
        ['daifuku', '大腳印有經過這裡，往舊倉庫去了。'],
        ['flash', '那你怎麼沒有追上去？'],
        ['daifuku', '太遠了。'],
      ] },
      { foe: 'sesame', before: [
        HILL,
        ['flash', '就是你！你偷瓜子，害我被冤枉！'],
        KING,
        ['flash', '你跑不掉的，沒有人比我更快。'],
        ['sesame', '跑？我哪裡也不想去。來吧！'],
      ], after: [
        LOST,
        ['flash', '你怎麼不逃？我都準備好要追了。'],
        ['sesame', '逃走的話，又只剩下我一個人了。', 'sad'],
        ...TRUTH,
      ] },
    ],
    ending: [
      ['flash', '那你別再躲了，來跟我賽跑吧。', 'happy'],
      ['sesame', '可是我跑得很慢耶。'],
      ['flash', '沒關係，我可以讓你先跑到春天。', 'happy'],
      [null, '那年冬天，水管賽道多了一位選手。'],
      [null, '牠每次都是最後一名，每次都笑得最大聲。'],
    ],
  },
  daifuku: {
    opening: [
      NIGHT,
      ['daifuku', '大家都看著我。看著我的肚子。', 'sad'],
      ['daifuku', '真的不是我。這個肚子是天生的。'],
      ['daifuku', '我去把瓜子找回來。然後吃晚餐。'],
    ],
    chapters: [
      { foe: 'pepper', before: [
        ['pepper', '大福！過冬的食材是不是被你吃光了？'],
        ['daifuku', '沒有。我連晚餐都還沒吃。'],
        ['pepper', '那你的肚子怎麼說？'],
        ['daifuku', '它說，它也很餓。'],
      ], after: [
        ['pepper', '肚子叫成這樣，不可能是你吃的。'],
        ['pepper', '而且地上那排腳印，比你的還要大。'],
        ['daifuku', '比我還大？……真好。'],
      ] },
      { foe: 'mochi', before: [
        ['daifuku', '麻糬，昨晚是你守夜。'],
        ['mochi', '對！而且我完全沒有睡著！'],
        ['daifuku', '你臉上有枕頭的印子。'],
        ['mochi', '這、這是戰鬥的痕跡！'],
      ], after: [
        ['mochi', '好啦，我睡著了。醒來時手裡抓著一撮灰色的毛。', 'sad'],
        ['daifuku', '所以你有抓到小偷，只是沒有醒。'],
      ] },
      { foe: 'flash', before: [
        ['daifuku', '閃電，停一下，我有事要問你。'],
        ['flash', '不能停，停下來會冷！'],
        ['daifuku', '那我站在跑道中間等你。'],
        ['flash', '欸欸欸，會撞到啊！'],
      ], after: [
        ['flash', '你也太重了吧……我好像撞到一面牆。', 'sad'],
        ['flash', '對了，那排大腳印，一路通到舊倉庫喔。'],
        ['daifuku', '謝謝。我慢慢走過去。'],
      ] },
      { foe: 'sesame', before: [
        HILL,
        ['daifuku', '好多瓜子。……我的肚子叫了。'],
        KING,
        ['daifuku', '這些是大家的，請還給我們。'],
        ['sesame', '想拿回去，就先打贏我！'],
      ], after: [
        LOST,
        ['daifuku', '你拿了這麼多，怎麼一顆都沒有吃？'],
        ['sesame', '一個人吃，不好吃。', 'sad'],
        ...TRUTH,
      ] },
    ],
    ending: [
      ['daifuku', '嗯，一個人吃不好吃。跟我們一起吃吧。', 'happy'],
      ['sesame', '可以嗎？我拿了你們的東西耶。'],
      ['daifuku', '可以。你坐我旁邊，比較暖。', 'happy'],
      [null, '那年冬天，餐桌旁邊多擠了一隻大倉鼠。'],
      [null, '從此，大福不再是最占位子的那一隻。'],
    ],
  },
  pepper: {
    opening: [
      NIGHT,
      ['pepper', '我的過冬大餐！菜單都已經寫好了！', 'sad'],
      ['pepper', '現在只剩下一道菜：空氣配開水。'],
      ['pepper', '沒有食材的廚師，是很可怕的！'],
    ],
    chapters: [
      { foe: 'daifuku', before: [
        ['pepper', '大福，嘴巴張開，讓我檢查。'],
        ['daifuku', '啊——'],
        ['pepper', '乾乾淨淨……你是不是已經吞下去了？'],
        ['daifuku', '你不相信我。那就來一場吧。'],
      ], after: [
        ['daifuku', '不是我。不過道場地上有一排大腳印。'],
        ['pepper', '這不就是你的嗎？'],
        ['daifuku', '我比過了，比我的還大一圈。'],
      ] },
      { foe: 'flash', before: [
        ['pepper', '閃電！昨晚你從廚房跑過去三次！'],
        ['flash', '是四次。有一次太快，你沒看到。'],
        ['pepper', '跑這麼多次，是在搬瓜子吧！'],
        ['flash', '我是在練習啦！不信來比一場！'],
      ], after: [
        ['flash', '我真的沒拿。不過水管裡卡了一撮灰色的毛。'],
        ['pepper', '灰色的毛……千萬別掉進我的湯裡。'],
      ] },
      { foe: 'mochi', before: [
        ['pepper', '麻糬，你守夜守到哪裡去了？'],
        ['mochi', '守到……夢裡去了。'],
        ['pepper', '我的食材啊啊啊！'],
        ['mochi', '對不起嘛！先把鍋鏟放下！'],
      ], after: [
        ['mochi', '我沿著大腳印找過了，一路通到舊倉庫！'],
        ['pepper', '做得好，晚餐分你兩份。……有食材的話。'],
      ] },
      { foe: 'sesame', before: [
        HILL,
        ['pepper', '我的食材！一顆都沒有少吧？'],
        KING,
        ['pepper', '管你什麼大王，沒有人可以動我的廚房！'],
        ['sesame', '想拿回去，就先打贏我！'],
      ], after: [
        LOST,
        ['pepper', '整個冬天只吃生瓜子，對身體不好喔。'],
        ['sesame', '我一顆都沒有吃。', 'sad'],
        ...TRUTH,
      ] },
    ],
    ending: [
      ['pepper', '想來就來啊，廚房的門又沒有鎖。', 'happy'],
      ['sesame', '那……我可以點菜嗎？'],
      ['pepper', '可以。不過你要先幫忙洗碗。', 'happy'],
      [null, '那年冬天，過冬大餐多了一副碗筷。'],
      [null, '碗洗得很乾淨。盤子破了三個。'],
    ],
  },
}
