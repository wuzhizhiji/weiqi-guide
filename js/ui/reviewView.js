// 快速复盘视图 — 精简快复：聚焦 3~5 步关键失误、对比思考记录给替代建议、随时补录与导出 AI 提示词

import { BLACK, WHITE, replayMoves, coordToLabel, exportToSGF } from '../engine/board.js';
import { analyzeGame, buildReviewPrompt } from '../engine/review.js';
import { REASON_TAGS, METHOD_TAGS, getReasonLabel, getMethodLabel } from '../data/tags.js';
import { loadStore, updateMoveAnnotation, deleteGameRecord, updatePrefs } from '../store/storage.js';
import { GoBoardView } from './boardView.js';

export function mountReviewView(root, ctx) {
  const initialStore = loadStore();
  let games = initialStore.games;
  let activeGameId = ctx.initialState?.gameId || (games[0]?.id || null);

  let replayData = null;
  let analysis = null;
  let cursor = 0; // snapshot index 0..moves.length
  let activeMistakeIdx = null; // moveIndex of focused mistake card
  let promptPreviewVisible = false;
  let boardView = null;

  function getActiveGame() {
    const store = loadStore();
    games = store.games;
    return games.find((g) => g.id === activeGameId) || games[0] || null;
  }

  function loadGame(gameId, resetCursor = true) {
    activeGameId = gameId;
    const game = getActiveGame();
    if (!game) {
      replayData = null;
      analysis = null;
      render();
      return;
    }
    replayData = replayMoves(game.boardSize, game.moves, game.komi);
    analysis = analyzeGame(game);
    if (resetCursor) {
      if (analysis.keyMistakes.length > 0) {
        const firstKm = analysis.keyMistakes[0];
        cursor = firstKm.moveIndex + 1;
        activeMistakeIdx = firstKm.moveIndex;
      } else {
        cursor = game.moves.length;
        activeMistakeIdx = null;
      }
    }
    render();
  }

  function jumpToMove(moveIdx) {
    const game = getActiveGame();
    if (!game) return;
    cursor = Math.max(0, Math.min(game.moves.length, moveIdx + 1));
    const flag = analysis?.perMoveFlags?.[moveIdx];
    activeMistakeIdx = flag ? moveIdx : null;
    render();
  }

  function setCursor(next) {
    const game = getActiveGame();
    if (!game) return;
    cursor = Math.max(0, Math.min(game.moves.length, next));
    const currentMoveIndex = cursor - 1;
    activeMistakeIdx = analysis?.perMoveFlags?.[currentMoveIndex] ? currentMoveIndex : null;
    render();
  }

  function handleSaveAnnotation(moveIndex, updates) {
    const game = getActiveGame();
    if (!game || moveIndex < 0 || moveIndex >= game.moves.length) return;
    updateMoveAnnotation(game.id, moveIndex, updates);
    analysis = analyzeGame(getActiveGame());
    ctx.refreshBadges();
    render();
  }

  async function copyAIPrompt() {
    const game = getActiveGame();
    if (!game || !analysis) return;
    const prompt = buildReviewPrompt(game, analysis);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(prompt);
        ctx.showToast('已复制 AI 复盘提示词（含棋谱与思考记录）✓');
      } else {
        promptPreviewVisible = true;
        render();
        ctx.showToast('已展开提示词文本框，可直接全选复制');
      }
    } catch {
      promptPreviewVisible = true;
      render();
      ctx.showToast('已展开提示词文本框，可直接复制');
    }
  }

  function downloadSGF() {
    const game = getActiveGame();
    if (!game) return;
    const sgf = exportToSGF(game, getReasonLabel, getMethodLabel);
    const blob = new Blob([sgf], { type: 'application/x-go-sgf;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${game.title || 'weiqi-game'}.sgf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    ctx.showToast('已导出 SGF 棋谱 ✓');
  }

  function render() {
    const store = loadStore();
    const prefs = store.prefs;
    const game = getActiveGame();

    if (!game || !replayData || !analysis) {
      root.innerHTML = `
        <article class="panel" style="max-width:600px;margin:40px auto;text-align:center;">
          <h2 class="panel-title">暂无复盘棋谱</h2>
          <p class="panel-sub" style="margin-bottom:16px;">去「策略演习」下一盘人机对弈并打卡几手思考标签，就能一键生成快速复盘！</p>
          <button class="btn btn-gold" id="revGoSpar">去人机演习 →</button>
        </article>
      `;
      root.querySelector('#revGoSpar').addEventListener('click', () => ctx.navigate('practice', { mode: 'sparring' }));
      return;
    }

    const totalMoves = game.moves.length;
    const snap = replayData.snapshots[cursor] || replayData.finalState;
    const inspectedMoveIdx = cursor - 1;
    const inspectedMove = inspectedMoveIdx >= 0 ? game.moves[inspectedMoveIdx] : null;
    const activeKm = activeMistakeIdx !== null ? analysis.perMoveFlags[activeMistakeIdx] : null;

    // Build move numbers up to cursor
    const moveNumbersMap = new Map();
    if (prefs.showMoveNumbers) {
      for (let i = 0; i < cursor; i++) {
        const m = game.moves[i];
        if (!m.pass && snap.grid[m.row * game.boardSize + m.col] !== 0) {
          moveNumbersMap.set(`${m.row},${m.col}`, i + 1);
        }
      }
    }

    const promptText = promptPreviewVisible ? buildReviewPrompt(game, analysis) : '';

    root.innerHTML = `
      <div class="workspace-grid">
        <section class="board-column">
          <div class="board-frame">
            <div class="board-canvas-wrap" id="reviewBoardMount"></div>
          </div>

          <div class="board-status-bar">
            <span class="turn-pill">
              <span class="stone-dot ${snap.turn === BLACK ? 'black' : 'white'}"></span>
              第 ${cursor} / ${totalMoves} 手
              ${inspectedMove && !inspectedMove.pass ? `（${coordToLabel(inspectedMove.row, inspectedMove.col, game.boardSize)}）` : ''}
            </span>
            <div class="btn-row">
              <button class="btn btn-sm" id="revFirst" ${cursor === 0 ? 'disabled' : ''}>|&lt;</button>
              <button class="btn btn-sm" id="revPrev" ${cursor === 0 ? 'disabled' : ''}>&lt; 上一手</button>
              <button class="btn btn-sm" id="revNext" ${cursor >= totalMoves ? 'disabled' : ''}>下一手 &gt;</button>
              <button class="btn btn-sm" id="revLast" ${cursor >= totalMoves ? 'disabled' : ''}>&gt;|</button>
            </div>
          </div>

          <div class="lens-bar">
            <button class="lens-btn ${prefs.showLiberties ? 'active' : ''}" id="revToggleLib">显示气数</button>
            <button class="lens-btn ${prefs.showTerritory ? 'active' : ''}" id="revToggleTerr">势力评估</button>
            <button class="lens-btn ${prefs.showMoveNumbers ? 'active' : ''}" id="revToggleNums">手数</button>
            ${activeKm ? `
              <span style="margin-left:auto;font-size:12px;color:var(--text-secondary);">
                <span style="color:#E38478;">○ 红圈原手</span> · <span style="color:var(--accent-jade);">荐 建议点</span>
              </span>
            ` : ''}
          </div>
        </section>

        <section class="side-column">
          <article class="panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">快速复盘 · 棋谱选择</h2>
                <p class="panel-sub">${game.boardSize}×${game.boardSize} · ${game.resultText} · 记录思考 ${analysis.loggedCount}/${analysis.humanMoves} 手</p>
              </div>
              <div class="btn-row">
                <button class="btn btn-gold btn-sm" id="revCopyPrompt">复制 AI 复盘提示词</button>
                <button class="btn btn-sm" id="revExportSgf">导出 SGF</button>
              </div>
            </div>

            <div style="display:flex;gap:8px;align-items:center;">
              <select class="select-input" id="revGameSelect">
                ${games.map((g) => `
                  <option value="${g.id}" ${g.id === game.id ? 'selected' : ''}>
                    ${g.isSample ? '[示例] ' : ''}${g.title}（${g.moves.length}手 · ${g.resultText}）
                  </option>
                `).join('')}
              </select>
              ${games.length > 1 ? `<button class="btn btn-danger btn-sm" id="revDeleteGame">删除</button>` : ''}
            </div>

            ${promptPreviewVisible ? `
              <div style="margin-top:10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                  <span class="field-label" style="margin:0;">可直接复制发给任意大模型进行深度对话复盘：</span>
                  <button class="btn btn-sm" id="revHidePrompt">收起</button>
                </div>
                <textarea class="textarea-input" rows="6" readonly id="revPromptBox">${promptText}</textarea>
              </div>
            ` : ''}
          </article>

          <article class="panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">关键失误速览（${analysis.keyMistakes.length} 步）</h2>
                <p class="panel-sub">自动挑出最影响胜负的 3~5 步关键手，点击即可在棋盘对照原手与推荐点</p>
              </div>
            </div>

            <div class="callout jade" style="margin-bottom:12px;">
              <div class="callout-title">本局简评</div>
              <ul style="margin:4px 0 0;padding-left:18px;font-size:13px;">
                ${analysis.summaryTips.map((t) => `<li>${t}</li>`).join('')}
              </ul>
              ${analysis.bestMove ? `
                <div style="margin-top:8px;font-size:12.5px;color:var(--accent-jade);">
                  ★ 亮点一手：第 ${analysis.bestMove.moveNumber} 手 ${analysis.bestMove.label} — ${analysis.bestMove.reason}
                </div>
              ` : ''}
            </div>

            <div style="display:grid;gap:9px;" id="keyMistakesList">
              ${analysis.keyMistakes.length === 0 ? `
                <div class="callout">本局未发现明显的自紧气、漏吃或低效率大恶手，表现非常稳健！</div>
              ` : analysis.keyMistakes.map((km) => `
                <div class="mistake-card ${activeMistakeIdx === km.moveIndex ? 'active' : ''}" data-move-idx="${km.moveIndex}">
                  <div class="mistake-top">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      <strong>第 ${km.moveNumber} 手</strong>
                      <span class="coord-pill orig">原 ${km.played.label}</span>
                      ${km.suggested ? `<span class="coord-pill sugg">荐 ${km.suggested.label}</span>` : ''}
                    </div>
                    <span class="status-tag status-wrong">${km.issueTitle}</span>
                  </div>
                  <div style="font-size:13px;color:var(--accent-gold);margin-bottom:4px;">
                    思考对照：${km.intentNote}
                  </div>
                  <div style="font-size:13px;color:var(--text-secondary);">
                    改进建议：${km.advice}${km.suggested ? `（推荐 ${km.suggested.label}：${km.suggested.reason}）` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          </article>

          <article class="panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">
                  ${inspectedMove
                    ? `当前第 ${cursor} 手思考笔记（${inspectedMove.color === BLACK ? '黑' : '白'} ${inspectedMove.pass ? 'Pass' : coordToLabel(inspectedMove.row, inspectedMove.col, game.boardSize)}）`
                    : '步进到任意手数即可查看或补录思考笔记'}
                </h2>
                <p class="panel-sub">复盘时随时补录或修正当年的原因与手法，系统画像会同步更新</p>
              </div>
            </div>

            ${inspectedMove && !inspectedMove.pass ? `
              <div style="margin-bottom:10px;">
                <span class="field-label">原因标签</span>
                <div class="chip-group" id="revReasonChips"></div>
              </div>
              <div style="margin-bottom:10px;">
                <span class="field-label">手法标签</span>
                <div class="chip-group" id="revMethodChips"></div>
              </div>
              <div style="display:flex;gap:8px;align-items:center;">
                <input id="revNoteInput" class="text-input" type="text" placeholder="补录这一手的复盘心得或当初想法…" />
                <button class="btn btn-gold btn-sm" id="revSaveNote" style="white-space:nowrap;">保存笔记</button>
              </div>
            ` : `
              <p class="muted-text" style="margin:0;">点击上方任意「关键失误」卡片，或点击「上一手 / 下一手」定位到要补录的手数。</p>
            `}
          </article>
        </section>
      </div>
    `;

    // Mount board
    const mount = root.querySelector('#reviewBoardMount');
    boardView = new GoBoardView(mount, { interactive: false });
    boardView.setOverlays({
      showLiberties: prefs.showLiberties,
      showTerritory: prefs.showTerritory,
      showMoveNumbers: prefs.showMoveNumbers,
      moveNumbers: moveNumbersMap,
      playedHighlight: activeKm ? [activeKm.played.row, activeKm.played.col] : null,
      suggestedMove: activeKm?.suggested ? [activeKm.suggested.row, activeKm.suggested.col] : null
    });
    boardView.setState(snap);

    // Navigation & Lens
    root.querySelector('#revFirst').addEventListener('click', () => setCursor(0));
    root.querySelector('#revPrev').addEventListener('click', () => setCursor(cursor - 1));
    root.querySelector('#revNext').addEventListener('click', () => setCursor(cursor + 1));
    root.querySelector('#revLast').addEventListener('click', () => setCursor(totalMoves));

    root.querySelector('#revToggleLib').addEventListener('click', () => {
      updatePrefs({ showLiberties: !loadStore().prefs.showLiberties });
      render();
    });
    root.querySelector('#revToggleTerr').addEventListener('click', () => {
      updatePrefs({ showTerritory: !loadStore().prefs.showTerritory });
      render();
    });
    root.querySelector('#revToggleNums').addEventListener('click', () => {
      updatePrefs({ showMoveNumbers: !loadStore().prefs.showMoveNumbers });
      render();
    });

    root.querySelector('#revGameSelect').addEventListener('change', (e) => {
      promptPreviewVisible = false;
      loadGame(e.target.value, true);
    });

    const delBtn = root.querySelector('#revDeleteGame');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        deleteGameRecord(game.id);
        ctx.refreshBadges();
        ctx.showToast('已删除该对局记录');
        loadGame(loadStore().games[0]?.id || null, true);
      });
    }

    root.querySelector('#revCopyPrompt').addEventListener('click', copyAIPrompt);
    root.querySelector('#revExportSgf').addEventListener('click', downloadSGF);
    const hidePromptBtn = root.querySelector('#revHidePrompt');
    if (hidePromptBtn) {
      hidePromptBtn.addEventListener('click', () => {
        promptPreviewVisible = false;
        render();
      });
    }

    // Mistake card clicks
    root.querySelectorAll('.mistake-card').forEach((card) => {
      card.addEventListener('click', () => {
        const idx = Number(card.dataset.moveIdx);
        jumpToMove(idx);
      });
    });

    // Move annotation editors
    if (inspectedMove && !inspectedMove.pass) {
      const rWrap = root.querySelector('#revReasonChips');
      for (const r of REASON_TAGS) {
        const btn = document.createElement('button');
        btn.className = `chip ${inspectedMove.reasonId === r.id ? 'selected' : ''}`;
        btn.textContent = r.label;
        btn.addEventListener('click', () => {
          handleSaveAnnotation(inspectedMoveIdx, {
            reasonId: inspectedMove.reasonId === r.id ? null : r.id
          });
        });
        rWrap.appendChild(btn);
      }

      const mWrap = root.querySelector('#revMethodChips');
      for (const m of METHOD_TAGS) {
        const btn = document.createElement('button');
        btn.className = `chip ${inspectedMove.methodId === m.id ? 'selected-jade' : ''}`;
        btn.textContent = m.label;
        btn.addEventListener('click', () => {
          handleSaveAnnotation(inspectedMoveIdx, {
            methodId: inspectedMove.methodId === m.id ? null : m.id
          });
        });
        mWrap.appendChild(btn);
      }

      const noteEl = root.querySelector('#revNoteInput');
      noteEl.value = inspectedMove.note || '';
      root.querySelector('#revSaveNote').addEventListener('click', () => {
        handleSaveAnnotation(inspectedMoveIdx, { note: noteEl.value.trim() });
        ctx.showToast('已保存本手复盘笔记 ✓');
      });
    }
  }

  loadGame(activeGameId, true);

  return () => {
    if (boardView) boardView.destroy();
  };
}
