import assert from 'node:assert/strict';

import {
  EMPTY, BLACK, WHITE,
  createBoard, createBoardFromSetup, getAllGroups,
  isLegalMove, playMove, passTurn,
  computeFinalScore, estimateInfluence, exportToSGF, coordToLabel
} from '../js/engine/board.js';
import { chooseMove, getCoachSuggestions } from '../js/engine/ai.js';
import { analyzeGame, buildReviewPrompt, aggregateBiasStats } from '../js/engine/review.js';
import { LESSONS } from '../js/data/lessons.js';
import { SCENARIOS } from '../js/data/scenarios.js';
import { PUZZLES } from '../js/data/puzzles.js';

function checkNoOverlapOrDead(size, black, white, label) {
  const seen = new Set();
  for (const [r, c] of black) {
    assert(r >= 0 && r < size && c >= 0 && c < size, `${label}: black [${r},${c}] out of bounds`);
    const k = `${r},${c}`;
    assert(!seen.has(k), `${label}: duplicate stone at ${k}`);
    seen.add(k);
  }
  for (const [r, c] of white) {
    assert(r >= 0 && r < size && c >= 0 && c < size, `${label}: white [${r},${c}] out of bounds`);
    const k = `${r},${c}`;
    assert(!seen.has(k), `${label}: overlap/duplicate stone at ${k}`);
    seen.add(k);
  }
  const board = createBoardFromSetup(size, black, white, BLACK);
  const { groups } = getAllGroups(board);
  for (const g of groups) {
    assert(g.libertyCount > 0, `${label}: initial group of color ${g.color} at [${g.stones[0]}] has 0 liberties!`);
  }
  return board;
}

console.log('1. Testing core Go rules engine...');
{
  // Capture single stone
  let b = createBoardFromSetup(9, [[3, 4], [4, 3], [4, 5]], [[4, 4]], BLACK);
  let res = playMove(b, 5, 4, BLACK);
  assert(res.ok, 'Capture move should succeed');
  assert.equal(res.captured.length, 1);
  assert.equal(res.state.grid[4 * 9 + 4], EMPTY);
  assert.equal(res.state.captures[BLACK], 1);

  // Suicide forbidden
  const bSuic = createBoardFromSetup(9, [[1, 2], [3, 2], [2, 1], [2, 3]], [], WHITE);
  assert.equal(isLegalMove(bSuic, 2, 2, WHITE).legal, false);
  assert.equal(isLegalMove(bSuic, 2, 2, WHITE).reason, 'suicide');

  // Capture-beats-suicide (snapback legality)
  const bSnap = createBoardFromSetup(9, [[3, 4], [4, 3], [4, 5]], [[4, 4], [5, 3], [5, 5], [6, 4]], BLACK);
  const snapRes = playMove(bSnap, 5, 4, BLACK);
  assert(snapRes.ok, 'Capture-beats-suicide must be legal');
  assert.equal(snapRes.captured.length, 1);

  // Ko rule: cannot immediately recapture single ko stone
  let bKo = createBoardFromSetup(9, [[3, 4], [4, 3], [5, 4]], [[4, 4], [3, 5], [4, 6], [5, 5]], BLACK);
  const k1 = playMove(bKo, 4, 5, BLACK);
  assert(k1.ok && k1.captured.length === 1);
  assert.deepEqual(k1.state.koPoint, [4, 4]);
  const illegalKo = isLegalMove(k1.state, 4, 4, WHITE);
  assert.equal(illegalKo.legal, false);
  assert.equal(illegalKo.reason, 'ko');

  // Ko threat allows recapture afterward
  const k2 = playMove(k1.state, 1, 1, WHITE);
  assert(k2.ok);
  const k3 = playMove(k2.state, 1, 2, BLACK);
  assert(k3.ok);
  const legalRecapture = playMove(k3.state, 4, 4, WHITE);
  assert(legalRecapture.ok && legalRecapture.captured.length === 1);

  // Empty board scoring should count 0 territory for both
  const emptyScore = computeFinalScore(createBoard(9));
  assert.equal(emptyScore.blackScore, 0);
  assert.equal(emptyScore.whiteScore, 0);
  assert.equal(emptyScore.winner, WHITE);

  // Divided board scoring
  const divB = [];
  const divW = [];
  for (let r = 0; r < 9; r++) {
    divB.push([r, 3]);
    divW.push([r, 5]);
  }
  const bDiv = createBoardFromSetup(9, divB, divW, BLACK);
  const divScore = computeFinalScore(bDiv);
  assert.equal(divScore.blackStones, 9);
  assert.equal(divScore.blackTerritory, 27);
  assert.equal(divScore.whiteStones, 9);
  assert.equal(divScore.whiteTerritory, 27);

  // Influence check
  const inf = estimateInfluence(bDiv);
  assert(inf.blackEst > 25 && inf.whiteEst > 25);

  // SGF export
  const sgf = exportToSGF({
    boardSize: 9,
    komi: 5.5,
    playerColor: BLACK,
    resultText: '测试',
    moves: [{ color: BLACK, row: 2, col: 2, reasonId: 'corner', methodId: 'approach', note: '占角' }]
  });
  assert(sgf.includes('SZ[9]') && sgf.includes(';B[cc]') && sgf.includes('占角'));
}

console.log('2. Verifying all 12 micro-lessons...');
assert.equal(LESSONS.length, 12);
for (const lesson of LESSONS) {
  assert(lesson.steps.length >= 1, `Lesson ${lesson.id} has no steps`);
  for (let i = 0; i < lesson.steps.length; i++) {
    const step = lesson.steps[i];
    const board = checkNoOverlapOrDead(lesson.boardSize, step.black || [], step.white || [], `${lesson.id}#${i}`);
    board.turn = step.turn || BLACK;
    if (step.highlights) {
      for (const h of step.highlights) {
        assert(h.row >= 0 && h.row < lesson.boardSize && h.col >= 0 && h.col < lesson.boardSize, `${lesson.id}#${i} highlight out of bounds`);
      }
    }
    if (step.interactive) {
      assert(Array.isArray(step.expectedMoves) && step.expectedMoves.length > 0, `${lesson.id}#${i} missing expectedMoves`);
      for (const [er, ec] of step.expectedMoves) {
        const leg = isLegalMove(board, er, ec, step.turn || BLACK);
        assert(leg.legal, `${lesson.id}#${i} expectedMove [${er},${ec}] illegal: ${leg.reason}`);
      }
    }
  }
}

console.log('3. Verifying all 8 strategy drill scenarios...');
assert.equal(SCENARIOS.length, 8);
for (const sc of SCENARIOS) {
  const board = checkNoOverlapOrDead(sc.boardSize, sc.setup.black, sc.setup.white, sc.id);
  board.turn = sc.setup.turn || BLACK;
  let hasOptimalDone = false;
  for (const [key, branch] of Object.entries(sc.tree)) {
    const [r, c] = key.split(',').map(Number);
    const res = playMove(board, r, c, board.turn);
    assert(res.ok, `${sc.id} branch [${key}] illegal: ${res.reason}`);
    if (branch.reply) {
      const [rr, rc] = branch.reply;
      const rep = playMove(res.state, rr, rc, res.state.turn);
      assert(rep.ok, `${sc.id} branch [${key}] reply [${branch.reply}] illegal: ${rep.reason}`);
    }
    if (branch.quality === 'optimal' && branch.done) hasOptimalDone = true;
  }
  assert(hasOptimalDone, `${sc.id} must have at least one optimal completed branch`);
}

console.log('4. Verifying all 20 tiered puzzles...');
assert.equal(PUZZLES.length, 20);
function verifyPuzzleNode(puzzle, board, node, depth = 0, totalCap = 0) {
  let foundSolved = false;
  for (const [key, entry] of Object.entries(node)) {
    const [r, c] = key.split(',').map(Number);
    const res = playMove(board, r, c, puzzle.playerColor || BLACK);
    assert(res.ok, `${puzzle.id} depth=${depth} move [${key}] (${coordToLabel(r, c, puzzle.boardSize)}) illegal: ${res.reason}`);
    const capSoFar = totalCap + res.captured.length;
    if (entry.status === 'solved') {
      if (['p01_gate_capture', 'p02_double_atari', 'p03_edge_hug', 'p04_corner_snapback', 'p05_connect_and_die', 'p08_snapback_center', 'p09_under_the_stone_atari', 'p16_semeai_race'].includes(puzzle.id)) {
        assert(capSoFar >= 1, `${puzzle.id} solved path [${key}] should capture opponent stones, captured=${capSoFar}`);
      }
      foundSolved = true;
    } else if (entry.status === 'continue') {
      assert(entry.reply && entry.next, `${puzzle.id} continue node [${key}] missing reply or next`);
      const [rr, rc] = entry.reply;
      const repRes = playMove(res.state, rr, rc, res.state.turn);
      assert(repRes.ok, `${puzzle.id} depth=${depth} reply [${rr},${rc}] illegal: ${repRes.reason}`);
      const subSolved = verifyPuzzleNode(puzzle, repRes.state, entry.next, depth + 1, capSoFar);
      if (subSolved) foundSolved = true;
    }
  }
  return foundSolved;
}
for (const p of PUZZLES) {
  const board = checkNoOverlapOrDead(p.boardSize, p.setup.black, p.setup.white, p.id);
  const okSolved = verifyPuzzleNode(p, board, p.tree);
  assert(okSolved, `Puzzle ${p.id} has no reachable 'solved' path!`);
}

console.log('5. Verifying AI speed, legality, and tactical sanity across 9/13/19...');
for (const size of [9, 13, 19]) {
  for (const difficulty of ['beginner', 'novice', 'intermediate']) {
    for (const style of ['balanced', 'aggressive', 'territorial']) {
      let b = createBoard(size);
      b = playMove(b, 2, 2, BLACK).state;
      const t0 = performance.now();
      const move = chooseMove(b, WHITE, { difficulty, style });
      const dt = performance.now() - t0;
      assert(!move.pass, `AI should not pass on move 2 (${size}x${size})`);
      assert(isLegalMove(b, move.row, move.col, WHITE).legal, `AI returned illegal move`);
      assert(dt < 300, `AI too slow on ${size}x${size} (${difficulty}/${style}): ${dt.toFixed(1)}ms`);
    }
  }
}

// Verify AI takes obvious immediate capture
{
  const bCap = createBoardFromSetup(9, [[3, 4], [4, 3], [4, 5]], [[4, 4]], BLACK);
  const aiMove = chooseMove(bCap, BLACK, { difficulty: 'intermediate' });
  assert.equal(aiMove.row, 5);
  assert.equal(aiMove.col, 4);
}

// Verify AI never fills own true single-point eye when other safe moves exist
{
  const bEye = createBoardFromSetup(
    9,
    [[0, 1], [1, 0], [1, 1], [1, 2], [0, 3], [1, 3]],
    [[4, 4]],
    BLACK
  );
  for (let i = 0; i < 8; i++) {
    const m = chooseMove(bEye, BLACK, { difficulty: 'beginner' });
    assert(!(m.row === 0 && m.col === 0), 'AI must not fill own true eye [0,0]');
    assert(!(m.row === 0 && m.col === 2), 'AI must not fill own true eye [0,2]');
  }
}

import { createSampleGame } from '../js/store/storage.js';

console.log('6. Verifying Quick Review analyzer, Prompt builder & Bias aggregator...');
{
  const sampleGame = createSampleGame();
  let sb = createBoard(sampleGame.boardSize, sampleGame.komi);
  for (let i = 0; i < sampleGame.moves.length; i++) {
    const m = sampleGame.moves[i];
    const r = playMove(sb, m.row, m.col, m.color);
    assert(r.ok, `Sample game move #${i + 1} [${m.row},${m.col}] illegal: ${r.reason}`);
    sb = r.state;
  }
  const sampleAnalysis = analyzeGame(sampleGame);
  assert(sampleAnalysis.keyMistakes.length >= 2 && sampleAnalysis.keyMistakes.length <= 5, `Sample game expected 2..5 key mistakes, got ${sampleAnalysis.keyMistakes.length}`);
  const samplePrompt = buildReviewPrompt(sampleGame, sampleAnalysis);
  assert(samplePrompt.includes('SZ[9]') && samplePrompt.includes('先占左上角三三试探实地'));
  const stats = aggregateBiasStats([sampleGame]);
  assert.equal(stats.analyzedGames, 1);
  assert(stats.logRate > 80);
  assert(stats.biases.length >= 1);
}

console.log('ALL ENGINE & CONTENT VERIFICATION CHECKS PASSED!');
