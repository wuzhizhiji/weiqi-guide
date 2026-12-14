// Reusable HiDPI Canvas Go Board Component + Pure-Code Stone Audio Synthesizer

import {
  EMPTY, BLACK, WHITE,
  COL_LETTERS,
  getHoshiPoints,
  getAllGroups,
  estimateInfluence
} from '../engine/board.js';

let audioCtx = null;

export function playStoneSound(type = 'place', enabled = true) {
  if (!enabled) return;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type === 'capture' ? 'triangle' : 'sine';

    if (type === 'capture') {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } else {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.045);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }
  } catch {
    // Ignore audio errors on headless or restricted environments
  }
}

export class GoBoardView {
  constructor(containerEl, options = {}) {
    this.container = containerEl;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'go-board-canvas';
    this.canvas.setAttribute('aria-label', '围棋棋盘');
    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this.state = null;
    this.interactive = options.interactive ?? true;
    this.ghostColor = options.ghostColor ?? BLACK;
    this.mobileConfirm = options.mobileConfirm ?? false;
    this.onIntersectClick = options.onIntersectClick || null;

    this.overlays = {
      showLiberties: false,
      showTerritory: false,
      showMoveNumbers: false,
      moveNumbers: null, // Map<"r,c", number>
      highlights: [],    // [{ row, col, text, tone }]
      arrows: [],        // [{ from:[r,c], to:[r,c] }]
      playedHighlight: null, // [r, c]
      suggestedMove: null    // [r, c]
    };

    this.hoverPoint = null;
    this.pendingPoint = null;
    this.metrics = { cssSize: 480, margin: 28, cell: 40 };

    this._bindEvents();
    this._setupResizeObserver();
  }

  _setupResizeObserver() {
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.render());
      this._ro.observe(this.container);
    } else {
      window.addEventListener('resize', () => this.render());
    }
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.interactive || !this.state) return;
      const pt = this._eventToCoord(e);
      const changed = (pt?.row !== this.hoverPoint?.row) || (pt?.col !== this.hoverPoint?.col);
      this.hoverPoint = pt;
      if (changed) this.render();
    });

    this.canvas.addEventListener('mouseleave', () => {
      if (this.hoverPoint) {
        this.hoverPoint = null;
        this.render();
      }
    });

    this.canvas.addEventListener('click', (e) => {
      if (!this.interactive || !this.state || !this.onIntersectClick) return;
      const pt = this._eventToCoord(e);
      if (!pt) return;

      const idx = pt.row * this.state.size + pt.col;
      if (this.state.grid[idx] !== EMPTY) {
        this.pendingPoint = null;
        this.render();
        return;
      }

      const useTwoTap = this.mobileConfirm || (window.innerWidth <= 720 && this.mobileConfirm);
      if (useTwoTap) {
        if (this.pendingPoint && this.pendingPoint.row === pt.row && this.pendingPoint.col === pt.col) {
          this.pendingPoint = null;
          this.render();
          this.onIntersectClick(pt.row, pt.col);
        } else {
          this.pendingPoint = { row: pt.row, col: pt.col };
          this.render();
        }
      } else {
        this.pendingPoint = null;
        this.onIntersectClick(pt.row, pt.col);
      }
    });
  }

  _eventToCoord(e) {
    if (!this.state) return null;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const { margin, cell } = this.metrics;
    const col = Math.round((x - margin) / cell);
    const row = Math.round((y - margin) / cell);
    if (row < 0 || row >= this.state.size || col < 0 || col >= this.state.size) {
      return null;
    }
    // Check click tolerance within 0.48 cell radius
    const px = margin + col * cell;
    const py = margin + row * cell;
    if (Math.hypot(x - px, y - py) > cell * 0.48) {
      return null;
    }
    return { row, col };
  }

  setState(boardState) {
    this.state = boardState;
    this.pendingPoint = null;
    this.render();
  }

  setInteractive(val) {
    this.interactive = Boolean(val);
    if (!this.interactive) {
      this.hoverPoint = null;
      this.pendingPoint = null;
    }
    this.canvas.style.cursor = this.interactive ? 'pointer' : 'default';
    this.render();
  }

  setGhostColor(color) {
    this.ghostColor = color;
    this.render();
  }

  setMobileConfirm(val) {
    this.mobileConfirm = Boolean(val);
    this.pendingPoint = null;
    this.render();
  }

  setOverlays(partial) {
    this.overlays = { ...this.overlays, ...partial };
    this.render();
  }

  clearPending() {
    this.pendingPoint = null;
    this.render();
  }

  destroy() {
    if (this._ro) this._ro.disconnect();
  }

  render() {
    if (!this.state) return;
    const size = this.state.size;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const rect = this.container.getBoundingClientRect();
    const cssSize = Math.max(260, Math.floor(rect.width || 480));

    if (this.canvas.width !== Math.round(cssSize * dpr) || this.canvas.height !== Math.round(cssSize * dpr)) {
      this.canvas.width = Math.round(cssSize * dpr);
      this.canvas.height = Math.round(cssSize * dpr);
      this.canvas.style.width = `${cssSize}px`;
      this.canvas.style.height = `${cssSize}px`;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Compute clean spacing
    const padRatio = size === 19 ? 0.068 : 0.082;
    const margin = Math.round(cssSize * padRatio);
    const boardSpan = cssSize - margin * 2;
    const cell = boardSpan / (size - 1);
    this.metrics = { cssSize, margin, cell };

    // 1. Soft-lit Kaya Wood Surface (Night-friendly warm timber)
    const grad = ctx.createLinearGradient(0, 0, cssSize, cssSize);
    grad.addColorStop(0, '#C79B5E');
    grad.addColorStop(0.55, '#BC8F53');
    grad.addColorStop(1, '#AE8046');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssSize, cssSize);

    // Subtle organic wood grain lines
    ctx.save();
    ctx.strokeStyle = 'rgba(72, 42, 14, 0.055)';
    ctx.lineWidth = 1;
    const grainStep = Math.max(5, cssSize / 58);
    for (let y = 4; y < cssSize; y += grainStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      const wave = Math.sin(y * 0.05) * 3.5;
      ctx.bezierCurveTo(cssSize * 0.33, y + wave, cssSize * 0.66, y - wave, cssSize, y + (wave * 0.4));
      ctx.stroke();
    }
    ctx.restore();

    // Inner subtle vignette for Dark Zen warmth
    const vig = ctx.createRadialGradient(
      cssSize * 0.5, cssSize * 0.48, cssSize * 0.28,
      cssSize * 0.5, cssSize * 0.5, cssSize * 0.72
    );
    vig.addColorStop(0, 'rgba(255, 240, 210, 0.05)');
    vig.addColorStop(1, 'rgba(20, 13, 6, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cssSize, cssSize);

    // 2. Grid lines
    ctx.strokeStyle = 'rgba(28, 19, 10, 0.82)';
    for (let i = 0; i < size; i++) {
      const pos = Math.round(margin + i * cell) + 0.5;
      ctx.lineWidth = (i === 0 || i === size - 1) ? 1.5 : 1;

      // Horizontal
      ctx.beginPath();
      ctx.moveTo(margin, pos);
      ctx.lineTo(margin + boardSpan, pos);
      ctx.stroke();

      // Vertical
      ctx.beginPath();
      ctx.moveTo(pos, margin);
      ctx.lineTo(pos, margin + boardSpan);
      ctx.stroke();
    }

    // 3. Hoshi star points
    ctx.fillStyle = 'rgba(26, 17, 9, 0.88)';
    const hoshiRadius = Math.max(2.6, cell * 0.095);
    for (const [hr, hc] of getHoshiPoints(size)) {
      ctx.beginPath();
      ctx.arc(margin + hc * cell, margin + hr * cell, hoshiRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Coordinates along top & left
    ctx.fillStyle = 'rgba(34, 23, 12, 0.68)';
    const coordFontSize = Math.max(9, Math.min(12, Math.round(margin * 0.42)));
    ctx.font = `600 ${coordFontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < size; i++) {
      const pos = margin + i * cell;
      const letter = COL_LETTERS[i];
      const numStr = String(size - i);
      ctx.fillText(letter, pos, margin * 0.44);
      ctx.fillText(letter, pos, cssSize - margin * 0.42);
      ctx.fillText(numStr, margin * 0.44, pos);
      ctx.fillText(numStr, cssSize - margin * 0.42, pos);
    }

    // 5. Training Lens: Territory/Influence shading on empty points
    if (this.overlays.showTerritory) {
      const { influence } = estimateInfluence(this.state);
      const box = cell * 0.44;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const idx = r * size + c;
          if (this.state.grid[idx] !== EMPTY) continue;
          const val = influence[idx];
          if (Math.abs(val) < 0.25) continue;
          const cx = margin + c * cell;
          const cy = margin + r * cell;
          const alpha = Math.min(0.55, Math.abs(val) * 0.5);
          ctx.fillStyle = val > 0
            ? `rgba(17, 18, 22, ${alpha})`
            : `rgba(246, 241, 232, ${alpha})`;
          ctx.fillRect(cx - box / 2, cy - box / 2, box, box);
        }
      }
    }

    // 6. Ko marker
    if (this.state.koPoint) {
      const [kr, kc] = this.state.koPoint;
      const kx = margin + kc * cell;
      const ky = margin + kr * cell;
      const r = cell * 0.22;
      ctx.strokeStyle = '#9E2B20';
      ctx.lineWidth = 2;
      ctx.strokeRect(kx - r, ky - r, r * 2, r * 2);
    }

    // 7. Stones
    const stoneR = cell * 0.465;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const val = this.state.grid[r * size + c];
        if (val === EMPTY) continue;
        const cx = margin + c * cell;
        const cy = margin + r * cell;
        this._drawStone(ctx, cx, cy, stoneR, val, 1.0);
      }
    }

    // 8. Last move ring
    if (this.state.lastMove && !this.state.lastMove.pass && this.state.lastMove.row >= 0) {
      const { row, col, color } = this.state.lastMove;
      const lx = margin + col * cell;
      const ly = margin + row * cell;
      ctx.strokeStyle = color === BLACK ? 'rgba(204, 164, 105, 0.92)' : 'rgba(28, 25, 22, 0.85)';
      ctx.lineWidth = Math.max(1.5, cell * 0.055);
      ctx.beginPath();
      ctx.arc(lx, ly, stoneR * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 9. Optional Move Numbers overlay
    if (this.overlays.showMoveNumbers && this.overlays.moveNumbers) {
      const numSize = Math.max(9, Math.round(stoneR * 0.72));
      ctx.font = `700 ${numSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const [key, num] of this.overlays.moveNumbers.entries()) {
        const [r, c] = key.split(',').map(Number);
        const v = this.state.grid[r * size + c];
        if (v === EMPTY) continue;
        const cx = margin + c * cell;
        const cy = margin + r * cell;
        ctx.fillStyle = v === BLACK ? '#ECE7DE' : '#181A1D';
        ctx.fillText(String(num), cx, cy + 0.5);
      }
    }

    // 10. Training Lens: Group Liberties & Atari danger rings
    if (this.overlays.showLiberties) {
      const { groups } = getAllGroups(this.state);
      for (const g of groups) {
        const isDanger = g.libertyCount === 1;
        const isWarn = g.libertyCount === 2;
        if (isDanger) {
          ctx.strokeStyle = '#CC6356';
          ctx.lineWidth = Math.max(2, cell * 0.065);
          for (const [sr, sc] of g.stones) {
            ctx.beginPath();
            ctx.arc(margin + sc * cell, margin + sr * cell, stoneR * 0.86, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        // Badge on first stone of group
        const [ar, ac] = g.stones[0];
        const ax = margin + ac * cell;
        const ay = margin + ar * cell;
        const badgeR = Math.max(7, stoneR * 0.46);
        ctx.fillStyle = isDanger ? '#CC6356' : isWarn ? '#CCA469' : 'rgba(24, 26, 29, 0.85)';
        ctx.beginPath();
        ctx.arc(ax, ay, badgeR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDanger || isWarn ? '#111214' : '#ECE7DE';
        ctx.font = `700 ${Math.max(8, Math.round(badgeR * 1.15))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isDanger ? '危' : String(g.libertyCount), ax, ay + 0.5);
      }
    }

    // 11. Lesson / Scenario Marker Highlights
    for (const h of (this.overlays.highlights || [])) {
      const hx = margin + h.col * cell;
      const hy = margin + h.row * cell;
      const hasStone = this.state.grid[h.row * size + h.col] !== EMPTY;
      const colors = {
        gold: { bg: 'rgba(204, 164, 105, 0.92)', fg: '#111214', ring: '#CCA469' },
        jade: { bg: 'rgba(99, 163, 130, 0.92)', fg: '#111214', ring: '#63A382' },
        danger: { bg: 'rgba(204, 99, 86, 0.94)', fg: '#FFFFFF', ring: '#CC6356' },
        muted: { bg: 'rgba(32, 35, 39, 0.86)', fg: '#ECE7DE', ring: '#A69F95' }
      }[h.tone || 'gold'];

      const r = hasStone ? stoneR * 0.55 : stoneR * 0.62;
      ctx.fillStyle = colors.bg;
      ctx.beginPath();
      ctx.arc(hx, hy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(17, 18, 20, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (h.text) {
        const len = h.text.length;
        const fSize = Math.max(8, Math.round(r * (len > 1 ? 0.72 : 0.98)));
        ctx.fillStyle = colors.fg;
        ctx.font = `700 ${fSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(h.text, hx, hy + 0.5);
      }
    }

    // 12. Review Comparison Rings: Played ('原') vs Suggested ('荐')
    if (this.overlays.playedHighlight) {
      const [pr, pc] = this.overlays.playedHighlight;
      const px = margin + pc * cell;
      const py = margin + pr * cell;
      ctx.strokeStyle = '#CC6356';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(px, py, stoneR * 0.92, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.overlays.suggestedMove) {
      const [sr, sc] = this.overlays.suggestedMove;
      const sx = margin + sc * cell;
      const sy = margin + sr * cell;
      ctx.fillStyle = 'rgba(99, 163, 130, 0.28)';
      ctx.beginPath();
      ctx.arc(sx, sy, stoneR * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#387A59';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = '#111214';
      ctx.beginPath();
      ctx.arc(sx, sy, stoneR * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#63A382';
      ctx.font = `700 ${Math.max(9, Math.round(stoneR * 0.65))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('荐', sx, sy + 0.5);
    }

    // 13. Arrows
    for (const arr of (this.overlays.arrows || [])) {
      this._drawArrow(
        ctx,
        margin + arr.from[1] * cell,
        margin + arr.from[0] * cell,
        margin + arr.to[1] * cell,
        margin + arr.to[0] * cell,
        cell
      );
    }

    // 14. Ghost Hover Stone or Mobile Pending Target Reticle
    if (this.interactive && this.pendingPoint) {
      const { row, col } = this.pendingPoint;
      const px = margin + col * cell;
      const py = margin + row * cell;
      this._drawStone(ctx, px, py, stoneR, this.ghostColor, 0.68);
      ctx.strokeStyle = '#CCA469';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(px, py, stoneR * 1.05, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.interactive && this.hoverPoint && !this.mobileConfirm) {
      const { row, col } = this.hoverPoint;
      if (this.state.grid[row * size + col] === EMPTY) {
        this._drawStone(ctx, margin + col * cell, margin + row * cell, stoneR, this.ghostColor, 0.42);
      }
    }

    ctx.restore();
  }

  _drawStone(ctx, cx, cy, r, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;

    // Shadow
    ctx.fillStyle = 'rgba(12, 8, 4, 0.42)';
    ctx.beginPath();
    ctx.arc(cx + r * 0.09, cy + r * 0.11, r * 0.99, 0, Math.PI * 2);
    ctx.fill();

    // Body gradient
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    if (color === BLACK) {
      g.addColorStop(0, '#44484F');
      g.addColorStop(0.35, '#1D1F23');
      g.addColorStop(1, '#090A0B');
    } else {
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.58, '#EFEAE1');
      g.addColorStop(1, '#C5BDB0');
    }

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color === BLACK ? 'rgba(255,255,255,0.08)' : 'rgba(60, 48, 36, 0.25)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.restore();
  }

  _drawArrow(ctx, x1, y1, x2, y2, cell) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = Math.max(8, cell * 0.32);
    ctx.save();
    ctx.strokeStyle = 'rgba(204, 164, 105, 0.9)';
    ctx.fillStyle = 'rgba(204, 164, 105, 0.95)';
    ctx.lineWidth = Math.max(2, cell * 0.08);
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(angle) * headLen * 0.6, y2 - Math.sin(angle) * headLen * 0.6);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
