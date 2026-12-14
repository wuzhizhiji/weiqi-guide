// 12 Interactive Micro-Lessons (Zero-to-Intermediate Progression)
import { BLACK, WHITE } from '../engine/board.js';

export const LESSON_STAGES = [
  { id: 'basics', title: '一 · 核心玩法', subtitle: '9×9 零基础起步：气、提子、劫、眼位与胜负' },
  { id: 'tactics', title: '二 · 吃子手筋', subtitle: '9×9 战术组合：双吃、征子、枷吃与倒扑' },
  { id: 'opening', title: '三 · 布局策略', subtitle: '13×13 大局观念：金角银边、挂角与拆边' },
  { id: 'endgame', title: '四 · 中盘与官子', subtitle: '13×13 攻防收束：联络补断与先后手收官' }
];

export const LESSONS = [
  // ==================== STAGE 1: BASICS ====================
  {
    id: 'l01_liberties',
    stageId: 'basics',
    title: '1. 气与提子',
    boardSize: 9,
    summary: '理解棋子的生命线「气」，以及如何围住并提取对方无气的棋子。',
    steps: [
      {
        title: '棋子的「气」在哪里',
        text: '棋盘上紧挨着棋子上下左右的空交叉点，叫做这颗棋子的「气」（斜角不算气）。中腹一子有 4 口气，边上只有 3 口气，角上最少只有 2 口气。',
        black: [[4, 4], [0, 4], [0, 0]],
        white: [],
        turn: BLACK,
        highlights: [
          { row: 3, col: 4, text: '气', tone: 'jade' },
          { row: 5, col: 4, text: '气', tone: 'jade' },
          { row: 4, col: 3, text: '气', tone: 'jade' },
          { row: 4, col: 5, text: '气', tone: 'jade' },
          { row: 0, col: 1, text: '角2', tone: 'gold' },
          { row: 1, col: 0, text: '角2', tone: 'gold' },
          { row: 0, col: 3, text: '边3', tone: 'muted' },
          { row: 0, col: 5, text: '边3', tone: 'muted' },
          { row: 1, col: 4, text: '边3', tone: 'muted' }
        ],
        interactive: false
      },
      {
        title: '相连共享气 · 实战提子',
        text: '同色棋子上下左右相连后成为一块棋，共享所有气。对方若只剩最后 1 口气叫做「打吃」。现在白子仅剩下方 1 口气，请你落子提掉它！',
        black: [[3, 4], [4, 3], [4, 5]],
        white: [[4, 4]],
        turn: BLACK,
        highlights: [
          { row: 5, col: 4, text: '气', tone: 'danger' }
        ],
        interactive: true,
        expectedMoves: [[5, 4]],
        prompt: '请点击标「气」的位置，紧住白棋最后一口气并提子。',
        successMsg: '提子成功！当对方棋块的气归零时，立刻将其从棋盘取走。',
        failMsg: '白棋唯一剩下的气在正下方（E4 交叉点），点那里就能提掉它。'
      }
    ]
  },
  {
    id: 'l02_suicide_snapback',
    stageId: 'basics',
    title: '2. 禁入点与反提',
    boardSize: 9,
    summary: '弄清什么位置「不能下」（自杀禁手），以及唯一例外的「落子即提子」。',
    steps: [
      {
        title: '没有气的「禁入点」',
        text: '如果一子落下后，自己整块棋没有任何气，也没有提走对方任何棋子，这就叫「自杀（禁入点）」，规则不允许落子。图中标「禁」的点对白棋来说就是禁入点。',
        black: [[1, 2], [3, 2], [2, 1], [2, 3]],
        white: [],
        turn: WHITE,
        highlights: [
          { row: 2, col: 2, text: '禁', tone: 'danger' }
        ],
        interactive: false
      },
      {
        title: '例外：落子能提掉对方即可下',
        text: '白棋已在下方围出一个看似「禁入点」的空位（E4），但白棋正上方的 E5 一子只剩这最后 1 口气！黑棋下在 E4 可以立刻提走 E5，从而让自己获得 1 口气。',
        black: [[3, 4], [4, 3], [4, 5]],
        white: [[4, 4], [5, 3], [5, 5], [6, 4]],
        turn: BLACK,
        highlights: [
          { row: 5, col: 4, text: '提', tone: 'gold' }
        ],
        interactive: true,
        expectedMoves: [[5, 4]],
        prompt: '请黑棋落子于 E4（标「提」处），体验「先提子、后算气」。',
        successMsg: '漂亮！规则永远是先提走对方无气之子，再检查自己是否有气，因此这里完全合法。',
        failMsg: '试着点在被白子三面围住的 E4 位置（E5 正下方），看看反提效果。'
      }
    ]
  },
  {
    id: 'l03_ko',
    stageId: 'basics',
    title: '3. 打劫的规则与节奏',
    boardSize: 9,
    summary: '掌握防止棋局无限循环的「劫」规则：不能立刻回提，要先找劫材或消劫。',
    steps: [
      {
        title: '什么是「打劫」',
        text: '双方互相只用 1 颗子提掉对方 1 颗子、若立即回提就会把棋盘恢复成上一手一模一样的状态，这种僵局叫「打劫」。现在请黑棋先提吃中间的白子。',
        black: [[3, 4], [4, 3], [5, 4]],
        white: [[4, 4], [3, 5], [4, 6], [5, 5]],
        turn: BLACK,
        highlights: [
          { row: 4, col: 5, text: '提劫', tone: 'gold' }
        ],
        interactive: true,
        expectedMoves: [[4, 5]],
        prompt: '请黑棋落在 F5（标「提劫」处），提走白棋 E5 一子。',
        successMsg: '提劫成功！此时 E5 成为劫点：下一手白棋【不能立刻】回提 E5，必须先去别处制造威胁（寻劫材）。',
        failMsg: '请点击 F5 紧住 E5 白子的最后一口气。'
      },
      {
        title: '粘劫消劫，彻底安全',
        text: '假设白棋在角上走了劫材，黑棋认为此劫太重决定不理会劫材、直接「消劫」。只要黑棋补在刚才被提空出来的劫点 E5，就把两块棋连成铁板，劫争结束！',
        black: [[3, 4], [4, 3], [5, 4], [4, 5]],
        white: [[3, 5], [4, 6], [5, 5], [1, 1]],
        turn: BLACK,
        highlights: [
          { row: 4, col: 4, text: '粘', tone: 'jade' }
        ],
        interactive: true,
        expectedMoves: [[4, 4]],
        prompt: '请黑棋在 E5 粘上消劫，结束劫争。',
        successMsg: '完美消劫！粘上后白棋再也无法回提，黑棋彻底稳固。',
        failMsg: '消劫就是直接补在劫点 E5（中间空点）上，把黑子连成一片。'
      }
    ]
  },
  {
    id: 'l04_eyes',
    stageId: 'basics',
    title: '4. 真眼、假眼与两眼活棋',
    boardSize: 9,
    summary: '为什么一块棋拥有「两个真眼」就永远不会被吃掉？学会一眼辨别真假眼。',
    steps: [
      {
        title: '真眼与假眼的区别',
        text: '上方黑棋拥有两个彼此独立的真眼（A9 与 C9），白棋无论下进哪一个，都会因自杀被禁而无法提子，这就是「活棋」。左下角 A1 看似被黑子围住，但斜角 B2 已被白棋占领，A1 是假眼——白棋随时能下一招把黑棋提光。',
        black: [[0, 1], [1, 0], [1, 1], [1, 2], [0, 3], [1, 3], [7, 0], [8, 1]],
        white: [[6, 0], [7, 1], [8, 2]],
        turn: BLACK,
        highlights: [
          { row: 0, col: 0, text: '真眼', tone: 'jade' },
          { row: 0, col: 2, text: '真眼', tone: 'jade' },
          { row: 8, col: 0, text: '假眼', tone: 'danger' }
        ],
        interactive: false
      },
      {
        title: '动手做活：一分为二做两眼',
        text: '黑棋在角上围出了 3 个相连的空点（曲三），目前只算 1 只大眼，白棋点中就能杀棋。请你下一手把这片空点分隔成两只独立的真眼！',
        black: [[0, 0], [0, 1], [0, 3], [1, 0], [1, 3], [2, 0], [2, 1], [2, 2], [2, 3]],
        white: [[0, 4], [1, 4], [2, 4], [3, 0], [3, 1], [3, 2], [3, 3]],
        turn: BLACK,
        highlights: [
          { row: 1, col: 2, text: 'A', tone: 'gold' },
          { row: 1, col: 1, text: 'B', tone: 'muted' }
        ],
        interactive: true,
        expectedMoves: [[1, 2]],
        prompt: '请点击能把曲三隔成两只独立真眼的要点（A 或 B 中只有一个能分出两只完整眼位）。',
        successMsg: '做活成功！C9 与 B8 成了两只互不相连的真眼，白棋彻底束手无策。',
        failMsg: '如果下在 B8，另一边 C9 和 C8 依然连成一片只算一只眼。试试下在 C8（A 点）把 C9 和 B8 隔开！'
      }
    ]
  },
  {
    id: 'l05_territory_scoring',
    stageId: 'basics',
    title: '5. 围空与数子胜负',
    boardSize: 9,
    summary: '围棋比的是谁占的地盘多：理解地盘边界、公气（Dame）以及中国数子法。',
    steps: [
      {
        title: '地盘、边界与贴目',
        text: '棋盘上完全被你围住的空点（空）加上活着的棋子总数，就是你的总目数。双方共同挨着的中立空点叫「公气」，不计入任何一方。因为黑棋先下占便宜，9×9 棋盘通常黑贴白 5.5 目（即黑棋须达到 43.5 子以上才胜）。',
        black: [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3]],
        white: [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5]],
        turn: BLACK,
        highlights: [
          { row: 4, col: 1, text: '黑空', tone: 'jade' },
          { row: 4, col: 4, text: '公气', tone: 'muted' },
          { row: 4, col: 7, text: '白空', tone: 'gold' }
        ],
        interactive: false
      },
      {
        title: '封住边疆缺口，守护己方领地',
        text: '黑棋左边围了很大一片空，但中间 E5 处还有一道缺口未封牢，若轮到白棋钻进来就会捣毁黑空。请黑棋稳稳补住这最后一道防线！',
        black: [[0, 3], [1, 3], [2, 3], [3, 3], [5, 3], [6, 3], [7, 3], [8, 3]],
        white: [[0, 5], [1, 5], [2, 5], [3, 5], [4, 4], [5, 5], [6, 5], [7, 5], [8, 5]],
        turn: BLACK,
        highlights: [
          { row: 4, col: 3, text: '挡', tone: 'gold' }
        ],
        interactive: true,
        expectedMoves: [[4, 3]],
        prompt: '请点击 D5 挡住白棋，把黑棋左翼地盘完全封口。',
        successMsg: '边界封牢！围棋胜负看整体围空，别在棋局还未封口时忽视门户。',
        failMsg: '缺口在 D5（白色棋子正左方），点击那里就能彻底封闭左翼黑空。'
      }
    ]
  },

  // ==================== STAGE 2: TACTICS ====================
  {
    id: 'l06_double_atari',
    stageId: 'tactics',
    title: '6. 双吃（一石二鸟）',
    boardSize: 9,
    summary: '一步棋同时打吃对方两块互不相连的棋子，让对手顾此失彼。',
    steps: [
      {
        title: '寻找两块两气棋的共同气门',
        text: '观察棋盘上白棋的两颗单子：D6 和 F6 各自都只剩 2 口气，而且它们共同呼吸着中间的 E6 交叉点。黑棋只要落在 E6，两块白棋将同时陷入只剩 1 口气的危险！',
        black: [[3, 3], [4, 4], [3, 7], [4, 6]],
        white: [[3, 4], [3, 6]],
        turn: BLACK,
        highlights: [
          { row: 3, col: 5, text: '双吃', tone: 'gold' },
          { row: 2, col: 4, text: '气', tone: 'muted' },
          { row: 2, col: 6, text: '气', tone: 'muted' }
        ],
        interactive: true,
        expectedMoves: [[3, 5]],
        prompt: '请点击 F6 与 D6 之间的要点，同时叫吃两颗白子。',
        successMsg: '一石二鸟！无论白棋救哪一边，另一边下一手都必被黑棋提走。',
        failMsg: '找找同时挨着两颗白子（D6 与 F6）的那个共同空白气点：F6 左边的 E6。'
      }
    ]
  },
  {
    id: 'l07_ladder',
    stageId: 'tactics',
    title: '7. 征子（扭羊头）',
    boardSize: 9,
    summary: '连续把对手逼成一气沿斜线追击。落子前务必先看好「征子方向」有没有敌方接应。',
    steps: [
      {
        title: '选对扭羊头方向',
        text: '白棋两子仅剩 2 口气（G5 与 F4）。仔细看：右下方 G2 早已站着一颗黑棋接应，而右侧上方没有黑兵。如果黑棋从右边拦住（G5），白棋只能往下逃进黑棋伏兵里！',
        black: [[3, 4], [3, 5], [4, 3], [5, 4], [6, 7]],
        white: [[4, 4], [4, 5]],
        turn: BLACK,
        highlights: [
          { row: 4, col: 6, text: 'A', tone: 'gold' },
          { row: 5, col: 5, text: 'B', tone: 'muted' }
        ],
        arrows: [
          { from: [4, 6], to: [6, 7] }
        ],
        interactive: true,
        expectedMoves: [[4, 6]],
        prompt: '请选择能把白棋逼向下方的征子第一手（A 或 B）。',
        successMsg: '方向精准！若下在 B（F4），白棋冲到 A（G5）反而立刻变成 3 口气逃脱。追征子永远把对方往我方伏兵方向赶。',
        failMsg: '下在 B（F4）会让白棋向右侧冲出变成 3 口气！应该下在 A（G5）把白棋压向右下角黑棋。'
      }
    ]
  },
  {
    id: 'l08_net',
    stageId: 'tactics',
    title: '8. 枷吃（虚罩封锁）',
    boardSize: 9,
    summary: '不直接贴身打吃，而是隔一格虚罩住逃路，让敌子往哪边冲都会撞上黑网。',
    steps: [
      {
        title: '不接触也能吃掉的「小飞枷」',
        text: '中间孤零零的白子 E5 看似还能从 F5 或 E4 两条路逃跑。但黑棋周围已有接应，如果直接贴着打吃（E4 或 F5）反而让它向另一侧逃出。试着斜向虚罩一手！',
        black: [[3, 4], [4, 3], [3, 5], [5, 3], [4, 6], [6, 4]],
        white: [[4, 4]],
        turn: BLACK,
        highlights: [
          { row: 5, col: 5, text: '枷', tone: 'gold' }
        ],
        interactive: true,
        expectedMoves: [[5, 5]],
        prompt: '请点击 F4（标「枷」处），编织天罗地网罩住白子。',
        successMsg: '精彩！现在白棋若冲 F5，黑棋在 E4 一挡全吃；若冲 E4，黑棋在 F5 一挡全吃。这就是围棋优美的「枷吃」。',
        failMsg: '不要直接挨着白子推，试着斜向走在白子右下方一格（F4），把它两条退路同时罩住。'
      }
    ]
  },
  {
    id: 'l09_throw_in',
    stageId: 'tactics',
    title: '9. 扑与倒扑',
    boardSize: 9,
    summary: '先送一颗小棋子进虎口逼对手提吃，使其整块反陷入一气，随后一口气全提回来。',
    steps: [
      {
        title: '看似送吃，实则反杀全块',
        text: '左上角四颗白棋被黑棋重重包围，仅剩上方 2 口气（C9 与 D9）。直接贴外面打吃没用，请你往白棋虎口里「扑」入一子，体验倒扑的妙味！',
        black: [[0, 0], [1, 0], [2, 1], [2, 2], [2, 3], [1, 4], [0, 4]],
        white: [[0, 1], [1, 1], [1, 2], [1, 3]],
        turn: BLACK,
        highlights: [
          { row: 0, col: 2, text: '扑', tone: 'gold' },
          { row: 0, col: 3, text: '扑', tone: 'gold' }
        ],
        interactive: true,
        expectedMoves: [[0, 2], [0, 3]],
        prompt: '请点击 C9 或 D9 向白棋口袋里扑入一子。',
        successMsg: '妙手倒扑！白棋若不提就会被紧死；若提吃这一子，白棋五子连成一块反只剩刚才那一小口空位（1 气），黑棋立刻一网打尽！',
        failMsg: '看准白棋最顶端的两口空位（C9 或 D9），大胆把子送进去打吃！'
      }
    ]
  },

  // ==================== STAGE 3: OPENING STRATEGY ====================
  {
    id: 'l10_corner_side',
    stageId: 'opening',
    title: '10. 金角银边草肚皮',
    boardSize: 13,
    summary: '开局黄金法则：同样围 9 目空，角部只需约 4 颗子，效率远高于边和中腹。',
    steps: [
      {
        title: '为什么开局要先抢角',
        text: '在 13×13 棋盘上，角部有两条天然棋盘边缘作墙，围一块地花子最少（金角）；边上只有一条边作墙，花费次之（银边）；中腹四面漏风，围空最费力（草肚皮）。',
        black: [[0, 3], [1, 3], [2, 3], [3, 0], [3, 1], [3, 2]],
        white: [[4, 5], [4, 6], [4, 7], [4, 8], [5, 4], [6, 4], [7, 4], [8, 4], [8, 5], [8, 6], [8, 7], [8, 8], [5, 8], [6, 8], [7, 8]],
        turn: BLACK,
        highlights: [
          { row: 1, col: 1, text: '金角', tone: 'jade' },
          { row: 6, col: 6, text: '草肚皮', tone: 'muted' }
        ],
        interactive: false
      },
      {
        title: '开局占角实战',
        text: '白棋刚刚占领了右上角星位（J10）。轮到黑棋，请你抢占一个空角的三线或四线要津（星位或小目），切勿在开局就落在第一线或中腹。',
        black: [],
        white: [[3, 9]],
        turn: BLACK,
        highlights: [
          { row: 3, col: 3, text: '星', tone: 'gold' },
          { row: 9, col: 3, text: '星', tone: 'gold' },
          { row: 9, col: 9, text: '星', tone: 'gold' }
        ],
        interactive: true,
        expectedMoves: [
          [3, 3], [2, 3], [3, 2], [2, 2],
          [9, 3], [9, 2], [10, 3], [10, 2],
          [9, 9], [9, 10], [10, 9], [10, 10]
        ],
        prompt: '请点击任意一个空角的三线或四线位置（如星位 D10 / D4 / J4 或小目）。',
        successMsg: '占角成功！三四线兼顾实地（三线）与外势（四线），是一盘好棋的起点。',
        failMsg: '空角的三四线才是开局大场（例如标注「星」的 D10、D4、J4 或其邻近三线小目）。'
      }
    ]
  },
  {
    id: 'l11_approach_extend',
    stageId: 'opening',
    title: '11. 挂角、守角与拆边',
    boardSize: 13,
    summary: '角占完之后如何展开？学会向对手空角施压（挂角），并沿边线扩张势力（拆边）。',
    steps: [
      {
        title: '小飞挂角与拆边节奏',
        text: '当对手只用一颗子占角时，角地还未稳固，我方可以用「小飞挂角」（日字形斜靠在三线）前去分一杯羹。另外记住口诀：「立二拆三」——两子立起稳固后，往往可以沿边拆三格扩张！',
        black: [[3, 3], [9, 3]],
        white: [[3, 9]],
        turn: BLACK,
        highlights: [
          { row: 2, col: 7, text: '挂A', tone: 'gold' },
          { row: 5, col: 10, text: '挂B', tone: 'gold' }
        ],
        interactive: true,
        expectedMoves: [[2, 7], [5, 10], [2, 8], [4, 10]],
        prompt: '白棋右上星位（J10）尚未守角，请黑棋选一处小飞挂角（挂A 或 挂B）。',
        successMsg: '挂角漂亮！在对方还没加一子守角前挂进去，能轻松抢占角边或分取实地。',
        failMsg: '小飞挂角位于白子（J10）外侧日字格三线处：H11（挂A）或 L8（挂B）。'
      }
    ]
  },

  // ==================== STAGE 4: MIDDLE & ENDGAME ====================
  {
    id: 'l12_endgame_connect',
    stageId: 'endgame',
    title: '12. 攻防连接与官子先后手',
    boardSize: 13,
    summary: '中盘最重要的一课：先连好自己再攻别人；收官时优先走对方必须应的「先手官子」。',
    steps: [
      {
        title: '补断联络，化薄为厚',
        text: '谚语说「棋从断处生」。黑棋在右侧的两块棋（J8 与 J6）中间隔了一格，左边白子已经虎视眈眈盯着中间的断点 J7。若被白棋冲断，黑棋两块都将变成没眼的孤棋！',
        black: [[5, 8], [7, 8], [5, 7], [7, 7]],
        white: [[6, 6], [5, 9], [7, 9], [4, 8], [8, 8]],
        turn: BLACK,
        highlights: [
          { row: 6, col: 8, text: '粘', tone: 'gold' }
        ],
        interactive: true,
        expectedMoves: [[6, 8]],
        prompt: '请黑棋果断补在中间断点 J7（标「粘」处），把两块棋连成铁板！',
        successMsg: '稳重如山！连成一体后自己再无被分断之忧，下一步就能反过来压迫右侧白棋。',
        failMsg: 'J8 与 J6 之间正中位置 J7（标「粘」处）是必争的连接要点，被白棋抢到就彻底断开了。'
      },
      {
        title: '收官口诀：先手官子优先',
        text: '棋到官子阶段，如果我方下一手之后，对方不跟着挡就会被我方大举冲破地盘（先手官子），就要优先走掉；走完还能保留主动权继续去抢别的边界。祝贺你已完成全套核心微课，可以去「策略演习」实战演练了！',
        black: [[0, 6], [1, 6], [2, 6], [3, 6], [3, 7], [3, 8], [3, 9]],
        white: [[0, 8], [1, 8], [2, 8], [2, 9], [2, 10], [2, 11], [2, 12]],
        turn: BLACK,
        highlights: [
          { row: 1, col: 7, text: '先手', tone: 'jade' }
        ],
        interactive: false
      }
    ]
  }
];
