/**
 * Interlocking Jigsaw Swap Puzzle Engine (Canvas + True Bezier Tabs/Blanks)
 * แต่ละช่องมีรูปทรงจิ๊กซอว์โค้งต่อกันจริง แตะชิ้นที่ 1 แล้วแตะชิ้นที่ 2 เพื่อสลับตำแหน่ง
 */
(function (global) {
  class JigsawPuzzle {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.gridSize = options.gridSize || 3;
      this.onSelectChange = options.onSelectChange || (() => {});
      this.onSwap = options.onSwap || (() => {});
      this.onSolve = options.onSolve || (() => {});

      this.pieces = []; // pieces[slotIndex] = originalTileIndex
      this.hEdges = []; // horizontal interior edges: +1 tab down, -1 tab up
      this.vEdges = []; // vertical interior edges: +1 tab right, -1 tab left
      this.selectedSlot = null;
      this.hoveredSlot = null;
      this.animatingSwap = null;
      this.isSolved = false;
      this.seamAlpha = 1;
      this.rafId = null;

      this.boardW = 460;
      this.boardH = 368;
      this.canvasMargin = 18;
      this.pad = 0;
      this.dpr = 1;
      this._lastTouchTs = 0;
      this._lastHandledTs = 0;
      this.sourceCanvas = document.createElement('canvas');
      this.sourceCtx = this.sourceCanvas.getContext('2d');
      this.image = null;

      this._onTouchStart = this.handleTouchStart.bind(this);
      this._onPointerDown = this.handlePointerDown.bind(this);
      this._onClick = this.handleClick.bind(this);
      this._onPointerMove = this.handlePointerMove.bind(this);
      this._onPointerLeave = () => {
        this.hoveredSlot = null;
        this.requestRender();
      };
      this.canvas.addEventListener('touchstart', this._onTouchStart, { passive: false });
      this.canvas.addEventListener('pointerdown', this._onPointerDown);
      this.canvas.addEventListener('click', this._onClick);
      this.canvas.addEventListener('pointermove', this._onPointerMove);
      this.canvas.addEventListener('pointerleave', this._onPointerLeave);
    }

    destroy() {
      this.canvas.removeEventListener('touchstart', this._onTouchStart);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      this.canvas.removeEventListener('click', this._onClick);
      this.canvas.removeEventListener('pointermove', this._onPointerMove);
      this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
      if (this.rafId) cancelAnimationFrame(this.rafId);
    }

    setup(img, gridSize = 3) {
      this.image = img;
      this.gridSize = Math.max(2, Math.min(4, Number(gridSize) || 3));
      this.selectedSlot = null;
      this.hoveredSlot = null;
      this.animatingSwap = null;
      this.isSolved = false;
      this.seamAlpha = 1;

      this.computeDimensions();
      this.preparePaddedSource();
      this.generateEdges();
      this.shufflePieces();
      this.onSelectChange(null);
      this.render();
    }

    computeDimensions() {
      const iw = (this.image && (this.image.naturalWidth || this.image.width)) || 5;
      const ih = (this.image && (this.image.naturalHeight || this.image.height)) || 4;
      // Adapt board aspect ratio directly to the photo (supports 9:16 vertical selfies through 16:9 landscapes!)
      const rawRatio = iw / Math.max(1, ih);
      const ratio = Math.max(0.5, Math.min(1.85, rawRatio));

      const maxW = Math.min(460, window.innerWidth - 52);
      const maxH = Math.min(520, Math.max(260, window.innerHeight - 215));

      let bw = maxW;
      let bh = bw / ratio;
      if (bh > maxH) {
        bh = maxH;
        bw = bh * ratio;
      }

      this.boardW = Math.max(180, Math.floor(bw));
      this.boardH = Math.max(180, Math.floor(bh));
      this.cellW = this.boardW / this.gridSize;
      this.cellH = this.boardH / this.gridSize;
      this.tabSize = Math.min(this.cellW, this.cellH) * 0.23;
      this.pad = Math.ceil(this.tabSize * 1.45);
      this.canvasMargin = Math.max(12, Math.ceil(this.tabSize * 0.55));

      const totalW = this.boardW + this.canvasMargin * 2;
      const totalH = this.boardH + this.canvasMargin * 2;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dpr = dpr;
      this.canvas.width = Math.floor(totalW * dpr);
      this.canvas.height = Math.floor(totalH * dpr);
      this.canvas.style.width = totalW + 'px';
      this.canvas.style.height = totalH + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    preparePaddedSource() {
      // Render the full photo inside boardW x boardH (contain + subtle blurred backdrop only if extreme ratio)
      // with edge-clamped padding of size `this.pad` on all 4 sides so protruding tabs never show blank gaps.
      const p = this.pad;
      const w = this.boardW;
      const h = this.boardH;
      this.sourceCanvas.width = w + p * 2;
      this.sourceCanvas.height = h + p * 2;
      const sctx = this.sourceCtx;

      const base = document.createElement('canvas');
      base.width = w;
      base.height = h;
      const bctx = base.getContext('2d');

      const iw = this.image.naturalWidth || this.image.width || w;
      const ih = this.image.naturalHeight || this.image.height || h;
      const imgRatio = iw / Math.max(1, ih);
      const boardRatio = w / Math.max(1, h);

      // If aspect ratios closely match (all normal portrait/square/landscape photos), fill cleanly edge-to-edge;
      // if an ultra-extreme screenshot exceeds clamp bounds, use contain over dark fill so nothing gets cut off.
      const scale =
        Math.abs(imgRatio - boardRatio) < 0.08
          ? Math.max(w / iw, h / ih)
          : Math.min(w / iw, h / ih);
      const sw = iw * scale;
      const sh = ih * scale;
      const ox = (w - sw) / 2;
      const oy = (h - sh) / 2;

      bctx.fillStyle = '#120b24';
      bctx.fillRect(0, 0, w, h);
      bctx.drawImage(this.image, ox, oy, sw, sh);

      // Center
      sctx.drawImage(base, p, p);
      // Edge clamping (top, bottom, left, right, corners)
      sctx.drawImage(base, 0, 0, w, 1, p, 0, w, p);
      sctx.drawImage(base, 0, h - 1, w, 1, p, p + h, w, p);
      sctx.drawImage(base, 0, 0, 1, h, 0, p, p, h);
      sctx.drawImage(base, w - 1, 0, 1, h, p + w, p, p, h);
      sctx.drawImage(base, 0, 0, 1, 1, 0, 0, p, p);
      sctx.drawImage(base, w - 1, 0, 1, 1, p + w, 0, p, p);
      sctx.drawImage(base, 0, h - 1, 1, 1, 0, p + h, p, p);
      sctx.drawImage(base, w - 1, h - 1, 1, 1, p + w, p + h, p, p);
    }

    generateEdges() {
      const n = this.gridSize;
      // Deterministic pleasant alternating-random edge pattern
      this.hEdges = [];
      for (let r = 0; r < n - 1; r++) {
        const row = [];
        for (let c = 0; c < n; c++) {
          row.push((r + c) % 2 === 0 ? 1 : -1);
        }
        this.hEdges.push(row);
      }
      this.vEdges = [];
      for (let r = 0; r < n; r++) {
        const row = [];
        for (let c = 0; c < n - 1; c++) {
          row.push((r + c) % 2 === 0 ? 1 : -1);
        }
        this.vEdges.push(row);
      }
    }

    shufflePieces() {
      const total = this.gridSize * this.gridSize;
      this.pieces = Array.from({ length: total }, (_, i) => i);

      // Keep shuffling until it's a genuinely scrambled puzzle (at least half out of place)
      let attempts = 0;
      do {
        for (let i = total - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.pieces[i], this.pieces[j]] = [this.pieces[j], this.pieces[i]];
        }
        attempts++;
      } while (this.countCorrect() > Math.floor(total * 0.35) && attempts < 20);

      if (this.checkSolved()) {
        [this.pieces[0], this.pieces[1]] = [this.pieces[1], this.pieces[0]];
      }
    }

    countCorrect() {
      let ok = 0;
      for (let i = 0; i < this.pieces.length; i++) {
        if (this.pieces[i] === i) ok++;
      }
      return ok;
    }

    checkSolved() {
      for (let i = 0; i < this.pieces.length; i++) {
        if (this.pieces[i] !== i) return false;
      }
      return true;
    }

    buildSlotPath(r, c, offsetX = 0, offsetY = 0) {
      const n = this.gridSize;
      const x = c * this.cellW + offsetX;
      const y = r * this.cellH + offsetY;
      const w = this.cellW;
      const h = this.cellH;

      // Edge signs: +1 pushes outward from this cell, -1 pushes inward
      const top = r === 0 ? 0 : -this.hEdges[r - 1][c];
      const right = c === n - 1 ? 0 : this.vEdges[r][c];
      const bottom = r === n - 1 ? 0 : this.hEdges[r][c];
      const left = c === 0 ? 0 : -this.vEdges[r][c - 1];

      const path = new Path2D();
      path.moveTo(x, y);
      this.traceEdge(path, x, y, x + w, y, top);
      this.traceEdge(path, x + w, y, x + w, y + h, right);
      this.traceEdge(path, x + w, y + h, x, y + h, bottom);
      this.traceEdge(path, x, y + h, x, y, left);
      path.closePath();
      return path;
    }

    traceEdge(path, x1, y1, x2, y2, dir) {
      if (dir === 0) {
        path.lineTo(x2, y2);
        return;
      }
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      // Unit tangent (tx, ty) and outward normal (nx, ny) for clockwise rectangle traversal
      const tx = dx / len;
      const ty = dy / len;
      // Clockwise normal pointing outward is (ty, -tx)
      const nx = ty * dir;
      const ny = -tx * dir;

      const tab = Math.min(this.cellW, this.cellH) * 0.21;
      const pt = (u, v) => [
        x1 + dx * u + nx * tab * v,
        y1 + dy * u + ny * tab * v
      ];

      // Classic smooth jigsaw neck & head curves
      const [p1x, p1y] = pt(0.35, 0);
      const [c1x, c1y] = pt(0.41, -0.1);
      const [c2x, c2y] = pt(0.33, 0.96);
      const [p2x, p2y] = pt(0.5, 1.0);
      const [c3x, c3y] = pt(0.67, 0.96);
      const [c4x, c4y] = pt(0.59, -0.1);
      const [p3x, p3y] = pt(0.65, 0);

      path.lineTo(p1x, p1y);
      path.bezierCurveTo(c1x, c1y, c2x, c2y, p2x, p2y);
      path.bezierCurveTo(c3x, c3y, c4x, c4y, p3x, p3y);
      path.lineTo(x2, y2);
    }

    hitTestSlot(px, py) {
      const n = this.gridSize;
      // IMPORTANT: Reset canvas transform to identity before isPointInPath!
      // Otherwise high-DPI mobile screens (dpr = 2/3) scale the Path2D by dpr while (px, py)
      // stays in CSS pixels, causing taps to miss or hit only the top-left corner.
      if (typeof Path2D !== 'undefined') {
        this.ctx.save();
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        try {
          for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
              const path = this.buildSlotPath(r, c);
              if (this.ctx.isPointInPath(path, px, py)) {
                return r * n + c;
              }
            }
          }
        } finally {
          this.ctx.restore();
        }
      }
      // Fallback to grid bounds
      const col = Math.min(n - 1, Math.max(0, Math.floor(px / this.cellW)));
      const row = Math.min(n - 1, Math.max(0, Math.floor(py / this.cellH)));
      return row * n + col;
    }

    clientToBoardCoords(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      const totalW = this.boardW + this.canvasMargin * 2;
      const totalH = this.boardH + this.canvasMargin * 2;
      return {
        x: ((clientX - rect.left) / rect.width) * totalW - this.canvasMargin,
        y: ((clientY - rect.top) / rect.height) * totalH - this.canvasMargin
      };
    }

    handlePointerMove(e) {
      if (e.pointerType === 'touch' || this.isSolved || this.animatingSwap) return;
      const { x, y } = this.clientToBoardCoords(e.clientX, e.clientY);
      const slot = this.hitTestSlot(x, y);
      if (slot !== this.hoveredSlot) {
        this.hoveredSlot = slot;
        this.requestRender();
      }
    }

    handleTouchStart(e) {
      if (this.isSolved || this.animatingSwap) return;
      const touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      e.preventDefault();
      this._lastTouchTs = performance.now();
      this.handleTapAt(touch.clientX, touch.clientY);
    }

    handlePointerDown(e) {
      if (this.isSolved || this.animatingSwap) return;
      // Avoid double firing when touchstart already handled a mobile tap
      if (e.pointerType === 'touch' || performance.now() - this._lastTouchTs < 450) {
        return;
      }
      this.handleTapAt(e.clientX, e.clientY);
    }

    handleClick(e) {
      if (this.isSolved || this.animatingSwap) return;
      // Fallback for WebViews that only deliver click events
      if (performance.now() - this._lastHandledTs < 450) {
        return;
      }
      this.handleTapAt(e.clientX, e.clientY);
    }

    handleTapAt(clientX, clientY) {
      this._lastHandledTs = performance.now();
      this.hoveredSlot = null;
      const { x, y } = this.clientToBoardCoords(clientX, clientY);
      const slot = this.hitTestSlot(x, y);

      if (this.selectedSlot === null) {
        this.selectedSlot = slot;
        this.onSelectChange(slot);
        this.requestRender();
        return;
      }

      if (this.selectedSlot === slot) {
        this.selectedSlot = null;
        this.onSelectChange(null);
        this.requestRender();
        return;
      }

      const slotA = this.selectedSlot;
      const slotB = slot;
      this.selectedSlot = null;
      this.onSelectChange(null);
      this.animateSwap(slotA, slotB);
    }

    animateSwap(slotA, slotB) {
      this.onSwap();
      const start = performance.now();
      const duration = 260;

      this.animatingSwap = { slotA, slotB, progress: 0 };

      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        // Smooth ease-in-out cubic
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        this.animatingSwap.progress = eased;
        this.render();

        if (t < 1) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          // Commit swap
          [this.pieces[slotA], this.pieces[slotB]] = [
            this.pieces[slotB],
            this.pieces[slotA]
          ];
          this.animatingSwap = null;
          this.render();

          if (this.checkSolved()) {
            this.triggerSolveAnimation();
          }
        }
      };

      this.rafId = requestAnimationFrame(tick);
    }

    triggerSolveAnimation() {
      this.isSolved = true;
      const start = performance.now();
      const duration = 560;

      const fadeSeams = (now) => {
        const t = Math.min(1, (now - start) / duration);
        this.seamAlpha = 1 - t;
        this.render();
        if (t < 1) {
          this.rafId = requestAnimationFrame(fadeSeams);
        } else {
          this.seamAlpha = 0;
          this.render();
          this.onSolve();
        }
      };

      this.rafId = requestAnimationFrame(fadeSeams);
    }

    requestRender() {
      if (this.animatingSwap) return;
      this.render();
    }

    drawPiece(slotIdx, pieceIdx, opts = {}) {
      const ctx = this.ctx;
      const n = this.gridSize;
      const slotR = Math.floor(slotIdx / n);
      const slotC = slotIdx % n;
      const homeR = Math.floor(pieceIdx / n);
      const homeC = pieceIdx % n;

      const offsetX = opts.offsetX || 0;
      const offsetY = opts.offsetY || 0;
      const scale = opts.scale || 1;
      const isSelected = Boolean(opts.isSelected);
      const isHovered = Boolean(opts.isHovered);

      const cx = (slotC + 0.5) * this.cellW + offsetX;
      const cy = (slotR + 0.5) * this.cellH + offsetY;
      const path = this.buildSlotPath(slotR, slotC, offsetX, offsetY);

      ctx.save();
      if (scale !== 1) {
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        ctx.translate(-cx, -cy);
      }

      // Drop shadow for lifted / animating pieces
      if (isSelected || opts.elevated) {
        ctx.save();
        ctx.shadowColor = isSelected
          ? 'rgba(255, 224, 130, 0.72)'
          : 'rgba(6, 2, 18, 0.65)';
        ctx.shadowBlur = isSelected ? 22 : 16;
        ctx.shadowOffsetY = isSelected ? 6 : 8;
        ctx.fillStyle = '#000';
        ctx.fill(path);
        ctx.restore();
      }

      // Clip & paint image slice shifted from piece's home cell to slot's cell
      ctx.save();
      ctx.clip(path);
      const imgX = (slotC - homeC) * this.cellW - this.pad + offsetX;
      const imgY = (slotR - homeR) * this.cellH - this.pad + offsetY;
      ctx.drawImage(this.sourceCanvas, imgX, imgY);

      if (isHovered && !isSelected && !this.isSolved) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fill(path);
      }
      ctx.restore();

      // Tactile jigsaw seams
      if (this.seamAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = this.seamAlpha;
        ctx.strokeStyle = isSelected
          ? 'rgba(255, 232, 152, 0.98)'
          : 'rgba(18, 8, 36, 0.75)';
        ctx.lineWidth = isSelected ? 2.8 : 1.5;
        ctx.stroke(path);

        if (!isSelected) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
          ctx.lineWidth = 0.7;
          ctx.stroke(path);
        }
        ctx.restore();
      }

      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      const m = this.canvasMargin;
      ctx.clearRect(0, 0, this.boardW + m * 2, this.boardH + m * 2);

      ctx.save();
      ctx.translate(m, m);

      // Subtle board backdrop frame
      ctx.save();
      ctx.fillStyle = 'rgba(10, 5, 24, 0.92)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.fillRect(-2, -2, this.boardW + 4, this.boardH + 4);
      ctx.strokeRect(-2, -2, this.boardW + 4, this.boardH + 4);
      ctx.restore();

      if (this.seamAlpha <= 0.01 && this.isSolved) {
        // Draw spotless completed photo
        ctx.drawImage(this.sourceCanvas, -this.pad, -this.pad);
        ctx.restore();
        return;
      }

      const n = this.gridSize;
      const total = n * n;
      const swap = this.animatingSwap;

      // Pass 1: Draw all non-elevated pieces
      for (let slot = 0; slot < total; slot++) {
        if (slot === this.selectedSlot) continue;
        if (swap && (slot === swap.slotA || slot === swap.slotB)) continue;
        this.drawPiece(slot, this.pieces[slot], {
          isHovered: slot === this.hoveredSlot
        });
      }

      // Pass 2: Draw selected piece elevated on top
      if (this.selectedSlot !== null && !swap) {
        this.drawPiece(this.selectedSlot, this.pieces[this.selectedSlot], {
          scale: 1.055,
          isSelected: true
        });
      }

      // Pass 3: Draw animating swap pieces flying smoothly between their slots
      if (swap) {
        const { slotA, slotB, progress } = swap;
        const rA = Math.floor(slotA / n);
        const cA = slotA % n;
        const rB = Math.floor(slotB / n);
        const cB = slotB % n;

        const dx = (cB - cA) * this.cellW;
        const dy = (rB - rA) * this.cellH;
        const lift = Math.sin(progress * Math.PI);

        this.drawPiece(slotB, this.pieces[slotB], {
          offsetX: -dx * progress,
          offsetY: -dy * progress,
          scale: 1 + lift * 0.04,
          elevated: true
        });

        this.drawPiece(slotA, this.pieces[slotA], {
          offsetX: dx * progress,
          offsetY: dy * progress,
          scale: 1 + lift * 0.075,
          isSelected: true,
          elevated: true
        });
      }

      ctx.restore();
    }
  }

  global.JigsawPuzzle = JigsawPuzzle;
})(window);
