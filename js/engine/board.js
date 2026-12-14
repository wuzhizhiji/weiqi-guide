// Core Go Rules Engine (9x9, 13x13, 19x19) - Pure ES Module

export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

export const COL_LETTERS = 'ABCDEFGHJKLMNOPQRST'; // Skips 'I' by Go convention

export function opponent(color) {
  return color === BLACK ? WHITE : BLACK;
}

export function defaultKomi(size) {
  if (size <= 9) return 5.5;
  if (size <= 13) return 6.5;
  return 7.5;
}

export function coordToLabel(row, col, size) {
  if (row < 0 || row >= size || col < 0 || col >= size) return 'PASS';
  return `${COL_LETTERS[col]}${size - row}`;
}

export function labelToCoord(label, size) {
  if (!label || typeof label !== 'string') return null;
  const trimmed = label.trim().toUpperCase();
  if (trimmed === 'PASS') return { pass: true };
  const colChar = trimmed[0];
  const col = COL_LETTERS.indexOf(colChar);
  const num = parseInt(trimmed.slice(1), 10);
  if (col < 0 || Number.isNaN(num)) return null;
  const row = size - num;
  if (row < 0 || row >= size) return null;
  return { row, col };
}

export function getHoshiPoints(size) {
  if (size === 9) {
    return [
      [2, 2], [2, 6],
      [4, 4],
      [6, 2], [6, 6]
    ];
  }
  if (size === 13) {
    return [
      [3, 3], [3, 9],
      [6, 6],
      [9, 3], [9, 9]
    ];
  }
  if (size === 19) {
    return [
      [3, 3], [3, 9], [3, 15],
      [9, 3], [9, 9], [9, 15],
      [15, 3], [15, 9], [15, 15]
    ];
  }
  return [];
}

export function gridToHash(grid) {
  let out = '';
  for (let i = 0; i < grid.length; i++) {
    out += grid[i];
  }
  return out;
}

export function createBoard(size = 9, komi = defaultKomi(size)) {
  const grid = new Uint8Array(size * size);
  return {
    size,
    komi,
    grid,
    turn: BLACK,
    captures: { [BLACK]: 0, [WHITE]: 0 },
    koPoint: null,
    prevHash: null,
    currentHash: gridToHash(grid),
    moveCount: 0,
    consecutivePasses: 0,
    lastMove: null
  };
}

export function cloneBoard(state) {
  return {
    size: state.size,
    komi: state.komi,
    grid: state.grid.slice(),
    turn: state.turn,
    captures: { [BLACK]: state.captures[BLACK], [WHITE]: state.captures[WHITE] },
    koPoint: state.koPoint ? [state.koPoint[0], state.koPoint[1]] : null,
    prevHash: state.prevHash,
    currentHash: state.currentHash,
    moveCount: state.moveCount,
    consecutivePasses: state.consecutivePasses,
    lastMove: state.lastMove ? { ...state.lastMove } : null
  };
}

export function createBoardFromSetup(size, blackStones = [], whiteStones = [], turn = BLACK, komi = defaultKomi(size)) {
  const state = createBoard(size, komi);
  for (const [r, c] of blackStones) {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      state.grid[r * size + c] = BLACK;
    }
  }
  for (const [r, c] of whiteStones) {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      state.grid[r * size + c] = WHITE;
    }
  }
  state.turn = turn;
  state.currentHash = gridToHash(state.grid);
  return state;
}

export function getNeighbors(row, col, size) {
  const res = [];
  if (row > 0) res.push([row - 1, col]);
  if (row < size - 1) res.push([row + 1, col]);
  if (col > 0) res.push([row, col - 1]);
  if (col < size - 1) res.push([row, col + 1]);
  return res;
}

export function getGroup(grid, size, startRow, startCol) {
  const color = grid[startRow * size + startCol];
  if (color === EMPTY) return null;

  const visited = new Uint8Array(size * size);
  const libSeen = new Uint8Array(size * size);
  const stack = [[startRow, startCol]];
  visited[startRow * size + startCol] = 1;

  const stones = [];
  const liberties = [];

  while (stack.length > 0) {
    const [r, c] = stack.pop();
    stones.push([r, c]);

    const neighbors = getNeighbors(r, c, size);
    for (let i = 0; i < neighbors.length; i++) {
      const [nr, nc] = neighbors[i];
      const nIdx = nr * size + nc;
      const val = grid[nIdx];
      if (val === EMPTY) {
        if (!libSeen[nIdx]) {
          libSeen[nIdx] = 1;
          liberties.push([nr, nc]);
        }
      } else if (val === color && !visited[nIdx]) {
        visited[nIdx] = 1;
        stack.push([nr, nc]);
      }
    }
  }

  return {
    color,
    stones,
    liberties,
    libertyCount: liberties.length
  };
}

export function getAllGroups(state) {
  const { size, grid } = state;
  const total = size * size;
  const groupMap = new Int16Array(total).fill(-1);
  const groups = [];
  const libSeen = new Uint8Array(total);
  let libStamp = 0;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const startIdx = r * size + c;
      const color = grid[startIdx];
      if (color === EMPTY || groupMap[startIdx] !== -1) continue;

      const groupId = groups.length;
      const stones = [];
      const liberties = [];
      const stack = [[r, c]];
      groupMap[startIdx] = groupId;

      // Use unique liberty marker per group without allocating per group
      // Since total <= 361 and groups <= 361, use array mark with groupId + 1
      const mark = groupId + 1;

      while (stack.length > 0) {
        const [cr, cc] = stack.pop();
        stones.push([cr, cc]);
        if (cr > 0) {
          const nIdx = (cr - 1) * size + cc;
          const v = grid[nIdx];
          if (v === EMPTY) {
            if (libSeen[nIdx] !== mark) { libSeen[nIdx] = mark; liberties.push([cr - 1, cc]); }
          } else if (v === color && groupMap[nIdx] === -1) {
            groupMap[nIdx] = groupId;
            stack.push([cr - 1, cc]);
          }
        }
        if (cr < size - 1) {
          const nIdx = (cr + 1) * size + cc;
          const v = grid[nIdx];
          if (v === EMPTY) {
            if (libSeen[nIdx] !== mark) { libSeen[nIdx] = mark; liberties.push([cr + 1, cc]); }
          } else if (v === color && groupMap[nIdx] === -1) {
            groupMap[nIdx] = groupId;
            stack.push([cr + 1, cc]);
          }
        }
        if (cc > 0) {
          const nIdx = cr * size + (cc - 1);
          const v = grid[nIdx];
          if (v === EMPTY) {
            if (libSeen[nIdx] !== mark) { libSeen[nIdx] = mark; liberties.push([cr, cc - 1]); }
          } else if (v === color && groupMap[nIdx] === -1) {
            groupMap[nIdx] = groupId;
            stack.push([cr, cc - 1]);
          }
        }
        if (cc < size - 1) {
          const nIdx = cr * size + (cc + 1);
          const v = grid[nIdx];
          if (v === EMPTY) {
            if (libSeen[nIdx] !== mark) { libSeen[nIdx] = mark; liberties.push([cr, cc + 1]); }
          } else if (v === color && groupMap[nIdx] === -1) {
            groupMap[nIdx] = groupId;
            stack.push([cr, cc + 1]);
          }
        }
      }

      groups.push({
        id: groupId,
        color,
        stones,
        liberties,
        libertyCount: liberties.length
      });
      libStamp++;
    }
  }

  void libStamp;
  return { groups, groupMap };
}

export function isSinglePointEye(grid, size, row, col, color) {
  if (grid[row * size + col] !== EMPTY) return false;
  const neighbors = getNeighbors(row, col, size);
  for (const [nr, nc] of neighbors) {
    if (grid[nr * size + nc] !== color) return false;
  }
  // Check diagonals to distinguish true eye from false eye
  const diags = [
    [row - 1, col - 1],
    [row - 1, col + 1],
    [row + 1, col - 1],
    [row + 1, col + 1]
  ];
  let totalDiag = 0;
  let enemyOrOff = 0;
  for (const [dr, dc] of diags) {
    if (dr < 0 || dr >= size || dc < 0 || dc >= size) continue;
    totalDiag++;
    const val = grid[dr * size + dc];
    if (val === opponent(color)) enemyOrOff++;
  }
  const onEdge = row === 0 || row === size - 1 || col === 0 || col === size - 1;
  if (onEdge) {
    return enemyOrOff === 0;
  }
  return enemyOrOff <= 1 && totalDiag >= 3;
}

function tryBuildNextGrid(state, row, col, color) {
  const { size, grid } = state;
  if (row < 0 || row >= size || col < 0 || col >= size) {
    return { ok: false, reason: 'out_of_bounds' };
  }
  const idx = row * size + col;
  if (grid[idx] !== EMPTY) {
    return { ok: false, reason: 'occupied' };
  }

  const nextGrid = grid.slice();
  nextGrid[idx] = color;

  const opp = opponent(color);
  const neighbors = getNeighbors(row, col, size);
  const captured = [];
  const capturedSet = new Uint8Array(size * size);

  // 1. Capture adjacent opponent groups with 0 liberties FIRST (allows snapback/throw-in)
  for (let i = 0; i < neighbors.length; i++) {
    const [nr, nc] = neighbors[i];
    const nIdx = nr * size + nc;
    if (nextGrid[nIdx] === opp && !capturedSet[nIdx]) {
      const grp = getGroup(nextGrid, size, nr, nc);
      if (grp && grp.libertyCount === 0) {
        for (const [sr, sc] of grp.stones) {
          const sIdx = sr * size + sc;
          nextGrid[sIdx] = EMPTY;
          capturedSet[sIdx] = 1;
          captured.push([sr, sc]);
        }
      }
    }
  }

  // 2. Check own group liberties after captures
  const ownGroup = getGroup(nextGrid, size, row, col);
  if (!ownGroup || ownGroup.libertyCount === 0) {
    return { ok: false, reason: 'suicide' };
  }

  // 3. Enforce simple ko rule
  const nextHash = gridToHash(nextGrid);
  if (state.prevHash !== null && nextHash === state.prevHash) {
    return { ok: false, reason: 'ko' };
  }

  let koPoint = null;
  if (captured.length === 1 && ownGroup.stones.length === 1 && ownGroup.libertyCount === 1) {
    koPoint = [captured[0][0], captured[0][1]];
  }

  return {
    ok: true,
    nextGrid,
    nextHash,
    captured,
    koPoint,
    ownGroup
  };
}

export function isLegalMove(state, row, col, color = state.turn) {
  const res = tryBuildNextGrid(state, row, col, color);
  return res.ok ? { legal: true } : { legal: false, reason: res.reason };
}

export function playMove(state, row, col, color = state.turn) {
  const res = tryBuildNextGrid(state, row, col, color);
  if (!res.ok) {
    return { ok: false, reason: res.reason, captured: [] };
  }

  const nextState = {
    size: state.size,
    komi: state.komi,
    grid: res.nextGrid,
    turn: opponent(color),
    captures: {
      [BLACK]: state.captures[BLACK] + (color === BLACK ? res.captured.length : 0),
      [WHITE]: state.captures[WHITE] + (color === WHITE ? res.captured.length : 0)
    },
    koPoint: res.koPoint,
    prevHash: state.currentHash,
    currentHash: res.nextHash,
    moveCount: state.moveCount + 1,
    consecutivePasses: 0,
    lastMove: {
      row,
      col,
      color,
      capturedCount: res.captured.length,
      pass: false
    }
  };

  return {
    ok: true,
    state: nextState,
    captured: res.captured,
    ownLiberties: res.ownGroup.libertyCount
  };
}

export function passTurn(state, color = state.turn) {
  const nextState = {
    size: state.size,
    komi: state.komi,
    grid: state.grid.slice(),
    turn: opponent(color),
    captures: { [BLACK]: state.captures[BLACK], [WHITE]: state.captures[WHITE] },
    koPoint: null,
    prevHash: null,
    currentHash: state.currentHash,
    moveCount: state.moveCount + 1,
    consecutivePasses: state.consecutivePasses + 1,
    lastMove: {
      row: -1,
      col: -1,
      color,
      capturedCount: 0,
      pass: true
    }
  };
  return { ok: true, state: nextState };
}

export function estimateInfluence(state) {
  const { size, grid } = state;
  const total = size * size;
  const { groups, groupMap } = getAllGroups(state);

  let pot = new Float32Array(total);
  let hasStones = false;

  for (let i = 0; i < total; i++) {
    const v = grid[i];
    if (v === EMPTY) continue;
    hasStones = true;
    const g = groups[groupMap[i]];
    const strength = g.libertyCount === 1 ? 14 : g.libertyCount === 2 ? 46 : 64;
    pot[i] = v === BLACK ? strength : -strength;
  }

  if (!hasStones) {
    return {
      influence: pot,
      blackEst: 0,
      whiteEst: 0,
      lead: -state.komi
    };
  }

  // Detect completely enclosed territories (only bordered by one color)
  const enclosedOwner = new Uint8Array(total);
  const visited = new Uint8Array(total);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const startIdx = r * size + c;
      if (grid[startIdx] !== EMPTY || visited[startIdx]) continue;
      const region = [];
      const stack = [[r, c]];
      visited[startIdx] = 1;
      let touchesB = false;
      let touchesW = false;
      while (stack.length > 0) {
        const [cr, cc] = stack.pop();
        region.push(cr * size + cc);
        for (const [nr, nc] of getNeighbors(cr, cc, size)) {
          const nIdx = nr * size + nc;
          const v = grid[nIdx];
          if (v === BLACK) touchesB = true;
          else if (v === WHITE) touchesW = true;
          else if (!visited[nIdx]) {
            visited[nIdx] = 1;
            stack.push([nr, nc]);
          }
        }
      }
      if (touchesB && !touchesW && region.length < total * 0.55) {
        for (const idx of region) enclosedOwner[idx] = BLACK;
      } else if (touchesW && !touchesB && region.length < total * 0.55) {
        for (const idx of region) enclosedOwner[idx] = WHITE;
      }
    }
  }

  // 6-pass spatial diffusion for open areas
  let nextPot = new Float32Array(total);
  for (let iter = 0; iter < 6; iter++) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        const v = grid[idx];
        if (v !== EMPTY) {
          const g = groups[groupMap[idx]];
          const base = g.libertyCount === 1 ? 14 : g.libertyCount === 2 ? 46 : 64;
          nextPot[idx] = v === BLACK ? base : -base;
          continue;
        }
        let sum = pot[idx] * 0.35;
        let count = 0;
        if (r > 0) { sum += pot[(r - 1) * size + c]; count++; }
        if (r < size - 1) { sum += pot[(r + 1) * size + c]; count++; }
        if (c > 0) { sum += pot[r * size + (c - 1)]; count++; }
        if (c < size - 1) { sum += pot[r * size + (c + 1)]; count++; }
        nextPot[idx] = sum / (count + 0.35);
      }
    }
    const tmp = pot;
    pot = nextPot;
    nextPot = tmp;
  }

  const influence = new Float32Array(total);
  let blackEst = 0;
  let whiteEst = 0;

  for (let i = 0; i < total; i++) {
    const v = grid[i];
    if (v === BLACK) {
      influence[i] = 1;
      blackEst += 1;
    } else if (v === WHITE) {
      influence[i] = -1;
      whiteEst += 1;
    } else if (enclosedOwner[i] === BLACK) {
      influence[i] = 0.95;
      blackEst += 1;
    } else if (enclosedOwner[i] === WHITE) {
      influence[i] = -0.95;
      whiteEst += 1;
    } else {
      const norm = Math.max(-1, Math.min(1, pot[i] / 22));
      influence[i] = norm;
      if (norm > 0.25) blackEst += Math.min(1, norm);
      else if (norm < -0.25) whiteEst += Math.min(1, -norm);
    }
  }

  blackEst = Math.round(blackEst * 10) / 10;
  whiteEst = Math.round(whiteEst * 10) / 10;
  const lead = Math.round((blackEst - whiteEst - state.komi) * 10) / 10;

  return {
    influence,
    blackEst,
    whiteEst,
    lead
  };
}

export function computeFinalScore(state, deadKeys = null) {
  const { size, grid, komi } = state;
  const total = size * size;
  const working = grid.slice();

  if (deadKeys && deadKeys.size > 0) {
    for (const key of deadKeys) {
      const [r, c] = key.split(',').map(Number);
      if (r >= 0 && r < size && c >= 0 && c < size) {
        working[r * size + c] = EMPTY;
      }
    }
  }

  let blackStones = 0;
  let whiteStones = 0;
  let blackTerritory = 0;
  let whiteTerritory = 0;
  const ownerGrid = new Uint8Array(total);
  const visited = new Uint8Array(total);

  for (let i = 0; i < total; i++) {
    if (working[i] === BLACK) {
      blackStones++;
      ownerGrid[i] = BLACK;
    } else if (working[i] === WHITE) {
      whiteStones++;
      ownerGrid[i] = WHITE;
    }
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const startIdx = r * size + c;
      if (working[startIdx] !== EMPTY || visited[startIdx]) continue;

      const region = [];
      const stack = [[r, c]];
      visited[startIdx] = 1;
      let touchesBlack = false;
      let touchesWhite = false;

      while (stack.length > 0) {
        const [cr, cc] = stack.pop();
        region.push(cr * size + cc);
        const neighbors = getNeighbors(cr, cc, size);
        for (let i = 0; i < neighbors.length; i++) {
          const [nr, nc] = neighbors[i];
          const nIdx = nr * size + nc;
          const v = working[nIdx];
          if (v === BLACK) {
            touchesBlack = true;
          } else if (v === WHITE) {
            touchesWhite = true;
          } else if (!visited[nIdx]) {
            visited[nIdx] = 1;
            stack.push([nr, nc]);
          }
        }
      }

      if (touchesBlack && !touchesWhite) {
        blackTerritory += region.length;
        for (const idx of region) ownerGrid[idx] = BLACK;
      } else if (touchesWhite && !touchesBlack) {
        whiteTerritory += region.length;
        for (const idx of region) ownerGrid[idx] = WHITE;
      }
    }
  }

  const blackScore = blackStones + blackTerritory;
  const whiteScore = whiteStones + whiteTerritory;
  const diff = blackScore - whiteScore - komi;
  const winner = diff > 0 ? BLACK : WHITE;
  const margin = Math.abs(diff);

  return {
    blackStones,
    blackTerritory,
    blackScore,
    whiteStones,
    whiteTerritory,
    whiteScore,
    komi,
    diff,
    winner,
    margin,
    ownerGrid
  };
}

export function replayMoves(boardSize, moves, komi = defaultKomi(boardSize)) {
  let state = createBoard(boardSize, komi);
  const snapshots = [cloneBoard(state)];

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    if (m.pass) {
      const res = passTurn(state, m.color || state.turn);
      state = res.state;
    } else {
      const res = playMove(state, m.row, m.col, m.color || state.turn);
      if (res.ok) {
        state = res.state;
      } else {
        // Fallback pass if malformed history entry
        state = passTurn(state, m.color || state.turn).state;
      }
    }
    snapshots.push(cloneBoard(state));
  }

  return { finalState: state, snapshots };
}

function escapeSgfText(str) {
  return String(str || '').replace(/\\/g, '\\\\').replace(/\]/g, '\\]');
}

export function exportToSGF(gameRecord, reasonLookup = null, methodLookup = null) {
  const size = gameRecord.boardSize || 9;
  const komi = gameRecord.komi ?? defaultKomi(size);
  const pb = gameRecord.playerColor === BLACK ? '研习者' : 'AI陪练';
  const pw = gameRecord.playerColor === WHITE ? '研习者' : 'AI陪练';
  const dateStr = (gameRecord.createdAt || new Date().toISOString()).slice(0, 10);

  let sgf = `(;GM[1]FF[4]CA[UTF-8]AP[SuShiGo:1.0]SZ[${size}]KM[${komi}]PB[${pb}]PW[${pw}]DT[${dateStr}]`;
  if (gameRecord.resultText) {
    sgf += `RE[${escapeSgfText(gameRecord.resultText)}]`;
  }

  for (const m of (gameRecord.moves || [])) {
    const tag = m.color === WHITE ? 'W' : 'B';
    const coord = m.pass ? '' : String.fromCharCode(97 + m.col) + String.fromCharCode(97 + m.row);
    sgf += `;${tag}[${coord}]`;

    const parts = [];
    if (m.reasonId) {
      const label = reasonLookup ? reasonLookup(m.reasonId) : m.reasonId;
      parts.push(`意图:${label}`);
    }
    if (m.methodId) {
      const label = methodLookup ? methodLookup(m.methodId) : m.methodId;
      parts.push(`手法:${label}`);
    }
    if (m.note) {
      parts.push(m.note);
    }
    if (parts.length > 0) {
      sgf += `C[${escapeSgfText(parts.join(' | '))}]`;
    }
  }

  sgf += ')';
  return sgf;
}
