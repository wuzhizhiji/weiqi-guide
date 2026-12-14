// 策略演习视图 — 双模式：专项策略剧本演练 + 自由人机对弈（含非阻塞原因与手法实时记录 + 辅助镜）

import {
  BLACK, WHITE,
  opponent,
  defaultKomi,
  coordToLabel,
  createBoard,
  createBoardFromSetup,
  cloneBoard,
  playMove,
  passTurn,
  computeFinalScore,
  estimateInfluence
} from '../engine/board.js';
import { chooseMove, getCoachSuggestions } from '../engine/ai.js';
import { REASON_TAGS, METHOD_TAGS, getReasonLabel, getMethodLabel } from '../data/tags.js';
import { SCENARIOS } from '../data/scenarios.js';
import { loadStore, markScenarioCompleted, saveGameRecord, updatePrefs } from '../store/storage.js';
import { GoBoardView, playStoneSound } from './boardView.js';

export function mountPracticeView(root, ctx) {
  const initialStore = loadStore();
  let mode = ctx.initialState?.mode || 'scenario'; // 'scenario' | 'sparring'

  // ---- Scenario State ----
  let activeScenarioId = ctx.initialState?.scenarioId || SCENARIOS[0].id;
  let scBoard = null;
  let scDone = false;
  let scShowHint = false;
  let scFeedback = null;

  // ---- Sparring State ----
  let sparSize = initialStore.prefs.defaultBoardSize || 9;
  let sparDiff = initialStore.prefs.defaultDifficulty || 'novice';
  let sparStyle = initialStore.prefs.defaultStyle || 'balanced';
  let sparPlayerColor = BLACK;
  let sparState = createBoard(sparSize, defaultKomi(sparSize));
  let sparSnapshots = [cloneBoard(sparState)];
  let sparMoves = []; // [{ color, row, col, pass, reasonId, methodId, note }]
  let sparThinking = false;
  let sparScoreInfo = null;
  let sparHintPoint = null;

  // Non-blocking thought capture state
  let activeMoveIndex = null; // points to latest human move index once played
  let draftReasonId = null;
  let draftMethodId = null;
  let draftNote = '';

  let boardView = null;
  let aiTimer = null;

  function getActiveScenario() {
    return SCENARIOS.find((s) => s.id === activeScenarioId) || SCENARIOS[0];
  }

  function initScenario(id = activeScenarioId) {
    activeScenarioId = id;
    const sc = getActiveScenario();
    scBoard = createBoardFromSetup(sc.boardSize, sc.setup.black, sc.setup.white, sc.setup.turn || BLACK);
    scDone = false;
    scShowHint = false;
    scFeedback = null;
    render();
  }

  function startNewSparring() {
    if (aiTimer) clearTimeout(aiTimer);
    sparThinking = false;
    sparState = createBoard(sparSize, defaultKomi(sparSize));
    sparSnapshots = [cloneBoard(sparState)];
    sparMoves = [];
    sparScoreInfo = null;
    sparHintPoint = null;
    activeMoveIndex = null;
    draftReasonId = null;
    draftMethodId = null;
    draftNote = '';
    updatePrefs({
      defaultBoardSize: sparSize,
      defaultDifficulty: sparDiff,
      defaultStyle: sparStyle
    });
    render();
  }

  function handleScenarioClick(row, col) {
    if (scDone) return;
    const sc = getActiveScenario();
    const prefs = loadStore().prefs;
    const key = `${row},${col}`;
    const branch = sc.tree[key];

    const res = playMove(scBoard, row, col, scBoard.turn);
    if (!res.ok) {
      ctx.showToast(res.reason === 'ko' ? '打劫禁立刻回提' : '该处为禁入点');
      return;
    }

    if (!branch) {
      scFeedback = {
        type: 'danger',
        title: `落子 ${coordToLabel(row, col, sc.boardSize)} 并非要点`,
        text: sc.defaultMistake
      };
      render();
      return;
    }

    if (branch.quality === 'mistake') {
      playStoneSound('place', prefs.soundEnabled);
      scFeedback = {
        type: 'danger',
        title: `${branch.label}`,
        text: branch.comment
      };
      render();
      return;
    }

    // Optimal or acceptable move
    scBoard = res.state;
    playStoneSound(res.captured.length > 0 ? 'capture' : 'place', prefs.soundEnabled);
    scFeedback = {
      type: 'jade',
      title: `${branch.quality === 'optimal' ? '最佳应手' : '稳健可行'} · ${branch.label}`,
      text: branch.comment
    };

    if (branch.reply) {
      render();
      aiTimer = setTimeout(() => {
        const [rr, rc] = branch.reply;
        const rep = playMove(scBoard, rr, rc, scBoard.turn);
        if (rep.ok) {
          scBoard = rep.state;
          playStoneSound('place', loadStore().prefs.soundEnabled);
          scFeedback = {
            type: 'jade',
            title: `${branch.label} · 演习过关 ✓`,
            text: `${branch.comment} ${branch.replyComment || ''}`
          };
        }
        if (branch.done) {
          scDone = true;
          markScenarioCompleted(sc.id);
          ctx.refreshBadges();
        }
        render();
      }, 320);
    } else if (branch.done) {
      scDone = true;
      markScenarioCompleted(sc.id);
      ctx.refreshBadges();
      render();
    }
  }

  function handleSparringClick(row, col) {
    if (sparThinking || sparState.turn !== sparPlayerColor) return;
    const prefs = loadStore().prefs;

    const res = playMove(sparState, row, col, sparPlayerColor);
    if (!res.ok) {
      const msg = res.reason === 'ko' ? '此处为劫点，不能立刻回提' : res.reason === 'suicide' ? '禁入点（不能自杀）' : '此处已有棋子';
      ctx.showToast(msg);
      return;
    }

    sparHintPoint = null;
    sparScoreInfo = null;
    sparState = res.state;
    sparSnapshots.push(cloneBoard(sparState));

    // Attach any pre-selected draft tags, then point activeMoveIndex to this new move!
    const moveRecord = {
      color: sparPlayerColor,
      row,
      col,
      pass: false,
      reasonId: draftReasonId,
      methodId: draftMethodId,
      note: draftNote
    };
    sparMoves.push(moveRecord);
    activeMoveIndex = sparMoves.length - 1;
    // Reset drafts for the NEXT move while keeping activeMoveIndex bound to this move
    draftReasonId = null;
    draftMethodId = null;
    draftNote = '';

    playStoneSound(res.captured.length > 0 ? 'capture' : 'place', prefs.soundEnabled);
    triggerAIMove();
  }

  function triggerAIMove() {
    sparThinking = true;
    render();
    aiTimer = setTimeout(() => {
      const aiColor = opponent(sparPlayerColor);
      const aiChoice = chooseMove(sparState, aiColor, {
        difficulty: sparDiff,
        style: sparStyle
      });

      if (aiChoice.pass) {
        sparState = passTurn(sparState, aiColor).state;
        sparSnapshots.push(cloneBoard(sparState));
        sparMoves.push({ color: aiColor, pass: true });
        ctx.showToast('AI 选择停一手（Pass）');
      } else {
        const res = playMove(sparState, aiChoice.row, aiChoice.col, aiColor);
        if (res.ok) {
          sparState = res.state;
          sparSnapshots.push(cloneBoard(sparState));
          sparMoves.push({ color: aiColor, row: aiChoice.row, col: aiChoice.col, pass: false });
          playStoneSound(res.captured.length > 0 ? 'capture' : 'place', loadStore().prefs.soundEnabled);
        }
      }

      sparThinking = false;
      if (sparState.consecutivePasses >= 2) {
        sparScoreInfo = computeFinalScore(sparState);
      }
      render();
    }, 140);
  }

  function handleUndo() {
    if (sparThinking || sparMoves.length === 0) return;
    // Undo back past last human move (2 plies if AI responded, else 1 ply)
    let stepsBack = 1;
    if (sparMoves.length >= 2 && sparMoves[sparMoves.length - 1].color !== sparPlayerColor) {
      stepsBack = 2;
    }
    for (let i = 0; i < stepsBack; i++) {
      sparMoves.pop();
      sparSnapshots.pop();
    }
    sparState = cloneBoard(sparSnapshots[sparSnapshots.length - 1]);
    sparScoreInfo = null;
    sparHintPoint = null;
    // Update activeMoveIndex to previous human move if any
    activeMoveIndex = null;
    for (let i = sparMoves.length - 1; i >= 0; i--) {
      if (sparMoves[i].color === sparPlayerColor && !sparMoves[i].pass) {
        activeMoveIndex = i;
        break;
      }
    }
    render();
  }

  function handlePass() {
    if (sparThinking || sparState.turn !== sparPlayerColor) return;
    sparState = passTurn(sparState, sparPlayerColor).state;
    sparSnapshots.push(cloneBoard(sparState));
    sparMoves.push({ color: sparPlayerColor, pass: true });
    if (sparState.consecutivePasses >= 2) {
      sparScoreInfo = computeFinalScore(sparState);
      ctx.showToast('双方停一手，已自动数子结算');
      render();
      return;
    }
    triggerAIMove();
  }

  function finishAndReview() {
    if (sparMoves.length < 2) {
      ctx.showToast('至少先下几手再保存复盘吧');
      return;
    }
    const finalScore = computeFinalScore(sparState);
    const diffLabel = sparDiff === 'beginner' ? '新手' : sparDiff === 'novice' ? '入门' : '进阶';
    const winStr = finalScore.winner === BLACK ? `黑胜 ${finalScore.margin} 目` : `白胜 ${finalScore.margin} 目`;

    const saved = saveGameRecord({
      title: `${sparSize}路人机对局 · ${diffLabel}`,
      boardSize: sparSize,
      komi: sparState.komi,
      playerColor: sparPlayerColor,
      difficulty: sparDiff,
      style: sparStyle,
      resultText: winStr,
      moves: sparMoves.map((m) => ({ ...m }))
    });
    ctx.refreshBadges();
    ctx.showToast('已保存棋谱与思考记录，前往快速复盘');
    ctx.navigate('review', { gameId: saved.id });
  }

  function getTargetAnnotation() {
    if (activeMoveIndex !== null && sparMoves[activeMoveIndex]) {
      const m = sparMoves[activeMoveIndex];
      return {
        isLiveMove: true,
        moveNumber: activeMoveIndex + 1,
        coord: coordToLabel(m.row, m.col, sparSize),
        reasonId: m.reasonId || null,
        methodId: m.methodId || null,
        note: m.note || ''
      };
    }
    return {
      isLiveMove: false,
      moveNumber: sparMoves.length + 1,
      coord: '下一手',
      reasonId: draftReasonId,
      methodId: draftMethodId,
      note: draftNote
    };
  }

  function setTag(kind, val) {
    if (activeMoveIndex !== null && sparMoves[activeMoveIndex]) {
      const m = sparMoves[activeMoveIndex];
      m[kind] = m[kind] === val ? null : val;
    } else {
      if (kind === 'reasonId') draftReasonId = draftReasonId === val ? null : val;
      if (kind === 'methodId') draftMethodId = draftMethodId === val ? null : val;
    }
    render();
  }

  function setNoteText(val) {
    if (activeMoveIndex !== null && sparMoves[activeMoveIndex]) {
      sparMoves[activeMoveIndex].note = val;
    } else {
      draftNote = val;
    }
  }

  function render() {
    const store = loadStore();
    const prefs = store.prefs;
    const sc = getActiveScenario();
    const completedScSet = new Set(store.completedScenarios);

    const activeState = mode === 'scenario' ? scBoard : sparState;
    const inf = (mode === 'sparring' && prefs.showTerritory) ? estimateInfluence(sparState) : null;

    // Build move number map for sparring when toggled
    const moveNumbersMap = new Map();
    if (mode === 'sparring' && prefs.showMoveNumbers) {
      for (let i = 0; i < sparMoves.length; i++) {
        const m = sparMoves[i];
        if (!m.pass && sparState.grid[m.row * sparSize + m.col] !== 0) {
          moveNumbersMap.set(`${m.row},${m.col}`, i + 1);
        }
      }
    }

    const targetAnn = getTargetAnnotation();

    root.innerHTML = `
      <div class="workspace-grid">
        <section class="board-column">
          <div class="board-frame">
            <div class="board-canvas-wrap" id="practiceBoardMount"></div>
          </div>

          <div class="board-status-bar">
            <span class="turn-pill">
              <span class="stone-dot ${activeState.turn === BLACK ? 'black' : 'white'}"></span>
              ${mode === 'scenario'
                ? `${scDone ? '演习完成' : '黑先应战'} · ${sc.boardSize}×${sc.boardSize}`
                : `${sparThinking ? 'AI 思考中…' : (activeState.turn === BLACK ? '轮到黑棋' : '轮到白棋')} · 第 ${sparMoves.length} 手`
              }
            </span>
            ${mode === 'sparring' ? `
              <span>提子：黑 ${sparState.captures[BLACK]} / 白 ${sparState.captures[WHITE]}</span>
            ` : `<span>${sc.tag} · ${sc.difficulty}</span>`}
          </div>

          <div class="lens-bar">
            <button class="lens-btn ${prefs.showLiberties ? 'active' : ''}" id="pToggleLib">显示气数</button>
            ${mode === 'sparring' ? `
              <button class="lens-btn ${prefs.showTerritory ? 'active' : ''}" id="pToggleTerr">势力评估</button>
              <button class="lens-btn ${prefs.showMoveNumbers ? 'active' : ''}" id="pToggleNums">手数</button>
            ` : ''}
            <button class="lens-btn ${prefs.mobileConfirm ? 'active' : ''}" id="pToggleConfirm">防误触</button>
            <button class="lens-btn ${prefs.soundEnabled ? 'active' : ''}" id="pToggleSound">音效</button>
          </div>

          ${inf ? `
            <div class="callout jade">
              实时势力参考：黑约 ${inf.blackEst} 目 · 白约 ${inf.whiteEst} 目（贴 ${sparState.komi} 目 →
              <strong>${inf.lead >= 0 ? `黑领先 ${inf.lead}` : `白领先 ${Math.abs(inf.lead)}`} 目</strong>）
            </div>
          ` : ''}

          ${sparScoreInfo && mode === 'sparring' ? `
            <div class="callout">
              <div class="callout-title">数子结算（中国规则 · 黑贴 ${sparScoreInfo.komi} 目）</div>
              <div>
                黑棋：${sparScoreInfo.blackStones} 子 + ${sparScoreInfo.blackTerritory} 空 = <strong>${sparScoreInfo.blackScore}</strong> ｜
                白棋：${sparScoreInfo.whiteStones} 子 + ${sparScoreInfo.whiteTerritory} 空 = <strong>${sparScoreInfo.whiteScore}</strong><br />
                结果：<strong style="color:var(--accent-gold);">${sparScoreInfo.winner === BLACK ? '黑胜' : '白胜'} ${sparScoreInfo.margin} 目</strong>
              </div>
            </div>
          ` : ''}
        </section>

        <section class="side-column">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div class="segmented" role="tablist">
              <button class="${mode === 'scenario' ? 'active' : ''}" id="modeBtnScenario">专项策略剧本</button>
              <button class="${mode === 'sparring' ? 'active' : ''}" id="modeBtnSparring">自由人机对弈</button>
            </div>
          </div>

          ${mode === 'scenario' ? `
            <article class="panel">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">${sc.title}</h2>
                  <p class="panel-sub">${sc.goal}</p>
                </div>
                <span class="status-tag ${completedScSet.has(sc.id) ? 'status-done' : 'status-idle'}">
                  ${completedScSet.has(sc.id) ? '已演练' : sc.difficulty}
                </span>
              </div>

              ${scShowHint ? `
                <div class="callout" style="margin-bottom:12px;">
                  <div class="callout-title">策略提示</div>
                  <div>${sc.hint}</div>
                </div>
              ` : ''}

              ${scFeedback ? `
                <div class="callout ${scFeedback.type}" style="margin-bottom:12px;">
                  <div class="callout-title">${scFeedback.title}</div>
                  <div>${scFeedback.text}</div>
                </div>
              ` : ''}

              <div class="btn-row">
                <button class="btn" id="scReset">重摆局面</button>
                <button class="btn" id="scHint">${scShowHint ? '隐藏提示' : '战略提示'}</button>
                ${scDone ? `
                  <button class="btn btn-gold" id="scNext">下一套剧本 →</button>
                ` : ''}
              </div>
            </article>

            <article class="panel">
              <div class="panel-header">
                <h2 class="panel-title">策略剧本库（${completedScSet.size} / ${SCENARIOS.length}）</h2>
              </div>
              <div style="display:grid;gap:7px;" id="scenarioList"></div>
            </article>
          ` : `
            <article class="panel">
              <div class="panel-header">
                <h2 class="panel-title">对局设定</h2>
                <button class="btn btn-gold btn-sm" id="sparNewGame">开始新对局</button>
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                <div>
                  <label class="field-label" for="selSize">棋盘路数</label>
                  <select id="selSize" class="select-input">
                    <option value="9" ${sparSize === 9 ? 'selected' : ''}>9×9 入门</option>
                    <option value="13" ${sparSize === 13 ? 'selected' : ''}>13×13 战术</option>
                    <option value="19" ${sparSize === 19 ? 'selected' : ''}>19×19 全局</option>
                  </select>
                </div>
                <div>
                  <label class="field-label" for="selDiff">AI 棋力</label>
                  <select id="selDiff" class="select-input">
                    <option value="beginner" ${sparDiff === 'beginner' ? 'selected' : ''}>新手 (20k)</option>
                    <option value="novice" ${sparDiff === 'novice' ? 'selected' : ''}>入门 (12k)</option>
                    <option value="intermediate" ${sparDiff === 'intermediate' ? 'selected' : ''}>进阶 (5k)</option>
                  </select>
                </div>
                <div>
                  <label class="field-label" for="selStyle">AI 棋风</label>
                  <select id="selStyle" class="select-input">
                    <option value="balanced" ${sparStyle === 'balanced' ? 'selected' : ''}>均衡稳健</option>
                    <option value="aggressive" ${sparStyle === 'aggressive' ? 'selected' : ''}>好战进攻</option>
                    <option value="territorial" ${sparStyle === 'territorial' ? 'selected' : ''}>注重实地</option>
                  </select>
                </div>
              </div>

              <div class="divider"></div>

              <div class="btn-row">
                <button class="btn" id="sparUndo" ${sparMoves.length === 0 || sparThinking ? 'disabled' : ''}>悔棋</button>
                <button class="btn" id="sparPass" ${sparThinking ? 'disabled' : ''}>停一手</button>
                <button class="btn" id="sparSuggest" ${sparThinking ? 'disabled' : ''}>教练选点</button>
                <button class="btn" id="sparScoreBtn">数子形势</button>
                <button class="btn btn-jade" id="sparFinishBtn">结束并快速复盘 →</button>
              </div>
            </article>

            <article class="panel">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">思考打卡 · 记录这一手的原因与方法</h2>
                  <p class="panel-sub">
                    ${targetAnn.isLiveMove
                      ? `当前绑定：<strong style="color:var(--accent-gold);">第 ${targetAnn.moveNumber} 手 ${targetAnn.coord}</strong>（随时点选，不打断下棋）`
                      : `当前预选：<strong style="color:var(--accent-jade);">第 ${targetAnn.moveNumber} 手</strong>（也可先落子后再点选）`
                    }
                  </p>
                </div>
                ${targetAnn.isLiveMove && (targetAnn.reasonId || targetAnn.methodId) ? `
                  <span class="status-tag status-done">已打卡 ✓</span>
                ` : ''}
              </div>

              <div style="margin-bottom:10px;">
                <span class="field-label">1. 下这一手的原因（为什么下这里？）</span>
                <div class="chip-group" id="reasonChips"></div>
              </div>

              <div style="margin-bottom:10px;">
                <span class="field-label">2. 采用的手法（用什么方法？）</span>
                <div class="chip-group" id="methodChips"></div>
              </div>

              <div>
                <label class="field-label" for="sparNoteInput">3. 一句话思路备注（选填）</label>
                <input
                  id="sparNoteInput"
                  class="text-input"
                  type="text"
                  maxlength="120"
                  placeholder="例如：想从右边打吃把白子往边线赶，顺便补强自己断点"
                />
              </div>

              ${sparMoves.length > 0 ? `
                <div class="divider"></div>
                <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">
                  最近落子记录（点击某手可切换补录思考）：
                </div>
                <div class="move-log-strip" id="sparRecentMoves"></div>
              ` : ''}
            </article>
          `}
        </section>
      </div>
    `;

    // Mount board
    const mount = root.querySelector('#practiceBoardMount');
    boardView = new GoBoardView(mount, {
      interactive: mode === 'scenario' ? !scDone : !sparThinking,
      ghostColor: activeState.turn,
      mobileConfirm: prefs.mobileConfirm,
      onIntersectClick: mode === 'scenario' ? handleScenarioClick : handleSparringClick
    });
    boardView.setOverlays({
      showLiberties: prefs.showLiberties,
      showTerritory: mode === 'sparring' && prefs.showTerritory,
      showMoveNumbers: mode === 'sparring' && prefs.showMoveNumbers,
      moveNumbers: moveNumbersMap,
      suggestedMove: mode === 'sparring' ? sparHintPoint : null
    });
    boardView.setState(activeState);

    // Lens toggles
    root.querySelector('#pToggleLib').addEventListener('click', () => {
      updatePrefs({ showLiberties: !loadStore().prefs.showLiberties });
      render();
    });
    const terrBtn = root.querySelector('#pToggleTerr');
    if (terrBtn) {
      terrBtn.addEventListener('click', () => {
        updatePrefs({ showTerritory: !loadStore().prefs.showTerritory });
        render();
      });
    }
    const numsBtn = root.querySelector('#pToggleNums');
    if (numsBtn) {
      numsBtn.addEventListener('click', () => {
        updatePrefs({ showMoveNumbers: !loadStore().prefs.showMoveNumbers });
        render();
      });
    }
    root.querySelector('#pToggleConfirm').addEventListener('click', () => {
      updatePrefs({ mobileConfirm: !loadStore().prefs.mobileConfirm });
      render();
    });
    root.querySelector('#pToggleSound').addEventListener('click', () => {
      updatePrefs({ soundEnabled: !loadStore().prefs.soundEnabled });
      render();
    });

    // Mode switch
    root.querySelector('#modeBtnScenario').addEventListener('click', () => {
      mode = 'scenario';
      render();
    });
    root.querySelector('#modeBtnSparring').addEventListener('click', () => {
      mode = 'sparring';
      render();
    });

    if (mode === 'scenario') {
      root.querySelector('#scReset').addEventListener('click', () => initScenario(sc.id));
      root.querySelector('#scHint').addEventListener('click', () => {
        scShowHint = !scShowHint;
        render();
      });
      const nextBtn = root.querySelector('#scNext');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          const idx = SCENARIOS.findIndex((s) => s.id === sc.id);
          const nextSc = SCENARIOS[(idx + 1) % SCENARIOS.length];
          initScenario(nextSc.id);
        });
      }
      const listEl = root.querySelector('#scenarioList');
      for (const item of SCENARIOS) {
        const done = completedScSet.has(item.id);
        const btn = document.createElement('button');
        btn.className = `list-item ${item.id === sc.id ? 'active' : ''}`;
        btn.innerHTML = `
          <div>
            <div style="font-size:13.5px;font-weight:500;">${item.title}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">${item.boardSize}×${item.boardSize} · ${item.tag}</div>
          </div>
          <span class="status-tag ${done ? 'status-done' : 'status-idle'}">${done ? '已完成' : item.difficulty}</span>
        `;
        btn.addEventListener('click', () => initScenario(item.id));
        listEl.appendChild(btn);
      }
    } else {
      // Sparring settings
      root.querySelector('#selSize').addEventListener('change', (e) => {
        sparSize = Number(e.target.value);
        startNewSparring();
      });
      root.querySelector('#selDiff').addEventListener('change', (e) => {
        sparDiff = e.target.value;
        updatePrefs({ defaultDifficulty: sparDiff });
      });
      root.querySelector('#selStyle').addEventListener('change', (e) => {
        sparStyle = e.target.value;
        updatePrefs({ defaultStyle: sparStyle });
      });
      root.querySelector('#sparNewGame').addEventListener('click', startNewSparring);
      root.querySelector('#sparUndo').addEventListener('click', handleUndo);
      root.querySelector('#sparPass').addEventListener('click', handlePass);
      root.querySelector('#sparSuggest').addEventListener('click', () => {
        const sugg = getCoachSuggestions(sparState, sparPlayerColor, 1);
        if (sugg.length > 0) {
          sparHintPoint = [sugg[0].row, sugg[0].col];
          ctx.showToast(`教练建议 ${sugg[0].label}：${sugg[0].reason}`);
          render();
        }
      });
      root.querySelector('#sparScoreBtn').addEventListener('click', () => {
        sparScoreInfo = computeFinalScore(sparState);
        render();
      });
      root.querySelector('#sparFinishBtn').addEventListener('click', finishAndReview);

      // Reason & Method Chips
      const rWrap = root.querySelector('#reasonChips');
      for (const r of REASON_TAGS) {
        const btn = document.createElement('button');
        btn.className = `chip ${targetAnn.reasonId === r.id ? 'selected' : ''}`;
        btn.textContent = r.label;
        btn.title = r.hint;
        btn.addEventListener('click', () => setTag('reasonId', r.id));
        rWrap.appendChild(btn);
      }
      const mWrap = root.querySelector('#methodChips');
      for (const m of METHOD_TAGS) {
        const btn = document.createElement('button');
        btn.className = `chip ${targetAnn.methodId === m.id ? 'selected-jade' : ''}`;
        btn.textContent = m.label;
        btn.addEventListener('click', () => setTag('methodId', m.id));
        mWrap.appendChild(btn);
      }

      const noteInput = root.querySelector('#sparNoteInput');
      noteInput.value = targetAnn.note || '';
      noteInput.addEventListener('input', (e) => setNoteText(e.target.value));

      // Recent human moves strip
      const recentEl = root.querySelector('#sparRecentMoves');
      if (recentEl) {
        const humanEntries = sparMoves
          .map((m, idx) => ({ m, idx }))
          .filter(({ m }) => m.color === sparPlayerColor && !m.pass)
          .reverse();

        for (const { m, idx } of humanEntries) {
          const item = document.createElement('div');
          item.className = `move-log-item ${idx === activeMoveIndex ? 'active' : ''}`;
          const tags = [
            m.reasonId ? getReasonLabel(m.reasonId) : '',
            m.methodId ? getMethodLabel(m.methodId) : ''
          ].filter(Boolean).join(' · ');
          item.innerHTML = `
            <span><strong>#${idx + 1} ${coordToLabel(m.row, m.col, sparSize)}</strong> ${m.note ? `— ${m.note}` : ''}</span>
            <span class="muted-text">${tags || '点此补录'}</span>
          `;
          item.addEventListener('click', () => {
            activeMoveIndex = idx;
            render();
          });
          recentEl.appendChild(item);
        }
      }
    }
  }

  initScenario(activeScenarioId);

  return () => {
    if (aiTimer) clearTimeout(aiTimer);
    if (boardView) boardView.destroy();
  };
}
