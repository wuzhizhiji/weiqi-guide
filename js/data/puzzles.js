// 20 Tiered Tsumego & Tesuji Puzzles (9x9, 4 tiers x 5 puzzles)
import { BLACK, WHITE } from '../engine/board.js';

export const PUZZLE_TIERS = [
  { id: 'capture', title: '入门吃子', desc: '1~2 手门吃、双吃、抱吃与接不归' },
  { id: 'tesuji', title: '基础手筋', desc: '征子、枷吃、扑与倒扑经典手筋' },
  { id: 'life_death', title: '做活破眼', desc: '直三、丁四、刀把五与破假眼' },
  { id: 'combat', title: '实战综合', desc: '对杀紧气、打劫杀棋、金鸡独立与角部死活' }
];

export const PUZZLES = [
  // ==================== TIER 1: CAPTURE (入门吃子 x5) ====================
  {
    id: 'p01_gate_capture',
    tier: 'capture',
    title: '1-1 门吃（关门打狗）',
    goal: '黑先，把白一子往己方阵地方向叫吃并稳稳提掉。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[0, 3], [1, 2], [2, 2], [2, 4], [3, 2], [3, 4], [4, 3]],
      white: [[1, 3]]
    },
    hint: '白棋 D8 只有两口气（E8 和 D7）。观察哪一侧已经布好黑棋口袋？别把白子往空旷的右边赶！',
    explanation: '黑棋先从右侧 E8 叫吃，迫使白棋唯一逃路往下方 D7 钻，正好一头撞进黑棋事先张开的口袋，随即 D6 一扑提净。',
    tree: {
      '4,4': {
        status: 'mistake',
        comment: '再看看位置，E5 离白子 D8 太远啦，白子有充足时间向右侧空地逃走。'
      },
      '1,4': {
        status: 'continue',
        reply: [2, 3],
        comment: '叫吃方向精准！白棋被迫向下方 D7 逃走，现在只剩最后一口气 D6，快关门收网！',
        next: {
          '3,3': {
            status: 'solved',
            comment: '关门提吃成功！门吃的关键是把对手赶向自己事先布好重兵的方向。'
          }
        }
      },
      '2,3': {
        status: 'mistake',
        comment: '从下面 D7 打吃反而把白棋赶向宽阔的右侧 E8，黑棋留不住它！'
      }
    },
    defaultWrong: '白棋 D8 只有 E8 和 D7 两口气，试着从外侧（E8）把它往己方口袋里赶！'
  },
  {
    id: 'p02_double_atari',
    tier: 'capture',
    title: '1-2 双吃收获',
    goal: '黑先，一手同时打吃两块白棋，至少吃掉其中一块。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[5, 2], [6, 3], [5, 6], [6, 5]],
      white: [[5, 3], [5, 5]]
    },
    hint: 'D4 和 F4 两颗白子各自都只剩 2 口气，且共用着正中间的 E4 交叉点。',
    explanation: '黑棋落在中间 E4，同时把 D4 和 F4 都逼成只剩 1 口气，白棋顾头不顾尾，必丢其一。',
    tree: {
      '5,4': {
        status: 'continue',
        reply: [4, 3],
        comment: '漂亮的双吃！白棋抢救左侧长出 D5，现在请你把右边这颗 1 气白子提掉！',
        next: {
          '4,5': {
            status: 'solved',
            comment: '提子成功！双吃是实战中最常见、最有效的吃子战术。'
          }
        }
      }
    },
    defaultWrong: '找一找能同时挨着 D4 和 F4 两颗白子的交叉点。'
  },
  {
    id: 'p03_edge_hug',
    tier: 'capture',
    title: '1-3 抱吃逼边',
    goal: '黑先，把白一子逼向第一线边路后净吃。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[1, 4], [2, 5], [0, 6], [0, 3], [1, 3]],
      white: [[1, 5]]
    },
    hint: '记住「一线气最少」！别从第一线挡，要从二线外侧 G8（F8 右侧）把白子逼到第一线上。',
    explanation: '「高者挂之，低者逼之」，从二线 G8 抱吃，白棋被迫走第一线 F9，此时气数尽失，黑棋 E9 一紧全提。',
    tree: {
      '1,6': {
        status: 'continue',
        reply: [0, 5],
        comment: '白棋被迫逃到第一线 F9，只剩最后一口气 E9，收网提吃！',
        next: {
          '0,4': {
            status: 'solved',
            comment: '干净利落！棋盘边缘第一线天然没有退路，吃子总是优先把敌子往边线赶。'
          }
        }
      },
      '0,5': {
        status: 'mistake',
        comment: '从第一线 F9 打吃等于帮白棋开路，白棋往二线 G8 一冲就海阔天空了。'
      }
    },
    defaultWrong: '从二线外侧 G8 叫吃，把白子往第一线边路上压！'
  },
  {
    id: 'p04_corner_snapback',
    tier: 'capture',
    title: '1-4 边线倒扑',
    goal: '黑先，利用扑与倒扑的巧妙次序吃掉白棋全块。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[2, 7], [2, 8], [3, 6], [4, 6], [5, 6], [6, 6], [7, 7], [7, 8]],
      white: [[3, 8], [3, 7], [4, 7], [5, 7], [6, 7], [6, 8]]
    },
    hint: '白棋六子仅剩右侧边线两口气（J5 和 J4）。直接往口袋里扑进去试试！',
    explanation: '黑棋先往虎口扑入，若白棋贪吃提掉这一子，自身整块反只剩 1 口气，黑棋再在同一位置立刻反提全部白子！',
    tree: {
      '4,8': {
        status: 'continue',
        reply: [5, 8],
        comment: '白棋提掉了你的扑子，但现在整块七子只剩 J5 这唯一一口气！立即反扑！',
        next: {
          '4,8': {
            status: 'solved',
            comment: '一网打尽！由于吃掉的是整块白子而非单子，不受打劫限制，可以直接反提！'
          }
        }
      },
      '5,8': {
        status: 'continue',
        reply: [4, 8],
        comment: '白棋提掉了你的扑子，但现在整块七子只剩 J4 这唯一一口气！立即反扑！',
        next: {
          '5,8': {
            status: 'solved',
            comment: '漂亮倒扑！一口气提光全部白棋。'
          }
        }
      }
    },
    defaultWrong: '白棋仅剩边线两口空位（J5、J4），往里面直接扑入叫吃！'
  },
  {
    id: 'p05_connect_and_die',
    tier: 'capture',
    title: '1-5 接不归',
    goal: '黑先，叫吃白棋一子，让它连不回去（就算强行连接也会被全吃）。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[4, 3], [5, 4], [3, 3], [3, 5], [5, 5], [5, 6], [4, 7], [2, 6], [3, 7]],
      white: [[4, 4], [4, 6]]
    },
    hint: '白棋 E5 若能连到 G5 就会气长很多。如果黑棋先从上面 E6 打吃 E5，看看白棋粘上 F5 后整块还剩几口气？',
    explanation: '黑棋先 E6 叫吃 E5；白棋若在 F5 连接，三子连成一块却只剩 G6 唯一一口气，黑棋 G6 直接全部提走，这就是著名的「接不归」。',
    tree: {
      '3,4': {
        status: 'continue',
        reply: [4, 5],
        comment: '白棋强行在 F5 连回，但整块只剩 G6 最后一口气！快在 G6 提吃！',
        next: {
          '3,6': {
            status: 'solved',
            comment: '接不归成立！三颗白子同时被提光。'
          }
        }
      },
      '4,5': {
        status: 'mistake',
        comment: '如果直接下在 F5 分断，虽然也能打吃，但棋盘上往往会有其它变化——本题考的是从 E6 叫吃迫使对方「接不归」的正解次序。'
      }
    },
    defaultWrong: '试试从 E5 上方的 E6 叫吃，再看看白棋粘上后会发生什么！'
  },

  // ==================== TIER 2: TESUJI (基础手筋 x5) ====================
  {
    id: 'p06_ladder_tesuji',
    tier: 'tesuji',
    title: '2-1 扭羊头与引征',
    goal: '黑先，看清盘上白子接应与黑子伏兵的位置，选对方向连续征吃白二子。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[3, 4], [3, 5], [4, 3], [5, 4], [7, 7]],
      white: [[4, 4], [4, 5], [1, 6]]
    },
    hint: '白棋上方 G8 有同伙接应（破征子），而右下方 H2 站着黑棋伏兵！要把白棋赶往右下方！',
    explanation: '先下 G5 把白棋压向下方 F4，白棋每跑一步都只有 2 口气，最终一路撞上黑棋 H2 伏兵被征死。',
    tree: {
      '4,6': {
        status: 'continue',
        reply: [5, 5],
        comment: '方向完美！白棋被迫往 F4 逃窜，现在继续紧气保持只有 2 口气（G4 或 F3）！',
        next: {
          '5,6': {
            status: 'solved',
            comment: '征子成功！白棋一路被赶进 H2 黑兵阵中无路可逃。'
          },
          '6,5': {
            status: 'solved',
            comment: '征子成功！黑棋 F3 拦住，白棋只能往右下方黑兵怀里跑。'
          }
        }
      },
      '5,5': {
        status: 'mistake',
        comment: '糟糕！从下方 F4 拦住，白棋冲向 G5 后反而变成 3 口气，并直奔上方白子接应而去！'
      }
    },
    defaultWrong: '观察 G5 和 F4 两个选点，选能把白棋赶向右下方 H2 黑子方向的那一手！'
  },
  {
    id: 'p07_net_tesuji',
    tier: 'tesuji',
    title: '2-2 小飞枷吃',
    goal: '黑先，用一招优雅的「虚罩」把中间的白一子完全封死。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[2, 3], [3, 2], [2, 4], [4, 2], [3, 5], [5, 3]],
      white: [[3, 3]]
    },
    hint: '白棋 D6 还有 E6 和 D5 两条逃路。不要直接贴上去打吃，斜跨一步在 E5 罩住它！',
    explanation: '黑棋 E5 虚罩后，白棋无论冲 D5 还是冲 E6，黑棋都在另一侧挡下直接提吃，这就是「枷吃」。',
    tree: {
      '4,4': {
        status: 'continue',
        reply: [4, 3],
        comment: '白棋试图从 D5 突围！现在从另一侧 E6 一挡，看看发生什么？',
        next: {
          '3,4': {
            status: 'solved',
            comment: '全部提吃！黑棋周围严密配合，一招枷吃让白棋毫无还手之力。'
          }
        }
      },
      '4,3': {
        status: 'mistake',
        comment: '直接从 D5 贴身打吃，白棋向右冲出 E6 就会连同逃脱了！试试隔一格虚罩 E5。'
      },
      '3,4': {
        status: 'mistake',
        comment: '直接从 E6 贴身打吃，白棋向下冲出 D5 就跑掉了！试试斜向虚罩 E5。'
      }
    },
    defaultWrong: '不要贴身打吃白子，在白子右下方一格（E5）凌空罩住它！'
  },
  {
    id: 'p08_snapback_center',
    tier: 'tesuji',
    title: '2-3 虎口倒扑',
    goal: '黑先，送一子入虎口再反杀角部白全块。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[0, 0], [1, 0], [2, 1], [2, 2], [2, 3], [2, 4], [1, 5], [0, 5]],
      white: [[0, 1], [1, 1], [1, 2], [1, 3], [1, 4], [0, 4]]
    },
    hint: '白棋四子被黑棋合围，只剩最顶端的 C9 与 D9 两口气，从任意一处直接扑入！',
    explanation: '黑棋扑入 C9 后，白棋只剩 D9 一气；即便白棋提吃黑子，整块五子仍只剩一气，立即被黑棋倒扑提光。',
    tree: {
      '0,2': {
        status: 'continue',
        reply: [0, 3],
        comment: '白棋提吃你的扑子了，但现在整块只剩 C9 一口气！立即反扑！',
        next: {
          '0,2': {
            status: 'solved',
            comment: '倒扑漂亮！一次性提吃 5 颗白子！'
          }
        }
      },
      '0,3': {
        status: 'continue',
        reply: [0, 2],
        comment: '白棋提吃你的扑子了，但现在整块只剩 D9 一口气！立即反扑！',
        next: {
          '0,3': {
            status: 'solved',
            comment: '倒扑漂亮！一次性提吃 5 颗白子！'
          }
        }
      }
    },
    defaultWrong: '把子送进白棋最上方的两口空位（C9 或 D9），即可制造倒扑！'
  },
  {
    id: 'p09_under_the_stone_atari',
    tier: 'tesuji',
    title: '2-4 扑吃破防（紧气绝招）',
    goal: '黑先，利用扑的手筋迫使白棋自紧一气，从而破掉对方角上的眼位。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 3], [0, 3]],
      white: [[0, 1], [1, 1], [1, 2]]
    },
    hint: '角上白棋看似有 C9 一只空位，如果黑棋直接在 C9 下子会发生什么？',
    explanation: '白棋只剩 C9 唯一一口气？等等：C9 紧邻 B9 与 C8，正是白三子仅存的气门，黑棋落子 C9 直接提掉白三子！',
    tree: {
      '0,2': {
        status: 'solved',
        comment: '直接提光白三子！实战中紧盯对方被外围围死的角棋最后一口气，往往一击破空。'
      }
    },
    defaultWrong: '黑棋外围早已严密合围，白三子仅剩最后一口气 C9，点那里直接全提！'
  },
  {
    id: 'p10_squeeze_double_cut',
    tier: 'tesuji',
    title: '2-5 跨断双打',
    goal: '黑先，在白棋薄弱的「小尖」斜线中间跨断，同时威慑两边。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[3, 2], [4, 2], [5, 3], [5, 5], [2, 4]],
      white: [[3, 3], [4, 4], [3, 5]]
    },
    hint: '白棋 D6 和 E5、F6 靠得很散，中间 D5 点正好挨着 D6 和 E5！注意下在 D5 会发生什么？',
    explanation: '黑棋 D5 一手同时叫吃 D6 和切断 E5（且与左边 C5 黑墙呼应），白棋无法两全。',
    tree: {
      '4,3': {
        status: 'continue',
        reply: [2, 3],
        comment: '白棋 D6 只剩一气被迫逃向 D7，但右边 E5 和 F6 依然薄弱！继续从 E6 切断还是直接吃？看准 E6 点！',
        next: {
          '3,4': {
            status: 'solved',
            comment: '跨断漂亮！白棋左右彻底分裂，D6 与右边各自受攻。'
          }
        }
      }
    },
    defaultWrong: '试着落子在黑棋 C5 右侧的 D5，既连回己方阵地又直接叫吃 D6！'
  },

  // ==================== TIER 3: LIFE & DEATH (做活破眼 x5) ====================
  {
    id: 'p11_straight_three_live',
    tier: 'life_death',
    title: '3-1 直三做活',
    goal: '黑先，角上被白棋层层围死，占领要点做活两只真眼！',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[0, 3], [1, 0], [1, 1], [1, 2], [1, 3]],
      white: [[0, 4], [1, 4], [2, 0], [2, 1], [2, 2], [2, 3]]
    },
    hint: '上方三个横排空点（A9、B9、C9）构成「直三」，「直三要点在中央」！',
    explanation: '黑棋占领正中的 B9 后，两侧的 A9 与 C9 便成了两只永远填不死的真眼。',
    tree: {
      '0,1': {
        status: 'solved',
        comment: '「直三点中即活」！黑棋拥有 A9 与 C9 两只真眼，净活。'
      },
      '0,0': {
        status: 'mistake',
        comment: '下在 A9 只剩里面 B9-C9 两个连空（算 1 只大眼），被白棋点在 B9 就全死了！'
      },
      '0,2': {
        status: 'mistake',
        comment: '下在 C9，左边 A9-B9 连成一气只算 1 只眼，无法做出两眼！'
      }
    },
    defaultWrong: '三个连续空点的中央 B9 是做活的唯一要点！'
  },
  {
    id: 'p12_bent_three_kill',
    tier: 'life_death',
    title: '3-2 曲三点杀',
    goal: '黑先，趁白棋还没补棋，直击右上角「曲三」的中心要点杀棋！',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[0, 5], [1, 5], [2, 5], [3, 6], [3, 7], [3, 8]],
      white: [[0, 6], [0, 7], [1, 6], [2, 6], [2, 7], [2, 8]]
    },
    hint: '白棋角内的三个空点 J9、H8、J8 拐了个弯（曲三）。哪个点是「曲三」的中心拐角？',
    explanation: '黑棋下在弯角中心 J8，白棋即使在 J9 提吃，也只剩 H8-J8 两格连空（直二只算一只眼），无法活棋。',
    tree: {
      '1,8': {
        status: 'solved',
        comment: '正中要害！点中曲三中心 J8 后，白棋只剩一只假眼/小眼，净死！'
      },
      '1,7': {
        status: 'mistake',
        comment: '若黑棋点在 H8，白棋下在 J8 立刻分出 J9 与 H8 两只独立真眼做活！'
      },
      '0,8': {
        status: 'mistake',
        comment: '若黑棋点在 J9，白棋走 J8 立刻做成两只真眼活棋！'
      }
    },
    defaultWrong: '记住口诀：「敌之要点即我之要点」——找曲三（J9-J8-H8）最中间的拐点 J8！'
  },
  {
    id: 'p13_t_four_live',
    tier: 'life_death',
    title: '3-3 丁四做活',
    goal: '黑先，把角内像「T」字形的四个空点分成两只以上的真眼做活。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [2, 3], [1, 3], [0, 4], [1, 4], [2, 4]],
      white: [[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [2, 5], [1, 5], [0, 5]]
    },
    hint: '里面的四格空位呈「T」字形（B9、C9、D9、C8），哪一个交叉点刚好卡在 T 字的丁字路口正中央？',
    explanation: '下在丁字路口正中央 C9，瞬间把空间割成 B9、D9、C8 三只独立的真眼，绝对净活！',
    tree: {
      '0,2': {
        status: 'solved',
        comment: '一子生三眼！丁字形中心 C9 是攻防双方必争的死活急所。'
      },
      '1,2': {
        status: 'mistake',
        comment: '若走 C8，上面变成直三，白棋往 C9 一点黑棋就死了！'
      },
      '0,1': {
        status: 'mistake',
        comment: '若走 B9，右边变成曲三，白棋点中 C9 黑棋就活不了！'
      }
    },
    defaultWrong: '占领 T 字路口正中心的 C9，就能一下子做出三只独立真眼！'
  },
  {
    id: 'p14_bulky_five_kill',
    tier: 'life_death',
    title: '3-4 刀把五点杀',
    goal: '黑先，白棋围出五目空间（刀把五），抢占其中心要害使其只剩一只眼。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[0, 3], [1, 4], [2, 5], [3, 4], [4, 0], [4, 1], [4, 2], [4, 3], [3, 0]],
      white: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0], [3, 1], [3, 2], [3, 3], [2, 4], [1, 3]]
    },
    hint: '白棋里面的五格空位是「2×2 方形 + 1 个把手（D7）」。要破坏两眼，黑棋应该点在连接把手的 C7 位置！',
    explanation: '「刀把五」的唯一死活要点就在把手与正方形交界的中心交叉点 C7。点中之后白棋再也分不出两眼。',
    tree: {
      '2,2': {
        status: 'solved',
        comment: '精准破眼！点在刀把五的中心要点 C7，白棋大块只剩聚四空间，无眼净死！'
      },
      '1,2': {
        status: 'mistake',
        comment: '若点在 C8，白棋下在 C7 就把左边的 B8/B7 与右边的 D7 彻底隔成两只真眼做活了！'
      }
    },
    defaultWrong: '口诀「刀把五，中心堵」：下在 2×2 方块与把手相连的交界点 C7！'
  },
  {
    id: 'p15_break_false_eye',
    tier: 'life_death',
    title: '3-5 破掉假眼杀全块',
    goal: '黑先，破坏下边白棋看似已经成形的第二只眼，令其全盘仅剩 A1 一眼而死。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 5], [8, 5]],
      white: [[8, 0], [7, 0], [7, 1], [7, 2], [8, 2], [7, 3], [8, 4]]
    },
    hint: '白棋左边 B1 是铁打的真眼，但右边 D1 这只眼的右上斜角 E2 还没守住！直接打吃 F1（其实是 E2 点入）！',
    explanation: '黑棋 E2 叫吃 F1 一子，迫使白棋必须在 D1 填掉自己宝贵的眼位（否则被提），D1 彻底变成假眼！',
    tree: {
      '7,4': {
        status: 'solved',
        comment: '精彩破眼！黑棋 E2 一打吃，白棋不得不在 D1 粘上（或放弃 F1），D1 眼位烟消云散，整块白棋只剩 B1 一眼！'
      }
    },
    defaultWrong: '检查白棋右边眼位 D1 的斜角 E2——黑棋下在 E2 叫吃 F1，即可把 D1 变成假眼！'
  },

  // ==================== TIER 4: COMBAT (实战综合 x5) ====================
  {
    id: 'p16_semeai_race',
    tier: 'combat',
    title: '4-1 对杀紧外气',
    goal: '黑先，双方角上各自纠缠紧逼！选对紧外气的次序，在对杀中快一气胜出。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[0, 0], [0, 1], [1, 1], [0, 3], [1, 4], [2, 3], [3, 2], [3, 1], [3, 0]],
      white: [[1, 2], [2, 2], [2, 1], [2, 0]]
    },
    hint: '黑棋角部三子有 A8 和 C9 两口气；白棋四子除了这两口公气，外面还有一口外气 D8。千万别先自己去填公气 A8 或 C9！',
    explanation: '「对杀先紧外气」！黑棋先下 D8 消去白棋唯一的外气，此时白棋无论从 A8 还是 C9 紧气，都会让自己和黑棋同陷一气，黑棋顺势提走白棋全部五子！',
    tree: {
      '1,3': {
        status: 'continue',
        reply: [1, 0],
        comment: '紧外气太稳了！白棋下 A8 试图反叫吃你，但此时白棋自己也只剩最后 1 气 C9，快提吃白棋整块！',
        next: {
          '0,2': {
            status: 'solved',
            comment: '对杀大捷！紧外气不自紧公气，是对杀中最重要的铁律。'
          }
        }
      },
      '0,2': {
        status: 'mistake',
        comment: '若先走公气 C9，黑棋自己反变成只剩 A8 一口气，白棋下在 A8 就反把黑棋全提掉了！'
      },
      '1,0': {
        status: 'mistake',
        comment: '若先走公气 A8，黑棋自己立刻变成只剩 C9 一口气，白棋走 C9 就把黑棋全提掉了！'
      }
    },
    defaultWrong: '先看清白棋唯一的外气 D8：先紧外气 D8，别自己去填公气 A8 或 C9！'
  },
  {
    id: 'p17_bent_four_corner',
    tier: 'combat',
    title: '4-2 角部方四点杀',
    goal: '黑先，趁白棋角上四目聚成正方形（方四），看准形心破坏两眼。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[5, 7], [5, 8], [6, 6], [7, 5], [8, 5]],
      white: [[6, 7], [6, 8], [7, 6], [8, 6]]
    },
    hint: '右下角 2×2 的四格空白（H2、J2、H1、J1）叫「方四」，方四本身无眼，黑棋只要点在远离角底的斜角或内侧即可！试着点在 H2！',
    explanation: '方四形状极其局促，黑棋点在 H2 后白棋只能提吃后形成三目，无法做出两只真眼。',
    tree: {
      '7,7': {
        status: 'solved',
        comment: '一击制胜！右下角方四被点中 H2 要津，白棋无论怎么应对都只剩一只眼（直三）。'
      }
    },
    defaultWrong: '右下角 2×2 方块内侧的 H2 是破眼要点，试着点进去！'
  },
  {
    id: 'p18_connect_under_pressure',
    tier: 'combat',
    title: '4-3 急所双顾：补断兼打吃',
    goal: '黑先，边角纠缠中找出既能连回自己断点、又能反过来叫吃白子的关键一手！',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[2, 4], [4, 4], [3, 6], [4, 6]],
      white: [[3, 3], [2, 5], [4, 5], [3, 7]]
    },
    hint: '黑棋 E7 和 E5 中间空着 E6；而白棋 F7 和 F5 如果被黑棋抢占中间的 F6 会怎样？看清 E6 还是 F6 才是决定胜负的一手！',
    explanation: '黑棋抢占 E6 不仅把自己 E7 与 E5 连成稳固大龙，还把白棋 D6 隔离在外，并顺势瞄准 F6 穿断白棋两子！',
    tree: {
      '3,4': {
        status: 'continue',
        reply: [3, 5],
        comment: 'E6 连成铁板！白棋无奈在 F6 补一手联络，现在请你从上方或下方顺势压迫或点在 D5 切断 D6 与 F5 的余味？不对——白棋 D6 现在孤零零一个，黑棋在 D5 一靠直接围攻它！',
        next: {
          '4,3': {
            status: 'solved',
            comment: '攻守兼备！先稳自己断点再围攻对方孤子，实战节奏拿捏得恰到好处。'
          }
        }
      }
    },
    defaultWrong: '先把自己的断点 E6 稳稳连成一片（连接 E7 和 E5），立于不败之地！'
  },
  {
    id: 'p19_edge_ko_kill',
    tier: 'combat',
    title: '4-4 边线打劫杀棋',
    goal: '黑先，白棋在边线看似有两眼，其实左侧存在致命的打劫破绽！找出破眼开劫一手。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [7, 6], [8, 6], [7, 0], [8, 0]],
      white: [[7, 2], [7, 3], [7, 4], [7, 5], [8, 1], [8, 3], [8, 5]]
    },
    hint: '观察白棋底线的三处空点：B2、C1、E1。白棋右下 E1 是真眼，但左边 B1（C1 左边）只靠着 B2 空位保护！黑棋从 B2 扑入可打吃 B1 一子开劫！',
    explanation: '黑棋落子 B2，直接打吃 B1 白子并破坏 C1 眼位！若白棋在 C1 粘，黑棋提掉 B1；若白棋不粘，黑棋提 C1 还是 B1 破眼，成功制造劫杀。',
    tree: {
      '7,1': {
        status: 'solved',
        comment: '妙手破眼！黑棋 B2 一扑同时瞄着 B1 和 C1，原本看似两眼的白棋瞬间陷入生死危机！'
      }
    },
    defaultWrong: '检查白棋左侧的 B1 单子和 C1 眼位——黑棋下在 B2 扑入即可同时威胁两者！'
  },
  {
    id: 'p20_double_tiger_tesuji',
    tier: 'combat',
    title: '4-5 双虎口攻防：破眼绝杀',
    goal: '黑先，最后一道实战压轴题！面对白棋角部复杂棋形，用连续紧凑手筋夺去白棋第二只眼。',
    boardSize: 9,
    playerColor: BLACK,
    setup: {
      black: [[3, 5], [3, 6], [3, 7], [3, 8], [2, 5], [1, 5], [0, 5]],
      white: [[2, 6], [2, 7], [2, 8], [1, 6], [0, 6]]
    },
    hint: '白棋角里有 H9、J9、H8、J8 四个空点（又是方四！），抢占远离角底的中心急所 H8！',
    explanation: '黑棋直入 H8 要津后，再根据白棋阻挡方向收紧气门，白棋角内空间不足以做出两只独立真眼，大龙被杀！',
    tree: {
      '1,7': {
        status: 'continue',
        reply: [0, 7],
        comment: '好棋！白棋在 H9 挡住试图做眼，现在继续点进 J8（或 J9）彻底破掉角上眼位！',
        next: {
          '1,8': {
            status: 'solved',
            comment: '通关全套 20 题！黑棋点中 H8 再走 J8，白棋角里彻底只剩聚形假眼，大龙阵亡！'
          },
          '0,8': {
            status: 'solved',
            comment: '通关全套 20 题！点 J9 破掉角眼同样彻底杀棋！'
          }
        }
      },
      '1,8': {
        status: 'mistake',
        comment: '直接走边线 J8 容易被白棋抢占 H8 反做两眼，先点在更靠内的中心点 H8！'
      }
    },
    defaultWrong: '角内 H9-J9-H8-J8 是方四，先抢占最靠内的要点 H8！'
  }
];
