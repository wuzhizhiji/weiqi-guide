// Offline Heuristic Go AI & Coach Suggestion Engine (9x9, 13x13, 19x19)

import {
  EMPTY, BLACK, WHITE,
  opponent,
  coordToLabel,
  getHoshiPoints,
  getAllGroups,
  getNeighbors,
  isSinglePointEye,
  playMove
} from './board.js';

const STYLE_WEIGHTS = {
  balanced: { capture: 1.0, save: 1.0, attack: 1.0, territory: 1.0, connect: 1.0 },
  aggressive: { capture: 1.25, save: 0.95, attack: 1.38, territory: 0.85, connect: 1.0 },
  territorial: { capture: 0.95, save: 1.15, attack: 0.85, territory: 1.35, connect: 1.15 }
};

function quickEvaluateAllPoints(state, color, style = 'balanced') {
  const { size, grid, moveCount, koPoint } = state;
  const opp = opponent(color);
  const w = STYLE_WEIGHTS[style] || STYLE_WEIGHTS.balanced;
  const { groups, groupMap } = getAllGroups(state);

  const totalArea = size * size;
  const isOpening = moveCount < size * 1.7;
  const isEndgame = moveCount > totalArea * 0.56;
  const hoshiSet = new Set(getHoshiPoints(size).map(([r, c]) => r * size + c));

  // Precompute local stone density on 5x5 neighborhood for spacing in opening
  const stoneDensity = new Uint8Array(totalArea);
  if (isOpening) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r * size + c] === EMPTY) continue;
        const rMin = Math.max(0, r - 2);
        const rMax = Math.min(size - 1, r + 2);
        const cMin = Math.max(0, c - 2);
        const cMax = Math.min(size - 1, c + 2);
        for (let rr = rMin; rr <= rMax; rr++) {
          for (let cc = cMin; cc <= cMax; cc++) {
            stoneDensity[rr * size + cc]++;
          }
        }
      }
    }
  }

  const candidates = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      if (grid[idx] !== EMPTY) continue;

      // Ko quick skip
      if (koPoint && koPoint[0] === r && koPoint[1] === c) continue;

      const neighbors = getNeighbors(r, c, size);
      let emptyAdj = 0;
      const ownGroupsAdj = [];
      const oppGroupsAdj = [];
      const seenGroupIds = new Set();

      for (let i = 0; i < neighbors.length; i++) {
        const [nr, nc] = neighbors[i];
        const nIdx = nr * size + nc;
        const v = grid[nIdx];
        if (v === EMPTY) {
          emptyAdj++;
        } else {
          const gid = groupMap[nIdx];
          if (!seenGroupIds.has(gid)) {
            seenGroupIds.add(gid);
            const g = groups[gid];
            if (g.color === color) ownGroupsAdj.push(g);
            else oppGroupsAdj.push(g);
          }
        }
      }

      // Skip obvious suicide unless capturing an adjacent 1-liberty enemy group
      let capturesAny = false;
      let captureStones = 0;
      for (const og of oppGroupsAdj) {
        if (og.libertyCount === 1) {
          capturesAny = true;
          captureStones += og.stones.length;
        }
      }

      if (emptyAdj === 0 && !capturesAny) {
        let hasSafeOwnLib = false;
        for (const fg of ownGroupsAdj) {
          if (fg.libertyCount > 1) {
            hasSafeOwnLib = true;
            break;
          }
        }
        if (!hasSafeOwnLib) continue;
      }

      // Never fill own true single-point eye unless it captures enemy stones
      if (!capturesAny && isSinglePointEye(grid, size, r, c, color)) {
        continue;
      }

      let score = 0;
      let tag = '行棋';
      let reason = '布局行棋保持平衡';

      // 1. Immediate capture
      if (capturesAny) {
        const capVal = (76 + captureStones * 42) * w.capture;
        score += capVal;
        tag = '提子';
        reason = `直接提吃对方 ${captureStones} 子，获利并消除威胁`;
      }

      // 2. Save own group in atari (1 liberty)
      let saveStones = 0;
      let savePossible = false;
      for (const fg of ownGroupsAdj) {
        if (fg.libertyCount === 1) {
          const gainsLib = emptyAdj >= 1 || ownGroupsAdj.some((other) => other.id !== fg.id && other.libertyCount >= 2);
          if (gainsLib || capturesAny) {
            savePossible = true;
            saveStones += fg.stones.length;
          }
        }
      }
      if (savePossible) {
        const saveVal = (68 + saveStones * 36) * w.save;
        score += saveVal;
        if (saveVal > 75 && !capturesAny) {
          tag = '救棋';
          reason = `长气解救己方被打吃的 ${saveStones} 子棋块`;
        }
      }

      // 3. Put opponent group in atari (2 -> 1 liberty)
      let atariTargetStones = 0;
      for (const og of oppGroupsAdj) {
        if (og.libertyCount === 2) {
          atariTargetStones += og.stones.length;
        }
      }
      if (atariTargetStones > 0) {
        const atariBonus = (22 + Math.min(40, atariTargetStones * 11)) * w.attack;
        score += atariBonus;
        if (!capturesAny && !savePossible) {
          tag = '打吃';
          reason = '叫吃对方棋块，紧气施压';
        }
      }

      // 4. Connect 2+ friendly groups or defend 2-liberty friendly group
      if (ownGroupsAdj.length >= 2) {
        const connBonus = (20 + ownGroupsAdj.length * 8) * w.connect;
        score += connBonus;
        if (!capturesAny && !savePossible && atariTargetStones === 0) {
          tag = '联络';
          reason = '将己方分离的棋块连成一体，消除断点';
        }
      }
      for (const fg of ownGroupsAdj) {
        if (fg.libertyCount === 2 && emptyAdj >= 1) {
          score += (13 + Math.min(20, fg.stones.length * 4)) * w.save;
        }
      }

      // 5. Cut between 2+ opponent groups
      if (oppGroupsAdj.length >= 2) {
        const cutBonus = (22 + oppGroupsAdj.length * 8) * w.attack;
        score += cutBonus;
        if (!capturesAny && !savePossible) {
          tag = '分断';
          reason = '分断对方联络，使其两块棋各自受攻';
        }
      }

      // 6. Shape & diagonal proximity (kei-ma, ikken-tobi, hane, eye-making)
      let diagOwn = 0;
      let diagOpp = 0;
      const diags = [
        [r - 1, c - 1], [r - 1, c + 1],
        [r + 1, c - 1], [r + 1, c + 1]
      ];
      for (const [dr, dc] of diags) {
        if (dr < 0 || dr >= size || dc < 0 || dc >= size) continue;
        const dv = grid[dr * size + dc];
        if (dv === color) diagOwn++;
        else if (dv === opp) diagOpp++;
      }

      if (diagOwn > 0 && oppGroupsAdj.length > 0) {
        score += 9 * w.attack; // hane / shoulder / clamp contact
      }
      if (diagOwn >= 2 && ownGroupsAdj.length === 1 && emptyAdj >= 2) {
        score += 7 * w.connect; // tiger's mouth / good eye shape
      }
      if (diagOpp >= 2 && ownGroupsAdj.length === 0 && emptyAdj >= 2) {
        score += 8 * w.attack; // wedge / peep
      }

      // Two-space / one-space jump extension detection
      let jumpOwn = 0;
      const jumps = [
        [r - 2, c], [r + 2, c], [r, c - 2], [r, c + 2]
      ];
      for (const [jr, jc] of jumps) {
        if (jr < 0 || jr >= size || jc < 0 || jc >= size) continue;
        if (grid[jr * size + jc] === color && ownGroupsAdj.length === 0) jumpOwn++;
      }
      if (jumpOwn > 0 && oppGroupsAdj.length === 0) {
        score += 10 * w.territory;
        if (tag === '行棋') {
          tag = '拆跳';
          reason = '跳出或拆边联络，保持棋形弹性与实地';
        }
      }

      // 7. Positional value by edge distance & game phase
      const edgeDist = Math.min(r, c, size - 1 - r, size - 1 - c);

      if (isOpening) {
        if (size === 9) {
          if (edgeDist === 2) score += 16 * w.territory;
          else if (edgeDist === 3) score += 15;
          else if (edgeDist === 4) score += 16; // center [4,4]
          else if (edgeDist === 1) score += 2;
          else score -= 20;
        } else {
          // 13x13 or 19x19
          if (edgeDist === 2) score += 18 * w.territory;
          else if (edgeDist === 3) score += 17;
          else if (edgeDist === 1) score -= (ownGroupsAdj.length + oppGroupsAdj.length > 0 ? 5 : 14);
          else if (edgeDist === 0) score -= 24;
          else score += 7; // center
        }

        if (hoshiSet.has(idx)) {
          score += 6 * w.territory;
          if (tag === '行棋') {
            tag = '占角';
            reason = '占据星位/三三等角部要津，兼顾实地与外势';
          }
        }

        // Spacing reward: prefer unoccupied sectors in opening rather than clumping
        const dens = stoneDensity[idx];
        if (dens === 0 && (edgeDist === 2 || edgeDist === 3)) {
          score += 8;
          if (tag === '行棋') {
            tag = '占角';
            reason = '抢占空角或宽阔大场，拓展全局空间';
          }
        } else if (dens >= 4 && !capturesAny && !savePossible && oppGroupsAdj.length === 0) {
          score -= 8;
        }
      } else if (!isEndgame) {
        if (edgeDist === 0 && !capturesAny && !savePossible && oppGroupsAdj.length === 0) {
          score -= 16;
        } else if (edgeDist >= 2 && edgeDist <= 4) {
          score += 5 * w.territory;
        }
      } else {
        // Endgame: boundary moves bordering both sides are good; pure internal fills bad
        if (ownGroupsAdj.length > 0 && oppGroupsAdj.length > 0) {
          score += 11 * w.territory;
          if (tag === '行棋') {
            tag = '收官';
            reason = '边界收官争夺目数';
          }
        } else if (edgeDist <= 1 && oppGroupsAdj.length > 0) {
          score += 8;
        }
      }

      // 8. Penalize playing inside already-safe own cluster (no enemy nearby, surrounded by own stones)
      if (!capturesAny && !savePossible && oppGroupsAdj.length === 0 && diagOpp === 0 && ownGroupsAdj.length === 1 && emptyAdj <= 1) {
        if (ownGroupsAdj[0].libertyCount >= 4) {
          score -= 32;
        }
      }

      // Slight penalty if playing at edge with only 1 empty neighbor and no capture (potential self-atari)
      if (emptyAdj === 0 && ownGroupsAdj.length === 0 && !capturesAny) {
        score -= 50;
      }

      // Slight preference toward action area when score is positive
      if (state.lastMove && !state.lastMove.pass && state.lastMove.row >= 0) {
        const distLast = Math.abs(r - state.lastMove.row) + Math.abs(c - state.lastMove.col);
        if (distLast <= 3 && !isOpening) {
          score += 4;
        }
      }

      candidates.push({ row: r, col: c, score, tag, reason });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

function verifyTopCandidates(state, color, candidates, limit = 18, checkOppResponse = true) {
  const opp = opponent(color);
  const verified = [];
  const slice = candidates.slice(0, limit);

  for (const cand of slice) {
    const res = playMove(state, cand.row, cand.col, color);
    if (!res.ok) continue;

    let adjusted = cand.score;

    // Check own resulting liberties after play
    if (res.ownLiberties === 1 && res.captured.length === 0) {
      // Check if it put an adjacent enemy group in atari (potential snapback / forcing move)
      const { groups, groupMap } = getAllGroups(res.state);
      const neighbors = getNeighbors(cand.row, cand.col, state.size);
      let enemyInAtari = false;
      for (const [nr, nc] of neighbors) {
        const idx = nr * state.size + nc;
        if (res.state.grid[idx] === opp) {
          const og = groups[groupMap[idx]];
          if (og && og.libertyCount === 1 && og.stones.length >= 2) {
            enemyInAtari = true;
          }
        }
      }
      if (!enemyInAtari) {
        adjusted -= 105; // Self-atari blunder!
      } else {
        adjusted -= 18;
      }
    } else if (checkOppResponse && res.ownLiberties >= 2) {
      // 1-ply sanity check: does opponent now have an immediate big capture that wasn't already unavoidable?
      const { groups } = getAllGroups(res.state);
      let maxOwnAtari = 0;
      for (const g of groups) {
        if (g.color === color && g.libertyCount === 1) {
          maxOwnAtari = Math.max(maxOwnAtari, g.stones.length);
        }
      }
      if (maxOwnAtari >= 2 && res.captured.length === 0) {
        adjusted -= maxOwnAtari * 10;
      }
    }

    verified.push({
      row: cand.row,
      col: cand.col,
      label: coordToLabel(cand.row, cand.col, state.size),
      score: Math.round(adjusted * 10) / 10,
      tag: cand.tag,
      reason: cand.reason,
      capturedCount: res.captured.length,
      ownLiberties: res.ownLiberties
    });
  }

  verified.sort((a, b) => b.score - a.score);
  return verified;
}

export function getCoachSuggestions(state, color = state.turn, count = 3) {
  const quick = quickEvaluateAllPoints(state, color, 'balanced');
  const verified = verifyTopCandidates(state, color, quick, 20, true);
  return verified.filter((m) => m.score > -20).slice(0, count);
}

export function chooseMove(state, color = state.turn, options = {}) {
  const { difficulty = 'novice', style = 'balanced' } = options;
  const quick = quickEvaluateAllPoints(state, color, style);

  if (quick.length === 0) {
    return { pass: true, reason: '棋盘已无合适落子点' };
  }

  const checkDepth = difficulty === 'intermediate' ? 20 : difficulty === 'novice' ? 16 : 12;
  const verified = verifyTopCandidates(state, color, quick, checkDepth, difficulty !== 'beginner');

  if (verified.length === 0) {
    return { pass: true, reason: '无合法有效落子点' };
  }

  const best = verified[0];
  const lateGame = state.moveCount > state.size * state.size * 0.55;
  if ((state.consecutivePasses >= 1 && best.score < 5) || (lateGame && best.score < 1)) {
    return { pass: true, reason: '大局已定，选择停一手（Pass）' };
  }

  let picked = best;

  if (difficulty === 'intermediate') {
    // Pick top move; slight variety among near-tied opening moves (within 1.5 pts)
    const nearBest = verified.filter((m) => best.score - m.score <= 1.4);
    picked = nearBest[Math.floor(Math.random() * nearBest.length)];
  } else if (difficulty === 'novice') {
    // Pick among top 3 within 14 pts of best
    const pool = verified.slice(0, 3).filter((m) => best.score - m.score <= 14);
    picked = pool[Math.floor(Math.random() * pool.length)] || best;
  } else {
    // beginner: pick among top 6 avoiding extreme negative moves
    const pool = verified.slice(0, 6).filter((m) => m.score > -25 && best.score - m.score <= 28);
    picked = pool[Math.floor(Math.random() * pool.length)] || best;
  }

  return {
    pass: false,
    row: picked.row,
    col: picked.col,
    label: picked.label,
    score: picked.score,
    tag: picked.tag,
    reason: picked.reason
  };
}
