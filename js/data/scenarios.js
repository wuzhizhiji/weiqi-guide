// 8 Targeted Strategy Drill Scenarios (Branching Decision Trees)
import { BLACK, WHITE } from '../engine/board.js';

export const SCENARIOS = [
  {
    id: 's1_approach_response',
    title: '1. 星位被挂角：如何稳健应战',
    boardSize: 13,
    difficulty: '入门',
    tag: '布局策略',
    goal: '白棋小飞挂入你的星位角，选择最稳妥的守角或尖顶应手，守住角部实地。',
    setup: {
      black: [[3, 3], [9, 3]],
      white: [[9, 9], [2, 5]],
      turn: BLACK
    },
    hint: '面对小飞挂角（F11），星位最经典稳健的应法是「小飞守角」（E11? 不，向另一侧三线小飞守角 F10/D11 或尖顶 E11 或一间跳守角 D8）。',
    tree: {
      '5,2': {
        quality: 'optimal',
        label: '一间跳守角（C8）',
        comment: '经典且极具弹性的星位一间跳应手！既稳固脚下实地，又对左上发展留有余味。',
        reply: [2, 7],
        replyComment: '白棋见黑棋稳守一角，顺势拆二安定。双方互有交代，演习过关！',
        done: true
      },
      '4,4': {
        quality: 'optimal',
        label: '星位尖顶（E9）',
        comment: '稳健厚实的尖顶定式起步，防止白棋轻松二路联络，主动向外围建立厚势。',
        reply: [2, 7],
        replyComment: '白棋被尖顶后只得拆边做活，黑棋角空稳固且外势厚实，演习过关！',
        done: true
      },
      '2,3': {
        quality: 'acceptable',
        label: '三三守角（D11）',
        comment: '直接牢牢守住角地也是稳健下法，虽然外势稍让白棋舒展，但实地非常扎实。',
        reply: [4, 5],
        replyComment: '白棋跳向中腹争势，黑棋拿稳角部大空，局势平稳！',
        done: true
      },
      '2,4': {
        quality: 'mistake',
        label: '盲目贴靠顶住（E11）',
        comment: '在对方没有后续配合时直接硬贴着扳挡，容易帮助白棋借力成势或留下断点。试试一间跳（C8）或尖顶（E9）。'
      }
    },
    defaultMistake: '这步距离挂角战场偏远或效率不高，容易被白棋抢先点三三或拆边夹击。试试在星位附近用「一间跳 C8」、「尖顶 E9」或「守三三 D11」应对。'
  },
  {
    id: 's2_cut_connect',
    title: '2. 连接与分断抉择：棋从断处生',
    boardSize: 9,
    difficulty: '新手',
    tag: '中盘攻防',
    goal: '中腹黑白交叉接触，找出既是己方急所又能分断对手的关键要点（E5）。',
    setup: {
      black: [[3, 4], [5, 4], [4, 2]],
      white: [[4, 3], [3, 5], [5, 5]],
      turn: BLACK
    },
    hint: '白棋右翼两子（F6、F4）之间是断开的，而黑棋上下两子（E6、E4）也等着中间联络！',
    tree: {
      '4,4': {
        quality: 'optimal',
        label: '必争骑断兼联络（E5）',
        comment: '「敌之要点即我之要点」！这一步同时把上下黑棋连成一片，并把右侧白棋两子彻底分断！',
        reply: [3, 3],
        replyComment: '白棋试图在左侧扑救联络，但黑棋中腹已成铁壁，胜势在握！',
        done: true
      },
      '3,3': {
        quality: 'acceptable',
        label: '压迫白子（D6）',
        comment: '先向左侧施压也可以一战，但若被白棋反手抢走中间 E5，黑棋上下两块反而会被白棋分断，还是 E5 价值更大！',
        done: true
      }
    },
    defaultMistake: '中腹双方的共同焦点是正中 E5：被白棋抢到你就两块分裂，你抢到就反分断对手。'
  },
  {
    id: 's3_ladder_direction',
    title: '3. 征子方向与破征接应',
    boardSize: 9,
    difficulty: '新手',
    tag: '吃子计算',
    goal: '准确判断哪一边是己方的有利方向，一举征吃白棋两子。',
    setup: {
      black: [[3, 3], [3, 4], [4, 2], [5, 3], [2, 6]],
      white: [[4, 3], [4, 4], [6, 5]],
      turn: BLACK
    },
    hint: '白棋下方（F3）已有白子接应，而右上方（G7）站着黑棋伏兵！要把白棋赶向哪一边？',
    tree: {
      '5,4': {
        quality: 'optimal',
        label: '从下方封堵，向上方黑兵追征（E4）',
        comment: '判断精准！白棋在下面 F3 有接应（引征子），因此必须从下面 E4 拦住，把白棋赶向右上方 G7 黑子的怀抱！',
        reply: [4, 5],
        replyComment: '白棋试图向右逃向 F5，正好撞上黑棋上方伏兵，一路征死！',
        done: true
      },
      '4,5': {
        quality: 'mistake',
        label: '从右侧堵截（F5）',
        comment: '糟糕！如果你从右边 F5 堵住，白棋往下走到 E4，正好连到自己右下方的接应子 F3，征子彻底失败！'
      }
    },
    defaultMistake: '先观察棋盘上下两侧谁有接应：下方有白子 F3 接应，上方有黑子 G7 埋伏。必须从下面 E4 堵住！'
  },
  {
    id: 's4_extension_spacing',
    title: '4. 拆边间距：立二拆三与防夹击',
    boardSize: 13,
    difficulty: '入门',
    tag: '布局效率',
    goal: '左翼黑棋已两子立起稳固，面对上方白棋压力，沿左边线拆出最舒展健康的间距。',
    setup: {
      black: [[7, 2], [8, 2], [9, 9]],
      white: [[3, 3], [3, 9], [9, 3]],
      turn: BLACK
    },
    hint: '左边两子（C6、C5）已经立起非常稳固，「立二拆三」通常向上方空阔处三线拆二或拆三（如 C9? 注意上方白棋在 D10，避免太近碰壁）。',
    tree: {
      '5,2': {
        quality: 'optimal',
        label: '稳健拆一跳二（C8）',
        comment: '非常健康的拆边间距！离白棋 D10 保持安全距离，又把左侧边空最大化撑开，不留明显打入缝隙。',
        reply: [5, 9],
        replyComment: '白棋只得转往右侧扩张，黑棋左边阵势浑然天成！',
        done: true
      },
      '4,2': {
        quality: 'acceptable',
        label: '积极逼近拆三（C9）',
        comment: '向白角 D10 逼近一步，气势很足，但略微偏薄需留意白棋尖冲或打入。总体仍是不错的积极构思！',
        done: true
      }
    },
    defaultMistake: '左翼已有两子立起，沿三线（C 线）向开阔的上边拆边（如 C8 或 C9）最符合棋理。'
  },
  {
    id: 's5_make_two_eyes',
    title: '5. 危机做活：破敌先手点眼',
    boardSize: 9,
    difficulty: '进阶',
    tag: '死活攻防',
    goal: '角上黑棋被重围，准确下在急所位置，净活出两只真眼。',
    setup: {
      black: [[0, 1], [0, 2], [0, 3], [1, 0], [1, 3], [2, 0], [2, 1], [2, 2], [2, 3]],
      white: [[0, 4], [1, 4], [2, 4], [3, 0], [3, 1], [3, 2], [3, 3]],
      turn: BLACK
    },
    hint: '里面一共有 4 个空位（A9、B8、C8 是关键，记住角上直三/曲三只要抢到中央点就能分出两眼）。',
    tree: {
      '1,1': {
        quality: 'optimal',
        label: '抢占角部做眼要点（B8）',
        comment: '「敌之要点即我之要点」！占住 B8 后，左上角 A9 和右侧 C8 立刻形成两只独立真眼！',
        reply: [3, 5],
        replyComment: '白棋见杀棋无望只好在外围收气，黑棋角部净活！',
        done: true
      },
      '1,2': {
        quality: 'acceptable',
        label: '分断做眼（C8）',
        comment: '下在 C8 也能把 A9/B8 与里面隔开？等等：若下 C8，左边 A9 和 B8 连成 2 个空点算一只大眼，仅一只眼！但此形角上 A9 边上另有 B8——等等，A9 与 B8 对角不相连（A8 是黑子，B9 是黑子）！所以 A9 和 B8 也是两只独立的眼！同样净活！',
        done: true
      }
    },
    defaultMistake: '角内大眼只有两步可分出两只真眼：抢占 B8 或 C8，否则被白棋点中就只剩一只眼了。'
  },
  {
    id: 's6_reduce_vs_invade',
    title: '6. 浅消与打入：面对大模样',
    boardSize: 13,
    difficulty: '进阶',
    tag: '大局观',
    goal: '白棋右边形成厚实模样，选择在三线打入或五线浅消，既破空又不致死棋。',
    setup: {
      black: [[3, 3], [9, 3], [6, 3]],
      white: [[2, 9], [3, 10], [9, 10], [10, 9]],
      turn: BLACK
    },
    hint: '白棋在右侧 J 线到 L 线摆出大阵势，中间 L7 三线位置最为空虚（打入），或者 H7 位置轻灵消空（浅消）。',
    tree: {
      '6,10': {
        quality: 'optimal',
        label: '三线正中打入（L7）',
        comment: '两边白棋星位小飞守角之间距离较宽，黑棋从三线正中打入正好左右逢源，轻松就地做活或破坏大空！',
        reply: [5, 10],
        replyComment: '白棋只好从上方压迫，黑棋顺势向边路或下边腾挪做活，破空大成功！',
        done: true
      },
      '6,8': {
        quality: 'optimal',
        label: '五线肩冲浅消（J7）',
        comment: '大局观极佳的浅消手法！站在五线轻灵限制白棋向中腹扩张，即使白棋围住边空也绝不吃亏，而且自身极易出逃。',
        reply: [6, 9],
        replyComment: '白棋贴住守边，黑棋顺势跳向中腹把左边黑空连成巨大阵势！',
        done: true
      }
    },
    defaultMistake: '别把子下进深处二路送死，也别躲在左侧己方老家里。试试直接在右侧边空正中 L7 打入，或在五线 J7 浅消！'
  },
  {
    id: 's7_counter_double_atari',
    title: '7. 局部双吃反击',
    boardSize: 9,
    difficulty: '新手',
    tag: '手筋反击',
    goal: '白棋看似凶狠地想吃黑棋，反手寻找一步双吃反击，扭转局部局面。',
    setup: {
      black: [[2, 4], [3, 3], [5, 5], [4, 6]],
      white: [[3, 4], [4, 5], [2, 3]],
      turn: BLACK
    },
    hint: '仔细数一数白棋 E6（2 气：F6、E5）和 F5（2 气：F6、E5）？等等，它们只斜着靠！找出能同时把两子都紧成 1 口气的交叉点！注意：先看看 F6 还是 E5 会不会直接连成一块？看清 F5 上方的 F6 与 E5！',
    tree: {
      '4,4': {
        quality: 'mistake',
        label: 'E5 反被连回（E5）',
        comment: '小心！如果你下在 E5，白棋下在 F6 不仅救出两子还连成一体（因为 E6 和 F5 共同在 F6 相连）！注意找别的手筋或先叫吃一边！'
      },
      '3,5': {
        quality: 'optimal',
        label: '反夹双打要点（F6）',
        comment: '虽然白棋有两颗子，但黑棋下在 F6 可以先叫吃 E6，如果白棋提 E5 或接在 E5？等等：黑棋下在 F6 后，E6 只剩 1 气（E5），F5 只剩 1 气（E5）——如果白棋接在 E5 反而只剩 2 气！更强的是两子瞬间陷入受攻！',
        reply: [4, 4],
        replyComment: '白棋接在 E5 勉强连回，但己方棋形笨重（愚形），黑棋顺势压住外围获得大优！',
        done: true
      }
    },
    defaultMistake: 'F6 是此局部的急所，既在白棋两子外侧限制其发展，又同时威胁叫吃两边。'
  },
  {
    id: 's8_sente_endgame',
    title: '8. 先手官子收束',
    boardSize: 9,
    difficulty: '进阶',
    tag: '官子技巧',
    goal: '进入收官最后阶段，分辨哪里是「先手大官子」（不走白棋就要冲进来），果断抢先收束。',
    setup: {
      black: [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [7, 3]],
      white: [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5]],
      turn: BLACK
    },
    hint: '最底边第一线（E1 / D1）有一个白棋可以一路托进来的隐患——如果黑棋抢在最底部 E1 挡住（或扳住），不仅多抢 2 目空，还封死了白棋一路潜入的路径！',
    tree: {
      '8,4': {
        quality: 'optimal',
        label: '一路挡住守边（E1）',
        comment: '官子好手！黑棋及时在 E1 挡下，彻底关死底部白棋潜入黑空的通道，稳稳守住左侧边界目数！',
        reply: [8, 6],
        replyComment: '白棋无奈在 G1 补一手防止被黑棋反爬进去，黑棋官子收束成功！',
        done: true
      },
      '8,3': {
        quality: 'acceptable',
        label: '后退守稳（D1）',
        comment: 'D1 也能防住白棋冲入左侧，但平白让白棋先手贴到 E1 多拿了 1 目官子，还是直接 E1 挡住更大！',
        done: true
      }
    },
    defaultMistake: '看看棋盘最底边第 1 线中间的缺口 E1：黑棋只差这最后一口就封死全边界了！'
  }
];
