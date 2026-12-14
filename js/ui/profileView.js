// 成长画像视图 — 个人思考偏差统计、学习进度与本地备份恢复

import { LESSONS } from '../data/lessons.js';
import { SCENARIOS } from '../data/scenarios.js';
import { PUZZLES } from '../data/puzzles.js';
import { REASON_TAGS, METHOD_TAGS } from '../data/tags.js';
import { aggregateBiasStats } from '../engine/review.js';
import {
  loadStore,
  exportBackupJSON,
  importBackupJSON,
  resetAllData
} from '../store/storage.js';

export function mountProfileView(root, ctx) {
  let confirmReset = false;

  function render() {
    const store = loadStore();
    const stats = aggregateBiasStats(store.games);

    const maxReason = Math.max(1, ...Object.values(stats.reasonCounts));
    const maxMethod = Math.max(1, ...Object.values(stats.methodCounts));

    const reasonRows = REASON_TAGS
      .map((t) => ({ ...t, count: stats.reasonCounts[t.id] || 0 }))
      .sort((a, b) => b.count - a.count);

    const methodRows = METHOD_TAGS
      .map((t) => ({ ...t, count: stats.methodCounts[t.id] || 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const mistakeLabelMap = {
      missed_save: '漏救打吃危棋',
      self_atari: '自紧气被叫吃',
      missed_capture: '错失直接提子',
      low_efficiency: '开局一线过低',
      tactical_miss: '错失全局要点',
      self_eye: '误填己方真眼'
    };

    const mistakeEntries = Object.entries(stats.mistakeCounts).sort((a, b) => b[1] - a[1]);

    root.innerHTML = `
      <div class="stat-grid">
        <div class="stat-tile">
          <div class="stat-value">${store.completedLessons.length} / ${LESSONS.length}</div>
          <div class="stat-label">核心微课掌握</div>
        </div>
        <div class="stat-tile">
          <div class="stat-value">${store.completedScenarios.length} / ${SCENARIOS.length}</div>
          <div class="stat-label">策略剧本演练</div>
        </div>
        <div class="stat-tile">
          <div class="stat-value">${store.solvedPuzzles.length} / ${PUZZLES.length}</div>
          <div class="stat-label">死活闯关（错题本 ${store.wrongBook.length} 题）</div>
        </div>
        <div class="stat-tile">
          <div class="stat-value">${stats.logRate}%</div>
          <div class="stat-label">思考记录覆盖率（共 ${stats.loggedMoves}/${stats.totalHumanMoves} 手）</div>
        </div>
      </div>

      <article class="panel" style="margin-bottom:18px;">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">个人思考偏差与盲区洞察</h2>
            <p class="panel-sub">综合你已保存的 ${stats.analyzedGames} 局棋谱、手记标签与快速复盘失误分布生成</p>
          </div>
        </div>
        <div style="display:grid;gap:12px;" id="biasCards">
          ${stats.biases.map((b, idx) => `
            <div class="callout ${b.severity === 'high' ? 'danger' : b.severity === 'medium' ? '' : 'jade'}" style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
              <div style="flex:1;min-width:240px;">
                <div class="callout-title">${b.title}</div>
                <div style="font-size:13.5px;color:var(--text-secondary);">${b.description}</div>
              </div>
              <button class="btn btn-sm ${b.severity === 'high' ? 'btn-gold' : ''}" data-bias-idx="${idx}">
                ${b.actionLabel} →
              </button>
            </div>
          `).join('')}
        </div>
      </article>

      <div class="profile-grid">
        <article class="panel">
          <div class="panel-header">
            <h2 class="panel-title">常用落子原因分布</h2>
            <span class="muted-text">按对局打卡统计</span>
          </div>
          ${stats.loggedMoves === 0 ? `
            <p class="muted-text">暂无打卡记录，对弈或复盘时点选原因标签即可自动统计。</p>
          ` : reasonRows.map((r) => `
            <div class="bar-row">
              <span>${r.label}</span>
              <div class="bar-track">
                <div class="bar-fill" style="width:${Math.round((r.count / maxReason) * 100)}%;"></div>
              </div>
              <span style="text-align:right;font-family:var(--font-mono);color:var(--text-secondary);">${r.count}</span>
            </div>
          `).join('')}
        </article>

        <article class="panel">
          <div class="panel-header">
            <h2 class="panel-title">常用手法与高频失误类型</h2>
            <span class="muted-text">手法 vs 盲区</span>
          </div>
          ${methodRows.map((m) => `
            <div class="bar-row">
              <span>${m.label}</span>
              <div class="bar-track">
                <div class="bar-fill jade" style="width:${Math.round((m.count / maxMethod) * 100)}%;"></div>
              </div>
              <span style="text-align:right;font-family:var(--font-mono);color:var(--text-secondary);">${m.count}</span>
            </div>
          `).join('')}

          <div class="divider"></div>
          <div class="field-label">复盘高频失误分类</div>
          ${mistakeEntries.length === 0 ? `
            <p class="muted-text" style="margin:0;">暂无明显高频失误记录。</p>
          ` : `
            <div class="chip-group">
              ${mistakeEntries.map(([type, count]) => `
                <span class="status-tag status-wrong">${mistakeLabelMap[type] || type} ×${count}</span>
              `).join('')}
            </div>
          `}
        </article>
      </div>

      <article class="panel" style="margin-top:18px;">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">本地数据备份与恢复</h2>
            <p class="panel-sub">所有课程进度、错题本与带思考记录的棋谱均安全保存在本机浏览器中（100% 离线）</p>
          </div>
        </div>
        <div class="btn-row">
          <button class="btn btn-gold" id="profExportJson">导出备份 (.json)</button>
          <button class="btn" id="profImportBtn">导入备份文件</button>
          <input type="file" id="profFileInput" accept=".json,application/json" class="hidden" />
          ${confirmReset ? `
            <button class="btn btn-danger" id="profConfirmReset">确认清空并恢复初始示例？</button>
            <button class="btn" id="profCancelReset">取消</button>
          ` : `
            <button class="btn btn-danger" id="profAskReset">重置本地数据</button>
          `}
        </div>
      </article>
    `;

    // Bind bias action buttons
    root.querySelectorAll('[data-bias-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.biasIdx);
        const target = stats.biases[idx]?.actionTarget;
        if (!target) return;
        ctx.navigate(target.tab, target);
      });
    });

    // Export JSON
    root.querySelector('#profExportJson').addEventListener('click', () => {
      const json = exportBackupJSON();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sushi-weiqi-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      ctx.showToast('已导出 JSON 本地备份 ✓');
    });

    // Import JSON
    const fileInput = root.querySelector('#profFileInput');
    root.querySelector('#profImportBtn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        importBackupJSON(text);
        ctx.refreshBadges();
        ctx.showToast('备份导入成功 ✓');
        render();
      } catch (err) {
        ctx.showToast(err.message || '导入失败，请检查文件格式');
      }
    });

    // 2-step reset
    const askBtn = root.querySelector('#profAskReset');
    if (askBtn) {
      askBtn.addEventListener('click', () => {
        confirmReset = true;
        render();
      });
    }
    const cancelBtn = root.querySelector('#profCancelReset');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        confirmReset = false;
        render();
      });
    }
    const confBtn = root.querySelector('#profConfirmReset');
    if (confBtn) {
      confBtn.addEventListener('click', () => {
        resetAllData();
        confirmReset = false;
        ctx.refreshBadges();
        ctx.showToast('已重置为初始状态（保留示例对局）');
        render();
      });
    }
  }

  render();
  return () => {};
}
