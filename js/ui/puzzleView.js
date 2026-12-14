// 死活闯关 + 错题本视图 — 20 道分级死活与手筋题目

import { BLACK, createBoardFromSetup, playMove, coordToLabel } from '../engine/board.js';
import { PUZZLE_TIERS, PUZZLES } from '../data/puzzles.js';
import { loadStore, recordPuzzleOutcome, updatePrefs } from '../store/storage.js';
import { GoBoardView, playStoneSound } from './boardView.js';

export function mountPuzzleView(root, ctx) {
  let activeFilter = ctx.initialState?.tier || 'capture'; // 'capture' | 'tesuji' | 'life_death' | 'combat' | 'wrong_book'
  let activePuzzleId = ctx.initialState?.puzzleId || null;

  let boardState = null;
  let currentNode = null;
  let status = 'playing'; // 'playing' | 'solved' | 'wrong'
  let showHint = false;
  let feedback = null;
  let boardView = null;
  let replyTimer = null;

  function getFilteredPuzzles() {
    const store = loadStore();
    if (activeFilter === 'wrong_book') {
      const wrongSet = new Set(store.wrongBook);
      return PUZZLES.filter((p) => wrongSet.has(p.id));
    }
    return PUZZLES.filter((p) => p.tier === activeFilter);
  }

  function getActivePuzzle() {
    const list = getFilteredPuzzles();
    if (list.length === 0) return null;
    return list.find((p) => p.id === activePuzzleId) || list[0];
  }

  function initPuzzle(id = activePuzzleId) {
    if (replyTimer) clearTimeout(replyTimer);
    activePuzzleId = id;
    const p = getActivePuzzle();
    if (!p) {
      boardState = null;
      currentNode = null;
      render();
      return;
    }
    activePuzzleId = p.id;
    boardState = createBoardFromSetup(p.boardSize, p.setup.black, p.setup.white, p.playerColor || BLACK);
    currentNode = p.tree;
    status = 'playing';
    showHint = false;
    feedback = null;
    render();
  }

  function handleBoardClick(row, col) {
    if (status !== 'playing' || !currentNode) return;
    const p = getActivePuzzle();
    if (!p) return;

    const prefs = loadStore().prefs;
    const res = playMove(boardState, row, col, p.playerColor || BLACK);
    if (!res.ok) {
      ctx.showToast(res.reason === 'suicide' ? '禁入点（不能自杀）' : '该位置不可落子');
      return;
    }

    const key = `${row},${col}`;
    const entry = currentNode[key];

    if (!entry || entry.status === 'mistake') {
      // Wrong attempt: record to Wrong-Book and display explanation without breaking state
      recordPuzzleOutcome(p.id, false);
      ctx.refreshBadges();
      playStoneSound('place', prefs.soundEnabled);
      status = 'wrong';
      feedback = {
        type: 'danger',
        title: `落子 ${coordToLabel(row, col, p.boardSize)} 有误（已记入错题本）`,
        text: entry?.comment || p.defaultWrong
      };
      // Temporarily show wrong stone if legal
      boardState = res.state;
      render();
      return;
    }

    boardState = res.state;
    playStoneSound(res.captured.length > 0 ? 'capture' : 'place', prefs.soundEnabled);

    if (entry.status === 'solved') {
      const outcome = recordPuzzleOutcome(p.id, true);
      ctx.refreshBadges();
      status = 'solved';
      feedback = {
        type: 'jade',
        title: outcome.removedFromWrongBook ? '攻克成功 · 已从错题本移出 ✓' : '正解过关 ✓',
        text: `${entry.comment}（核心要点：${p.explanation}）`
      };
      render();
      return;
    }

    if (entry.status === 'continue') {
      status = 'waiting';
      feedback = {
        type: 'jade',
        title: `好手 ${coordToLabel(row, col, p.boardSize)}`,
        text: entry.comment
      };
      render();

      replyTimer = setTimeout(() => {
        const [rr, rc] = entry.reply;
        const rep = playMove(boardState, rr, rc, boardState.turn);
        if (rep.ok) {
          boardState = rep.state;
          playStoneSound(rep.captured.length > 0 ? 'capture' : 'place', loadStore().prefs.soundEnabled);
        }
        currentNode = entry.next;
        status = 'playing';
        render();
      }, 340);
    }
  }

  function render() {
    const store = loadStore();
    const prefs = store.prefs;
    const solvedSet = new Set(store.solvedPuzzles);
    const wrongSet = new Set(store.wrongBook);
    const list = getFilteredPuzzles();
    const p = getActivePuzzle();

    root.innerHTML = `
      <div style="margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <div class="chip-group" id="puzzleTierTabs">
          ${PUZZLE_TIERS.map((t) => {
            const tierItems = PUZZLES.filter((x) => x.tier === t.id);
            const tierDone = tierItems.filter((x) => solvedSet.has(x.id)).length;
            return `
              <button class="chip ${activeFilter === t.id ? 'selected' : ''}" data-tier="${t.id}">
                ${t.title} (${tierDone}/${tierItems.length})
              </button>
            `;
          }).join('')}
          <button class="chip ${activeFilter === 'wrong_book' ? 'selected-jade' : ''}" data-tier="wrong_book">
            错题本 (${wrongSet.size})
          </button>
        </div>
        <span class="muted-text">总进度：${solvedSet.size} / ${PUZZLES.length} 题</span>
      </div>

      ${!p ? `
        <article class="panel" style="max-width:560px;margin:40px auto;text-align:center;">
          <h2 class="panel-title">错题本目前空空如也 🎉</h2>
          <p class="panel-sub" style="margin-bottom:16px;">做错的题目会自动收集到这里，重做通过后会自动移出错题本。</p>
          <button class="btn btn-gold" id="puzBackCapture">继续挑战入门题 →</button>
        </article>
      ` : `
        <div class="workspace-grid">
          <section class="board-column">
            <div class="board-frame">
              <div class="board-canvas-wrap" id="puzzleBoardMount"></div>
            </div>

            <div class="board-status-bar">
              <span class="turn-pill">
                <span class="stone-dot black"></span>
                黑先答题 · ${p.boardSize}×${p.boardSize}
              </span>
              <span>
                ${status === 'solved' ? '本题已攻克' : status === 'wrong' ? '请点击重摆再试' : status === 'waiting' ? '对手应手中…' : '请在棋盘落子解题'}
              </span>
            </div>

            <div class="lens-bar">
              <button class="lens-btn ${prefs.showLiberties ? 'active' : ''}" id="puzToggleLib">显示气数</button>
              <button class="lens-btn ${prefs.mobileConfirm ? 'active' : ''}" id="puzToggleConfirm">防误触确认</button>
              <button class="lens-btn ${prefs.soundEnabled ? 'active' : ''}" id="puzToggleSound">音效</button>
            </div>
          </section>

          <section class="side-column">
            <article class="panel">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">${p.title}</h2>
                  <p class="panel-sub">${p.goal}</p>
                </div>
                <span class="status-tag ${solvedSet.has(p.id) ? 'status-done' : wrongSet.has(p.id) ? 'status-wrong' : 'status-idle'}">
                  ${solvedSet.has(p.id) ? '已攻克' : wrongSet.has(p.id) ? '待复刷' : '未完成'}
                </span>
              </div>

              ${showHint ? `
                <div class="callout" style="margin-bottom:12px;">
                  <div class="callout-title">解题提示</div>
                  <div>${p.hint}</div>
                </div>
              ` : ''}

              ${feedback ? `
                <div class="callout ${feedback.type}" style="margin-bottom:12px;">
                  <div class="callout-title">${feedback.title}</div>
                  <div>${feedback.text}</div>
                </div>
              ` : ''}

              <div class="btn-row">
                <button class="btn ${status === 'wrong' ? 'btn-gold' : ''}" id="puzReset">
                  ${status === 'wrong' ? '重摆再试' : '重摆本题'}
                </button>
                <button class="btn" id="puzHint">${showHint ? '隐藏提示' : '查看提示'}</button>
                <button class="btn btn-gold" id="puzNext">下一题 →</button>
              </div>
            </article>

            <article class="panel">
              <div class="panel-header">
                <h2 class="panel-title">
                  ${activeFilter === 'wrong_book'
                    ? `错题本列表（${list.length} 题）`
                    : `${PUZZLE_TIERS.find((t) => t.id === activeFilter)?.title || ''}题目列表`}
                </h2>
              </div>
              <div style="display:grid;gap:7px;" id="puzzleList"></div>
            </article>
          </section>
        </div>
      `}
    `;

    // Tier filter clicks
    root.querySelectorAll('#puzzleTierTabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.tier;
        activePuzzleId = null;
        initPuzzle(null);
      });
    });

    const backBtn = root.querySelector('#puzBackCapture');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        activeFilter = 'capture';
        initPuzzle(null);
      });
    }

    if (!p) return;

    // Mount board
    const mount = root.querySelector('#puzzleBoardMount');
    boardView = new GoBoardView(mount, {
      interactive: status === 'playing',
      ghostColor: p.playerColor || BLACK,
      mobileConfirm: prefs.mobileConfirm,
      onIntersectClick: handleBoardClick
    });
    boardView.setOverlays({ showLiberties: prefs.showLiberties });
    boardView.setState(boardState);

    // Controls
    root.querySelector('#puzToggleLib').addEventListener('click', () => {
      updatePrefs({ showLiberties: !loadStore().prefs.showLiberties });
      render();
    });
    root.querySelector('#puzToggleConfirm').addEventListener('click', () => {
      updatePrefs({ mobileConfirm: !loadStore().prefs.mobileConfirm });
      render();
    });
    root.querySelector('#puzToggleSound').addEventListener('click', () => {
      updatePrefs({ soundEnabled: !loadStore().prefs.soundEnabled });
      render();
    });

    root.querySelector('#puzReset').addEventListener('click', () => initPuzzle(p.id));
    root.querySelector('#puzHint').addEventListener('click', () => {
      showHint = !showHint;
      render();
    });
    root.querySelector('#puzNext').addEventListener('click', () => {
      const idx = list.findIndex((item) => item.id === p.id);
      const next = list[(idx + 1) % list.length];
      if (next) initPuzzle(next.id);
    });

    const listEl = root.querySelector('#puzzleList');
    for (const item of list) {
      const isSolved = solvedSet.has(item.id);
      const isWrong = wrongSet.has(item.id);
      const btn = document.createElement('button');
      btn.className = `list-item ${item.id === p.id ? 'active' : ''}`;
      btn.innerHTML = `
        <span style="font-size:13.5px;">${item.title}</span>
        <span class="status-tag ${isSolved ? 'status-done' : isWrong ? 'status-wrong' : 'status-idle'}">
          ${isSolved ? '已攻克' : isWrong ? '错题待刷' : '待挑战'}
        </span>
      `;
      btn.addEventListener('click', () => initPuzzle(item.id));
      listEl.appendChild(btn);
    }
  }

  initPuzzle(activePuzzleId);

  return () => {
    if (replyTimer) clearTimeout(replyTimer);
    if (boardView) boardView.destroy();
  };
}
