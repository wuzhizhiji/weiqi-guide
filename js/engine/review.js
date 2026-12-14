// Streamlined Quick Review Analyzer, AI Prompt Builder, and Personal Bias Aggregator

import {
  BLACK, WHITE,
  opponent,
  coordToLabel,
  createBoard,
  defaultKomi,
  getAllGroups,
  getNeighbors,
  isSinglePointEye,
  playMove,
  passTurn,
  exportToSGF
} from './board.js';
import { getCoachSuggestions } from './ai.js';
import { getReasonLabel, getMethodLabel } from '../data/tags.js';

function evaluateIntentConsistency(move, mistakeType, ownAtariSaved, capturedCount, createdOppAtari) {
  const { reasonId, methodId } = move;
  if (!reasonId && !methodId) {
    return '这手未记录思考标签，可在下方补录当时原因与手法，系统会自动沉淀你的思考习惯。';
  }

  const rLabel = reasonId ? getReasonLabel(reasonId) : '';
  const mLabel = methodId ? getMethodLabel(methodId) : '';
  const tagText = [rLabel, mLabel].filter(Boolean).join(' · ');

  if (mistakeType === 'self_eye') {
    return `你标记了「${tagText}」，但此手误填了己方真眼，反而减少己方眼位。`;
  }
  if (mistakeType === 'self_atari') {
    if (reasonId === 'defend' || reasonId === 'connect') {
      return `你原本想「${tagText}」，但这手棋反而让自己陷入一气打吃（自紧气），与补强目标相反。`;
    }
    return `你标记了「${tagText}」，但落子后己方只剩一口气且未形成有效反杀，容易白送棋子。`;
  }
  if (mistakeType === 'missed_save') {
    if (reasonId === 'attack' || reasonId === 'capture' || reasonId === 'territory') {
      return `你选择「${tagText}」想主动推进，但忽略了棋盘上己方大块正处于打吃危急状态。`;
    }
    return `你标记了「${tagText}」，但棋盘另一侧己方被打吃的棋块急需长气补救。`;
  }
  if (mistakeType === 'missed_capture') {
    return `你标记了「${tagText}」，但盘上已有可直接提吃的对方打吃棋块，先收果实更稳妥。`;
  }
  if (mistakeType === 'low_efficiency') {
    if (reasonId === 'corner' || reasonId === 'territory') {
      return `你意图「${tagText}」，但落点偏低（一线）或落在己方已稳固空内，围空效率偏低。`;
    }
    return `你标记了「${tagText}」，但局部价值不如棋盘其他大场急所，建议对比推荐落点。`;
  }

  // Positive / reasonable alignment
  if (capturedCount > 0 && (reasonId === 'capture' || methodId === 'atari')) {
    return `思路与结果高度一致：「${tagText}」果断提子兑现战果。`;
  }
  if (ownAtariSaved && (reasonId === 'defend' || reasonId === 'connect')) {
    return `判断准确：「${tagText}」及时稳住薄弱棋块。`;
  }
  if (createdOppAtari && (reasonId === 'attack' || methodId === 'atari')) {
    return `战术连贯：「${tagText}」有效紧住对方气门。`;
  }
  return `思路「${tagText}」方向合理，但局部仍有更紧凑的替代次序可参考。`;
}

export function analyzeGame(gameRecord) {
  const size = gameRecord.boardSize || 9;
  const komi = gameRecord.komi ?? defaultKomi(size);
  const playerColor = gameRecord.playerColor || BLACK;
  const oppColor = opponent(playerColor);
  const moves = gameRecord.moves || [];

  let state = createBoard(size, komi);
  const candidates = [];
  const perMoveFlags = {};
  let humanMoves = 0;
  let bestMove = null;
  let bestScore = -Infinity;

  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    const moveNumber = i + 1;
    const color = move.color || state.turn;

    if (move.pass) {
      state = passTurn(state, color).state;
      continue;
    }

    if (color === playerColor) {
      humanMoves++;
      const { groups, groupMap } = getAllGroups(state);

      // Identify urgent pre-move board facts
      const ownAtariGroups = groups.filter((g) => g.color === playerColor && g.libertyCount === 1);
      const oppAtariGroups = groups.filter((g) => g.color === oppColor && g.libertyCount === 1);
      const wasTrueEye = isSinglePointEye(state.grid, size, move.row, move.col, playerColor);

      const suggestions = getCoachSuggestions(state, playerColor, 3);
      const topSugg = suggestions[0] || null;
      const playedSugg = suggestions.find((s) => s.row === move.row && s.col === move.col);

      const res = playMove(state, move.row, move.col, playerColor);
      if (!res.ok) {
        state = passTurn(state, color).state;
        continue;
      }

      const nextInfo = getAllGroups(res.state);
      const playedGrp = nextInfo.groups[nextInfo.groupMap[move.row * size + move.col]];

      // Check if an existing own atari group (>=2 stones) remained in 1 liberty
      let neglectedOwnAtari = null;
      for (const og of ownAtariGroups) {
        if (og.stones.length < 2) continue;
        const [sr, sc] = og.stones[0];
        const afterGid = nextInfo.groupMap[sr * size + sc];
        const afterGrp = afterGid >= 0 ? nextInfo.groups[afterGid] : null;
        if (afterGrp && afterGrp.libertyCount === 1) {
          if (!neglectedOwnAtari || og.stones.length > neglectedOwnAtari.stones.length) {
            neglectedOwnAtari = og;
          }
        }
      }

      // Did this move save an own atari group?
      let ownAtariSaved = false;
      for (const og of ownAtariGroups) {
        const [sr, sc] = og.stones[0];
        const afterGid = nextInfo.groupMap[sr * size + sc];
        const afterGrp = afterGid >= 0 ? nextInfo.groups[afterGid] : null;
        if (afterGrp && afterGrp.libertyCount >= 2) ownAtariSaved = true;
      }

      // Did it put an adjacent enemy group in atari?
      let createdOppAtari = false;
      for (const [nr, nc] of getNeighbors(move.row, move.col, size)) {
        const nIdx = nr * size + nc;
        if (res.state.grid[nIdx] === oppColor) {
          const g = nextInfo.groups[nextInfo.groupMap[nIdx]];
          if (g && g.libertyCount === 1) createdOppAtari = true;
        }
      }

      // Check if opponent had a captureable atari group (>=2 stones) that was ignored
      let neglectedOppAtari = null;
      if (res.captured.length === 0) {
        for (const eg of oppAtariGroups) {
          if (eg.stones.length >= 2) {
            neglectedOppAtari = eg;
            break;
          }
        }
      }

      // Determine mistake type & severity
      let mistakeType = null;
      let severity = 0;
      let issueTitle = '';
      let advice = '';

      const isSelfAtari = res.ownLiberties === 1 && res.captured.length === 0 && !createdOppAtari;
      const edgeDist = Math.min(move.row, move.col, size - 1 - move.row, size - 1 - move.col);
      const isOpeningLow = state.moveCount < size * 1.6 && edgeDist === 0 && res.captured.length === 0 && !ownAtariSaved;

      if (wasTrueEye && res.captured.length === 0) {
        mistakeType = 'self_eye';
        severity = 95;
        issueTitle = '误填真眼';
        advice = '这是己方已经成型的真眼，填入不仅白费一手，还会自减眼位。';
      } else if (isSelfAtari) {
        mistakeType = 'self_atari';
        severity = 82 + (playedGrp ? Math.min(18, playedGrp.stones.length * 4) : 0);
        issueTitle = '自紧气被叫吃';
        advice = '落子后己方只剩 1 口气，对方下一手即可直接提掉，应改走长气或其它大场。';
      } else if (neglectedOwnAtari) {
        mistakeType = 'missed_save';
        severity = 76 + Math.min(24, neglectedOwnAtari.stones.length * 6);
        issueTitle = '漏救打吃危棋';
        advice = `盘上已有 ${neglectedOwnAtari.stones.length} 颗己方棋子仅剩 1 口气，应优先长气或提子解围。`;
      } else if (neglectedOppAtari) {
        mistakeType = 'missed_capture';
        severity = 70 + Math.min(20, neglectedOppAtari.stones.length * 5);
        issueTitle = '错失直接提子';
        advice = `对方 ${neglectedOppAtari.stones.length} 子处于一气打吃状态，直接提吃可稳获实地并厚实己方。`;
      } else if (isOpeningLow) {
        mistakeType = 'low_efficiency';
        severity = 62;
        issueTitle = '开局一线过低';
        advice = '开局阶段落在第一线围空效率太低，应优先抢占三线或四线的角边要点。';
      } else if (topSugg && !playedSugg && topSugg.score >= 28) {
        // Large gap between played point and best tactical/strategic recommendation
        const gap = topSugg.score - (playedSugg ? playedSugg.score : 8);
        if (gap >= 22) {
          mistakeType = 'tactical_miss';
          severity = Math.min(80, Math.round(38 + gap * 0.7));
          issueTitle = '错失全局更佳要点';
          advice = `此时局部或全局存在更高价值选点：${topSugg.reason}。`;
        }
      }

      if (mistakeType) {
        const altMove = topSugg && (topSugg.row !== move.row || topSugg.col !== move.col)
          ? topSugg
          : (suggestions[1] || topSugg);

        const intentNote = evaluateIntentConsistency(
          move,
          mistakeType,
          ownAtariSaved,
          res.captured.length,
          createdOppAtari
        );

        const entry = {
          moveIndex: i,
          moveNumber,
          played: {
            row: move.row,
            col: move.col,
            label: coordToLabel(move.row, move.col, size)
          },
          suggested: altMove ? {
            row: altMove.row,
            col: altMove.col,
            label: altMove.label,
            reason: altMove.reason,
            tag: altMove.tag
          } : null,
          mistakeType,
          severity,
          issueTitle,
          advice,
          intentNote,
          reasonId: move.reasonId || null,
          methodId: move.methodId || null,
          userNote: move.note || ''
        };
        candidates.push(entry);
        perMoveFlags[i] = entry;
      } else if (topSugg && topSugg.row === move.row && topSugg.col === move.col && topSugg.score > bestScore) {
        bestScore = topSugg.score;
        bestMove = {
          moveIndex: i,
          moveNumber,
          label: coordToLabel(move.row, move.col, size),
          reason: topSugg.reason,
          intentNote: evaluateIntentConsistency(move, null, ownAtariSaved, res.captured.length, createdOppAtari)
        };
      }

      state = res.state;
    } else {
      const res = playMove(state, move.row, move.col, color);
      state = res.ok ? res.state : passTurn(state, color).state;
    }
  }

  // Keep top 5 highest severity mistakes, then sort chronologically for smooth review
  candidates.sort((a, b) => b.severity - a.severity);
  const keyMistakes = candidates.slice(0, 5).sort((a, b) => a.moveIndex - b.moveIndex);

  // Build concise 2-3 sentence summary tips
  const summaryTips = [];
  const typeCounts = {};
  for (const m of candidates) {
    typeCounts[m.mistakeType] = (typeCounts[m.mistakeType] || 0) + 1;
  }

  if (keyMistakes.length === 0) {
    summaryTips.push('本局未检测到明显规则或气数失误，行棋整体稳健。');
  } else {
    if (typeCounts.missed_save || typeCounts.self_atari) {
      summaryTips.push('中盘局部对「气数」的敏感度还需加强：落子前先默念一遍自己与紧邻敌子各自剩几口气。');
    }
    if (typeCounts.missed_capture) {
      summaryTips.push('遇到对方只剩一口气的弱棋块，果断提吃往往比另起炉灶更实在。');
    }
    if (typeCounts.low_efficiency || typeCounts.tactical_miss) {
      summaryTips.push('开局与过渡期注意“金角银边”与全局大场，少走一线或偏慢的补棋。');
    }
  }

  const loggedCount = moves.filter((m) => m.color === playerColor && !m.pass && (m.reasonId || m.methodId || m.note)).length;
  if (humanMoves > 0 && loggedCount < Math.ceil(humanMoves * 0.4)) {
    summaryTips.push('本局记录思考标签的手数较少，复盘时可顺手补几句当时想法，方便后续定位盲区。');
  }

  return {
    totalMoves: moves.length,
    humanMoves,
    loggedCount,
    keyMistakes,
    allMistakesCount: candidates.length,
    typeCounts,
    bestMove,
    summaryTips: summaryTips.slice(0, 3),
    perMoveFlags
  };
}

export function buildReviewPrompt(gameRecord, analysis) {
  const size = gameRecord.boardSize || 9;
  const playerStr = gameRecord.playerColor === WHITE ? '执白' : '执黑';
  const sgf = exportToSGF(gameRecord, getReasonLabel, getMethodLabel);

  const lines = [
    '请作为一位温和而严谨的围棋教练，帮我深度复盘下面这局棋。重点请结合我每一步当时记录的【原因】【手法】【笔记】，分析我的思考方式与棋盘真实要点之间的偏差：',
    '',
    '### 1. 对局基本信息',
    `- 棋盘路数：${size}×${size}（贴目 ${gameRecord.komi ?? defaultKomi(size)}）`,
    `- 我的执色：${playerStr}`,
    `- 对局结果：${gameRecord.resultText || '练习复盘'}`,
    `- 总手数：${gameRecord.moves?.length || 0} 手`,
    '',
    '### 2. SGF 棋谱',
    '```sgf',
    sgf,
    '```',
    '',
    '### 3. 本工具自动标出的关键失误手'
  ];

  if (analysis.keyMistakes.length === 0) {
    lines.push('- 未检测到明显的自紧气或漏吃，重点请帮我评估大局观与行棋效率。');
  } else {
    for (const km of analysis.keyMistakes) {
      const rTxt = km.reasonId ? getReasonLabel(km.reasonId) : '未记录';
      const mTxt = km.methodId ? getMethodLabel(km.methodId) : '未记录';
      const suggTxt = km.suggested ? `${km.suggested.label}（${km.suggested.reason}）` : '待进一步评估';
      lines.push(
        `- **第 ${km.moveNumber} 手 ${km.played.label}** [${km.issueTitle}]：我当时的想法是「${rTxt} / ${mTxt}」${km.userNote ? `（笔记：${km.userNote}）` : ''}；系统建议点：${suggTxt}。`
      );
    }
  }

  lines.push('', '### 4. 我记录过的落子思考明细');
  const annotatedMoves = (gameRecord.moves || [])
    .map((m, idx) => ({ m, num: idx + 1 }))
    .filter(({ m }) => m.color === (gameRecord.playerColor || BLACK) && !m.pass && (m.reasonId || m.methodId || m.note));

  if (annotatedMoves.length === 0) {
    lines.push('- （本局暂无手写思考记录）');
  } else {
    for (const { m, num } of annotatedMoves) {
      const coord = coordToLabel(m.row, m.col, size);
      const rTxt = m.reasonId ? getReasonLabel(m.reasonId) : '未填原因';
      const mTxt = m.methodId ? getMethodLabel(m.methodId) : '未填手法';
      lines.push(`- 第 ${num} 手 ${coord}：原因【${rTxt}】，手法【${mTxt}】${m.note ? `，笔记：“${m.note}”` : ''}`);
    }
  }

  lines.push(
    '',
    '### 5. 请你帮我回答',
    '1. 我在这些关键手中，思考出发点哪里出了偏差？',
    '2. 结合我高频使用的手法/原因标签，我现阶段最需要改掉哪 1~2 个坏习惯？',
    '3. 接下来 1 周我应该重点练习哪类死活或策略专项？'
  );

  return lines.join('\n');
}

export function aggregateBiasStats(games = []) {
  const reasonCounts = {};
  const methodCounts = {};
  const mistakeCounts = {};
  const reasonMistakePairs = {};

  let totalHumanMoves = 0;
  let loggedMoves = 0;
  let analyzedGames = 0;

  for (const game of games) {
    if (!game || !Array.isArray(game.moves) || game.moves.length === 0) continue;
    analyzedGames++;
    const pColor = game.playerColor || BLACK;
    const analysis = analyzeGame(game);

    for (let i = 0; i < game.moves.length; i++) {
      const m = game.moves[i];
      if (m.color !== pColor || m.pass) continue;
      totalHumanMoves++;
      if (m.reasonId || m.methodId || m.note) loggedMoves++;
      if (m.reasonId) reasonCounts[m.reasonId] = (reasonCounts[m.reasonId] || 0) + 1;
      if (m.methodId) methodCounts[m.methodId] = (methodCounts[m.methodId] || 0) + 1;
    }

    for (const km of analysis.keyMistakes) {
      mistakeCounts[km.mistakeType] = (mistakeCounts[km.mistakeType] || 0) + 1;
      if (km.reasonId) {
        const key = `${km.reasonId}::${km.mistakeType}`;
        reasonMistakePairs[key] = (reasonMistakePairs[key] || 0) + 1;
      }
    }
  }

  const biases = [];

  if ((mistakeCounts.missed_save || 0) + (mistakeCounts.self_atari || 0) >= 2) {
    biases.push({
      id: 'bias_liberty',
      severity: 'high',
      title: '气数警觉不足（易漏救危棋或自紧气）',
      description: `在最近复盘中累计出现 ${(mistakeCounts.missed_save || 0) + (mistakeCounts.self_atari || 0)} 次一气打吃或自紧气失误。养成“落子前先数己方和邻近敌子气数”的习惯会立刻提升胜率。`,
      actionLabel: '重温《气与提子》与吃子题',
      actionTarget: { tab: 'puzzle', tier: 'capture' }
    });
  }

  if ((mistakeCounts.missed_capture || 0) >= 1) {
    biases.push({
      id: 'bias_capture',
      severity: 'medium',
      title: '战机捕捉偏慢（错失现成提子）',
      description: `检测到 ${mistakeCounts.missed_capture} 次可直接提走对方一气弱子却转向别处的情况。局部净吃收益远高于不确定的大场试探。`,
      actionLabel: '刷《基础手筋》巩固杀气敏锐度',
      actionTarget: { tab: 'puzzle', tier: 'tesuji' }
    });
  }

  if ((mistakeCounts.low_efficiency || 0) + (mistakeCounts.tactical_miss || 0) >= 2) {
    biases.push({
      id: 'bias_efficiency',
      severity: 'medium',
      title: '开局选点偏低或大场嗅觉待提升',
      description: `复盘标出 ${(mistakeCounts.low_efficiency || 0) + (mistakeCounts.tactical_miss || 0)} 次效率偏低手（如开局一线爬行或错过急所）。牢记“金角银边草肚皮”，优先抢占三四线大场。`,
      actionLabel: '学习《金角银边草肚皮》微课',
      actionTarget: { tab: 'learn', lessonId: 'l10_corner_side' }
    });
  }

  // Check if user logs heavily on attack/capture without defense
  const attackCount = (reasonCounts.attack || 0) + (reasonCounts.capture || 0);
  const defendCount = (reasonCounts.defend || 0) + (reasonCounts.connect || 0);
  if (attackCount >= 4 && defendCount <= 1 && totalHumanMoves >= 8) {
    biases.push({
      id: 'bias_style_reckless',
      severity: 'info',
      title: '行棋偏重进攻，联络补强意识偏少',
      description: `你记录了 ${attackCount} 次“进攻/吃子”思路，但仅 ${defendCount} 次主动“补强/联络”。攻彼顾我，断点和薄棋往往需要先补厚。`,
      actionLabel: '演练《连接与分断抉择》剧本',
      actionTarget: { tab: 'practice', mode: 'scenario', scenarioId: 's2_cut_connect' }
    });
  }

  if (totalHumanMoves > 0 && loggedMoves / totalHumanMoves < 0.35) {
    biases.push({
      id: 'bias_low_log',
      severity: 'info',
      title: '思考记录覆盖率偏低',
      description: `当前仅 ${Math.round((loggedMoves / totalHumanMoves) * 100)}% 的手数带有原因或手法标签。试着每盘至少记录 5~6 手关键想法，复盘洞察会更精准。`,
      actionLabel: '去快速复盘补录笔记',
      actionTarget: { tab: 'review' }
    });
  }

  if (biases.length === 0) {
    biases.push({
      id: 'bias_healthy',
      severity: 'info',
      title: '思考习惯较为均衡',
      description: '目前记录与对局未暴露单一高频盲区，继续保持「落子有据、局后三问」的节奏即可。',
      actionLabel: '挑战高阶死活题巩固',
      actionTarget: { tab: 'puzzle', tier: 'life_death' }
    });
  }

  return {
    analyzedGames,
    totalHumanMoves,
    loggedMoves,
    logRate: totalHumanMoves > 0 ? Math.round((loggedMoves / totalHumanMoves) * 100) : 0,
    reasonCounts,
    methodCounts,
    mistakeCounts,
    biases
  };
}
