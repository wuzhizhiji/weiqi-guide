// 核心课程视图 — 12 节交互式棋盘微课

import { BLACK, createBoardFromSetup, playMove, coordToLabel } from '../engine/board.js';
import { LESSON_STAGES, LESSONS } from '../data/lessons.js';
import { loadStore, markLessonCompleted, updatePrefs } from '../store/storage.js';
import { GoBoardView, playStoneSound } from './boardView.js';

export function mountLearnView(root, ctx) {
  const store = loadStore();
  let activeLessonId = ctx.initialState?.lessonId || LESSONS[0].id;
  let stepIndex = 0;
  let stepSolved = false;
  let boardState = null;
  let feedback = null; // { type: 'jade' | 'danger', title, text }
  let boardView = null;

  function getActiveLesson() {
    return LESSONS.find((l) => l.id === activeLessonId) || LESSONS[0];
  }

  function initStep(idx) {
    const lesson = getActiveLesson();
    stepIndex = Math.max(0, Math.min(lesson.steps.length - 1, idx));
    const step = lesson.steps[stepIndex];
    stepSolved = !step.interactive;
    feedback = null;
    boardState = createBoardFromSetup(lesson.boardSize, step.black || [], step.white || [], step.turn || BLACK);

    // If this is a pure reading final step, mark lesson completed when reached
    if (!step.interactive && stepIndex === lesson.steps.length - 1) {
      markLessonCompleted(lesson.id);
      ctx.refreshBadges();
    }
    render();
  }

  function handleBoardClick(row, col) {
    const lesson = getActiveLesson();
    const step = lesson.steps[stepIndex];
    if (!step.interactive || stepSolved) return;

    const prefs = loadStore().prefs;
    const isExpected = (step.expectedMoves || []).some(([er, ec]) => er === row && ec === col);

    if (isExpected) {
      const res = playMove(boardState, row, col, step.turn || BLACK);
      if (res.ok) {
        boardState = res.state;
        stepSolved = true;
        playStoneSound(res.captured.length > 0 ? 'capture' : 'place', prefs.soundEnabled);
        feedback = {
          type: 'jade',
          title: `落子 ${coordToLabel(row, col, lesson.boardSize)} 正确 ✓`,
          text: step.successMsg
        };
        if (stepIndex === lesson.steps.length - 1) {
          markLessonCompleted(lesson.id);
          ctx.refreshBadges();
        }
        render();
      }
    } else {
      feedback = {
        type: 'danger',
        title: `落子 ${coordToLabel(row, col, lesson.boardSize)} 再想想`,
        text: step.failMsg || '这一手还没打中要害，再观察一下棋盘提示。'
      };
      render();
    }
  }

  function render() {
    const lesson = getActiveLesson();
    const step = lesson.steps[stepIndex];
    const currentStore = loadStore();
    const completedSet = new Set(currentStore.completedLessons);
    const prefs = currentStore.prefs;
    const lessonIdx = LESSONS.findIndex((l) => l.id === lesson.id);

    root.innerHTML = `
      <div class="workspace-grid">
        <section class="board-column">
          <div class="board-frame">
            <div class="board-canvas-wrap" id="learnBoardMount"></div>
          </div>

          <div class="board-status-bar">
            <span class="turn-pill">
              <span class="stone-dot ${(step.turn || BLACK) === BLACK ? 'black' : 'white'}"></span>
              ${(step.turn || BLACK) === BLACK ? '黑方视角' : '白方视角'} · ${lesson.boardSize}×${lesson.boardSize}
            </span>
            <span>步骤 ${stepIndex + 1} / ${lesson.steps.length}</span>
          </div>

          <div class="lens-bar">
            <button class="lens-btn ${prefs.showLiberties ? 'active' : ''}" id="learnToggleLib">显示气数</button>
            <button class="lens-btn ${prefs.mobileConfirm ? 'active' : ''}" id="learnToggleConfirm">防误触确认</button>
          </div>
        </section>

        <section class="side-column">
          <article class="panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">${lesson.title}</h2>
                <p class="panel-sub">${lesson.summary}</p>
              </div>
              <span class="status-tag ${completedSet.has(lesson.id) ? 'status-done' : 'status-idle'}">
                ${completedSet.has(lesson.id) ? '已掌握' : '学习中'}
              </span>
            </div>

            <div class="divider"></div>

            <h3 style="margin:0 0 8px;font-size:15px;color:var(--accent-gold);">${step.title}</h3>
            <p style="margin:0 0 12px;font-size:14px;color:var(--text-primary);">${step.text}</p>

            ${step.interactive ? `
              <div class="callout ${stepSolved ? 'jade' : ''}" style="margin-bottom:12px;">
                <div class="callout-title">${stepSolved ? '实操已验证' : '动手验证'}</div>
                <div>${step.prompt}</div>
              </div>
            ` : ''}

            ${feedback ? `
              <div class="callout ${feedback.type}" style="margin-bottom:12px;">
                <div class="callout-title">${feedback.title}</div>
                <div>${feedback.text}</div>
              </div>
            ` : ''}

            <div class="btn-row">
              <button class="btn" id="learnPrevStep" ${stepIndex === 0 ? 'disabled' : ''}>上一步</button>
              ${step.interactive ? `<button class="btn" id="learnResetStep">重摆本步</button>` : ''}
              ${stepIndex < lesson.steps.length - 1 ? `
                <button class="btn btn-gold" id="learnNextStep" ${step.interactive && !stepSolved ? 'disabled' : ''}>
                  继续下一步 →
                </button>
              ` : `
                <button class="btn btn-gold" id="learnNextLesson" ${step.interactive && !stepSolved ? 'disabled' : ''}>
                  ${lessonIdx < LESSONS.length - 1 ? '下一节课程 →' : '全部完成 · 去策略演习 →'}
                </button>
              `}
            </div>
          </article>

          <article class="panel">
            <div class="panel-header">
              <h2 class="panel-title">课程目录（${completedSet.size} / ${LESSONS.length}）</h2>
            </div>
            <div class="stage-list" id="lessonCurriculum"></div>
          </article>
        </section>
      </div>
    `;

    // Mount Canvas board
    const mount = root.querySelector('#learnBoardMount');
    boardView = new GoBoardView(mount, {
      interactive: Boolean(step.interactive && !stepSolved),
      ghostColor: step.turn || BLACK,
      mobileConfirm: prefs.mobileConfirm,
      onIntersectClick: handleBoardClick
    });
    boardView.setOverlays({
      showLiberties: prefs.showLiberties,
      highlights: stepSolved ? [] : (step.highlights || []),
      arrows: stepSolved ? [] : (step.arrows || [])
    });
    boardView.setState(boardState);

    // Populate curriculum grouped by stage
    const currEl = root.querySelector('#lessonCurriculum');
    for (const stage of LESSON_STAGES) {
      const stageLessons = LESSONS.filter((l) => l.stageId === stage.id);
      const groupWrap = document.createElement('div');
      groupWrap.innerHTML = `
        <div style="font-size:12.5px;font-weight:600;color:var(--accent-gold);margin-bottom:6px;">
          ${stage.title} <span style="color:var(--text-muted);font-weight:400;">· ${stage.subtitle}</span>
        </div>
      `;
      const list = document.createElement('div');
      list.style.display = 'grid';
      list.style.gap = '6px';

      for (const l of stageLessons) {
        const done = completedSet.has(l.id);
        const btn = document.createElement('button');
        btn.className = `list-item ${l.id === lesson.id ? 'active' : ''}`;
        btn.innerHTML = `
          <span style="font-size:13.5px;">${l.title}</span>
          <span class="status-tag ${done ? 'status-done' : 'status-idle'}">${done ? '已完成' : `${l.boardSize}路`}</span>
        `;
        btn.addEventListener('click', () => {
          activeLessonId = l.id;
          initStep(0);
        });
        list.appendChild(btn);
      }
      groupWrap.appendChild(list);
      currEl.appendChild(groupWrap);
    }

    // Bind controls
    root.querySelector('#learnToggleLib').addEventListener('click', () => {
      updatePrefs({ showLiberties: !loadStore().prefs.showLiberties });
      render();
    });
    root.querySelector('#learnToggleConfirm').addEventListener('click', () => {
      updatePrefs({ mobileConfirm: !loadStore().prefs.mobileConfirm });
      render();
    });
    root.querySelector('#learnPrevStep').addEventListener('click', () => initStep(stepIndex - 1));
    const resetBtn = root.querySelector('#learnResetStep');
    if (resetBtn) resetBtn.addEventListener('click', () => initStep(stepIndex));

    const nextStepBtn = root.querySelector('#learnNextStep');
    if (nextStepBtn) nextStepBtn.addEventListener('click', () => initStep(stepIndex + 1));

    const nextLessonBtn = root.querySelector('#learnNextLesson');
    if (nextLessonBtn) {
      nextLessonBtn.addEventListener('click', () => {
        if (lessonIdx < LESSONS.length - 1) {
          activeLessonId = LESSONS[lessonIdx + 1].id;
          initStep(0);
        } else {
          ctx.navigate('practice');
        }
      });
    }
  }

  initStep(0);

  return () => {
    if (boardView) boardView.destroy();
  };
}
