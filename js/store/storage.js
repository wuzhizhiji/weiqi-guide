// Persistent LocalStorage Store & Sample Annotated Game Seeder

import { BLACK, WHITE, defaultKomi } from '../engine/board.js';

const STORAGE_KEY = 'sushi_go_v1';

// Pre-seeded realistic 9x9 annotated sample game so Quick Review & Bias Stats work immediately
export function createSampleGame() {
  return {
    id: 'sample_game_01',
    isSample: true,
    title: '示例对局 · 9路入门演练',
    boardSize: 9,
    komi: 5.5,
    playerColor: BLACK,
    difficulty: 'novice',
    style: 'balanced',
    resultText: '示范对局（白胜 4.5 目）',
    createdAt: '2026-12-10T10:30:00.000Z',
    moves: [
      { color: BLACK, row: 2, col: 2, reasonId: 'corner', methodId: 'approach', note: '先占左上角三三试探实地' },
      { color: WHITE, row: 6, col: 6 },
      { color: BLACK, row: 0, col: 6, reasonId: 'corner', methodId: 'approach', note: '想抢右上角边路空' }, // Mistake: 1st line opening
      { color: WHITE, row: 2, col: 6 },
      { color: BLACK, row: 4, col: 4, reasonId: 'territory', methodId: 'extension', note: '抢占天元控制中腹' },
      { color: WHITE, row: 6, col: 2 },
      { color: BLACK, row: 3, col: 5, reasonId: 'attack', methodId: 'probe', note: '靠近右上白棋试探' },
      { color: WHITE, row: 3, col: 6 },
      { color: BLACK, row: 4, col: 5, reasonId: 'attack', methodId: 'hane', note: '继续向前扳长压迫' },
      { color: WHITE, row: 4, col: 6 },
      { color: BLACK, row: 5, col: 5, reasonId: 'attack', methodId: 'cut', note: '切断白棋向中腹联络' },
      { color: WHITE, row: 5, col: 6 },
      { color: BLACK, row: 3, col: 4, reasonId: 'defend', methodId: 'connect_shape', note: '稳固自己中腹形状' },
      { color: WHITE, row: 2, col: 5 },
      { color: BLACK, row: 6, col: 4, reasonId: 'territory', methodId: 'extension', note: '顺势围下边空' },
      { color: WHITE, row: 3, col: 7 },
      { color: BLACK, row: 1, col: 5, reasonId: 'attack', methodId: 'atari', note: '想叫吃白 F7 一子' }, // Self-atari next to W[2,5],[2,6],[3,6]? Wait [1,5] touches [2,5](W) and has [0,5],[1,4],[1,6]
      { color: WHITE, row: 2, col: 4 },
      { color: BLACK, row: 1, col: 6, reasonId: 'capture', methodId: 'atari', note: '紧气想吃上面白棋' },
      { color: WHITE, row: 1, col: 4 },
      { color: BLACK, row: 5, col: 4, reasonId: 'connect', methodId: 'connect_shape', note: '补强下方联络' },
      { color: WHITE, row: 0, col: 5 },
      { color: BLACK, row: 2, col: 3, reasonId: 'defend', methodId: 'connect_shape', note: '忽略上方 F8 已剩一口气，去补左边' }, // Missed save on [1,5]-[1,6]?
      { color: WHITE, row: 0, col: 4 }
    ]
  };
}

function getDefaultData() {
  return {
    version: 1,
    completedLessons: [],
    completedScenarios: [],
    solvedPuzzles: [],
    wrongBook: [],
    games: [createSampleGame()],
    prefs: {
      showLiberties: false,
      showTerritory: false,
      showMoveNumbers: false,
      mobileConfirm: false,
      soundEnabled: true,
      defaultDifficulty: 'novice',
      defaultStyle: 'balanced',
      defaultBoardSize: 9
    }
  };
}

function normalizeData(raw) {
  const def = getDefaultData();
  if (!raw || typeof raw !== 'object') return def;

  return {
    version: 1,
    completedLessons: Array.isArray(raw.completedLessons) ? [...new Set(raw.completedLessons)] : [],
    completedScenarios: Array.isArray(raw.completedScenarios) ? [...new Set(raw.completedScenarios)] : [],
    solvedPuzzles: Array.isArray(raw.solvedPuzzles) ? [...new Set(raw.solvedPuzzles)] : [],
    wrongBook: Array.isArray(raw.wrongBook) ? [...new Set(raw.wrongBook)] : [],
    games: Array.isArray(raw.games) && raw.games.length > 0 ? raw.games : def.games,
    prefs: {
      ...def.prefs,
      ...(raw.prefs && typeof raw.prefs === 'object' ? raw.prefs : {})
    }
  };
}

let stateCache = null;
const listeners = new Set();

export function loadStore() {
  if (stateCache) return stateCache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      stateCache = getDefaultData();
      saveStore(stateCache);
    } else {
      stateCache = normalizeData(JSON.parse(raw));
    }
  } catch {
    stateCache = getDefaultData();
  }
  return stateCache;
}

export function saveStore(next = stateCache) {
  stateCache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateCache));
  } catch {
    // Ignore storage quota errors gracefully
  }
  for (const fn of listeners) {
    try { fn(stateCache); } catch { /* ignore */ }
  }
}

export function subscribeStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function markLessonCompleted(lessonId) {
  const store = loadStore();
  if (!store.completedLessons.includes(lessonId)) {
    store.completedLessons.push(lessonId);
    saveStore(store);
  }
}

export function markScenarioCompleted(scenarioId) {
  const store = loadStore();
  if (!store.completedScenarios.includes(scenarioId)) {
    store.completedScenarios.push(scenarioId);
    saveStore(store);
  }
}

export function recordPuzzleOutcome(puzzleId, solved) {
  const store = loadStore();
  let removedFromWrongBook = false;
  if (solved) {
    if (!store.solvedPuzzles.includes(puzzleId)) {
      store.solvedPuzzles.push(puzzleId);
    }
    const idx = store.wrongBook.indexOf(puzzleId);
    if (idx >= 0) {
      store.wrongBook.splice(idx, 1);
      removedFromWrongBook = true;
    }
  } else {
    if (!store.wrongBook.includes(puzzleId)) {
      store.wrongBook.push(puzzleId);
    }
  }
  saveStore(store);
  return { removedFromWrongBook };
}

export function saveGameRecord(game) {
  const store = loadStore();
  const entry = {
    id: game.id || `game_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    isSample: false,
    title: game.title || `${game.boardSize}路演习对局`,
    boardSize: game.boardSize || 9,
    komi: game.komi ?? defaultKomi(game.boardSize || 9),
    playerColor: game.playerColor || BLACK,
    difficulty: game.difficulty || 'novice',
    style: game.style || 'balanced',
    resultText: game.resultText || '练习结束',
    createdAt: game.createdAt || new Date().toISOString(),
    moves: game.moves || []
  };

  const existingIdx = store.games.findIndex((g) => g.id === entry.id);
  if (existingIdx >= 0) {
    store.games[existingIdx] = entry;
  } else {
    store.games.unshift(entry);
  }
  saveStore(store);
  return entry;
}

export function updateMoveAnnotation(gameId, moveIndex, annotation) {
  const store = loadStore();
  const game = store.games.find((g) => g.id === gameId);
  if (!game || !game.moves[moveIndex]) return false;

  const target = game.moves[moveIndex];
  if (annotation.reasonId !== undefined) target.reasonId = annotation.reasonId || null;
  if (annotation.methodId !== undefined) target.methodId = annotation.methodId || null;
  if (annotation.note !== undefined) target.note = annotation.note || '';

  saveStore(store);
  return true;
}

export function deleteGameRecord(gameId) {
  const store = loadStore();
  store.games = store.games.filter((g) => g.id !== gameId);
  saveStore(store);
}

export function updatePrefs(partial) {
  const store = loadStore();
  store.prefs = { ...store.prefs, ...partial };
  saveStore(store);
  return store.prefs;
}

export function exportBackupJSON() {
  return JSON.stringify(loadStore(), null, 2);
}

export function importBackupJSON(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.games)) {
    throw new Error('备份文件格式不正确，缺少对局数据。');
  }
  const normalized = normalizeData(parsed);
  saveStore(normalized);
  return normalized;
}

export function resetAllData() {
  const def = getDefaultData();
  saveStore(def);
  return def;
}
