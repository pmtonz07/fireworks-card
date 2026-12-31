/**
 * Fireworks Engine (HTML5 Canvas)
 * จำลองพลุหลากหลายรูปแบบ (Chrysanthemum, Willow, Ring, Glitter) พร้อมแสงสะท้อนและดวงดาวบนท้องฟ้า
 */
(function (global) {
  // Rich festive multi-color firework palettes (so every rocket bursts into varied vibrant colors!)
  const FESTIVAL_PALETTES = [
    ['#ff3b6b', '#ff85a2', '#fff0b8'], // Ruby Crimson & Gold
    ['#00f0ff', '#60a5fa', '#ffffff'], // Electric Cyan & Ice
    ['#ffe066', '#ff9f1c', '#fffbe6'], // Royal Gold & Amber
    ['#c084fc', '#f472b6', '#fdf4ff'], // Amethyst & Magenta
    ['#34d399', '#2dd4bf', '#fef08a'], // Emerald Mint & Gold
    ['#ff6b6b', '#ffd166', '#ffffff'], // Sunset Coral & Champagne
    ['#38bdf8', '#a78bfa', '#f9a8d4'], // Aurora Sky Trio
    ['#fb7185', '#fbbf24', '#fff7ed'], // Rose Flame & Honey
    ['#a3e635', '#22d3ee', '#fef9c3'], // Neon Lime & Turquoise
    ['#f43f5e', '#c084fc', '#67e8f9'], // Neon Festival Multi
    ['#fde047', '#f472b6', '#60a5fa'], // Carnival Prism
    ['#ffb703', '#fb8500', '#ffecd1']  // Warm Tangerine & Gold
  ];

  const THEME_ACCENT_PALETTES = {
    'midnight-violet': [
      ['#c084fc', '#80f5ff', '#fff0f6'],
      ['#ff6bd6', '#ffe066', '#ffffff']
    ],
    'golden-gala': [
      ['#fde68a', '#f59e0b', '#ffffff'],
      ['#ff7eb6', '#ffd166', '#fffbeb']
    ],
    'sakura-night': [
      ['#fbcfe8', '#f472b6', '#fff1f2'],
      ['#fda4af', '#fde68a', '#ffffff']
    ],
    'aurora-teal': [
      ['#5eead4', '#38bdf8', '#ecfdf5'],
      ['#a78bfa', '#34d399', '#fef08a']
    ]
  };

  class FireworksEngine {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.theme = options.theme || 'midnight-violet';
      this.skyStyle = options.skyStyle || 'mix';
      this.onBurst = options.onBurst || null;
      this.onLaunch = options.onLaunch || null;
      this.rockets = [];
      this.particles = [];
      this.textParticles = [];
      this.stars = [];
      this.intensity = 0.25; // 0 = calm stars only, 1 = full celebration
      this.paused = false;
      this.running = false;
      this.lastTime = 0;
      this.launchCooldown = 0;
      this.lastPaletteIdx = -1;
      this.reducedMotion =
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this._resize = this.resize.bind(this);
      this._loop = this.loop.bind(this);
      this.resize();
      window.addEventListener('resize', this._resize);
    }

    setTheme(theme) {
      this.theme = THEME_ACCENT_PALETTES[theme] ? theme : 'midnight-violet';
    }

    setSkyStyle(style) {
      const valid = ['mix', 'heart', 'star', 'willow'];
      this.skyStyle = valid.includes(style) ? style : 'mix';
    }

    setIntensity(level) {
      this.intensity = Math.max(0, Math.min(1.8, level));
    }

    setPaused(isPaused) {
      this.paused = Boolean(isPaused);
      if (!this.paused) {
        this.lastTime = performance.now();
      }
    }

    clearTextFirework() {
      this.textParticles = [];
      this.rockets = this.rockets.filter((r) => r.style !== 'text');
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.canvas.style.width = this.width + 'px';
      this.canvas.style.height = this.height + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.initStars();
    }

    initStars() {
      const count = Math.min(75, Math.floor((this.width * this.height) / 18000));
      this.stars = [];
      for (let i = 0; i < count; i++) {
        this.stars.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height * 0.78,
          r: 0.6 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.4
        });
      }
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = performance.now();
      requestAnimationFrame(this._loop);
    }

    stop() {
      this.running = false;
    }

    randomPalette() {
      const accents = THEME_ACCENT_PALETTES[this.theme] || THEME_ACCENT_PALETTES['midnight-violet'];
      const pool = FESTIVAL_PALETTES.concat(accents);
      let idx = Math.floor(Math.random() * pool.length);
      if (idx === this.lastPaletteIdx) {
        idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
      }
      this.lastPaletteIdx = idx;
      return pool[idx];
    }

    launchRocket(targetX, targetY, style) {
      if (this.reducedMotion) return;
      const startX =
        targetX !== undefined
          ? targetX + (Math.random() - 0.5) * 80
          : this.width * (0.1 + Math.random() * 0.8);
      const tx =
        targetX !== undefined
          ? targetX
          : Math.max(80, Math.min(this.width - 80, startX + (Math.random() - 0.5) * 140));
      const ty =
        targetY !== undefined
          ? targetY
          : this.height * (0.12 + Math.random() * 0.42);
      const startY = this.height + 12;
      const duration = 0.62 + Math.random() * 0.32;

      this.rockets.push({
        x: startX,
        y: startY,
        startX,
        startY,
        tx,
        ty,
        elapsed: 0,
        duration,
        trail: [],
        palette: this.randomPalette(),
        style: style || this.pickStyle()
      });

      if (this.onLaunch) this.onLaunch();
    }

    triggerBurstAt(x, y, style = 'chrysanthemum', scale = 1.15) {
      this.explode(x, y, this.randomPalette(), style, scale);
    }

    celebrationSalvo(count = 6) {
      if (this.reducedMotion) return;
      // Sweeping New Year's Eve fanfare across the sky (balanced left-to-right arc)
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          if (this.paused) return;
          const frac = count > 1 ? i / (count - 1) : 0.5;
          const x = this.width * (0.12 + frac * 0.76 + (Math.random() - 0.5) * 0.08);
          const y = this.height * (0.14 + Math.random() * 0.32);
          this.launchRocket(x, y);
        }, i * 175);
      }
    }

    launchTextFirework(text, options = {}) {
      const clean = (text || '').trim();
      if (!clean) return Promise.resolve();

      const tx = options.x !== undefined ? options.x : this.width * 0.5;
      const ty = options.y !== undefined ? options.y : this.height * 0.38;
      const customMaxW = options.maxWidth;
      const nameStyle = options.style || 'classic';
      const startX = tx + (Math.random() - 0.5) * 30;
      const startY = this.height + 16;
      const duration = this.reducedMotion ? 0.05 : 0.72;

      return new Promise((resolve) => {
        this.rockets.push({
          x: startX,
          y: startY,
          startX,
          startY,
          tx,
          ty,
          elapsed: 0,
          duration,
          trail: [],
          palette: this.randomPalette(),
          style: 'text',
          text: clean,
          onExplode: () => {
            this.explodeText(tx, ty, clean, customMaxW, nameStyle);
            resolve();
          }
        });
        if (this.onLaunch) this.onLaunch();
      });
    }

    sampleTextPoints(text, centerX, centerY, customMaxW, nameStyle = 'classic') {
      const off = document.createElement('canvas');
      const maxWidth = Math.min(customMaxW || this.width * 0.84, 760);
      const maxHeight = Math.min(this.height * 0.34, 210);
      const offW = Math.max(320, Math.floor(maxWidth + 60));
      const offH = Math.max(160, Math.floor(maxHeight + 60));
      off.width = offW;
      off.height = offH;
      const octx = off.getContext('2d');

      const hasThai = /[\u0E00-\u0E7F]/.test(text);
      const isScript = nameStyle === 'script';
      const fontFamily =
        isScript && !hasThai
          ? `'Dancing Script', 'Segoe Script', cursive`
          : `'Prompt', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;
      const weight = isScript ? (hasThai ? '400' : '700') : '600';

      let fontSize = Math.min(isScript ? 128 : 112, Math.floor(offH * 0.6));
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';

      while (fontSize > 28) {
        octx.font = `${weight} ${fontSize}px ${fontFamily}`;
        const metrics = octx.measureText(text);
        if (metrics.width <= maxWidth) break;
        fontSize -= 4;
      }

      octx.clearRect(0, 0, offW, offH);
      octx.font = `${weight} ${fontSize}px ${fontFamily}`;

      if (isScript && hasThai) {
        // Sleek glowing outline stroke for Thai script style so it looks light & airy
        octx.strokeStyle = '#ffffff';
        octx.lineWidth = Math.max(2.4, fontSize * 0.045);
        octx.lineJoin = 'round';
        octx.strokeText(text, offW / 2, offH / 2);
      } else {
        octx.fillStyle = '#ffffff';
        octx.fillText(text, offW / 2, offH / 2);
      }

      const imgData = octx.getImageData(0, 0, offW, offH).data;
      let step = isScript ? (this.width < 520 ? 3 : 3) : this.width < 520 ? 3 : 4;
      let points = [];

      for (let attempt = 0; attempt < 4; attempt++) {
        points = [];
        for (let y = 0; y < offH; y += step) {
          for (let x = 0; x < offW; x += step) {
            const alpha = imgData[(y * offW + x) * 4 + 3];
            if (alpha > 125) {
              points.push({
                tx: centerX + (x - offW / 2),
                ty: centerY + (y - offH / 2)
              });
            }
          }
        }
        if (points.length <= 680) break;
        step += 1;
      }

      return points;
    }

    explodeText(x, y, text, customMaxW, nameStyle = 'classic') {
      const palette = this.randomPalette();
      const points = this.sampleTextPoints(text, x, y, customMaxW, nameStyle);

      // Compute horizontal bounds of text for smooth gradients (e.g. rainbow)
      let minX = x - 120;
      let maxX = x + 120;
      if (points.length > 0) {
        minX = points[0].tx;
        maxX = points[0].tx;
        for (let i = 1; i < points.length; i++) {
          if (points[i].tx < minX) minX = points[i].tx;
          if (points[i].tx > maxX) maxX = points[i].tx;
        }
      }
      const spanX = Math.max(1, maxX - minX);

      // Luminous explosion flash
      this.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.36,
        color: nameStyle === 'heart' ? '#ffd1e8' : '#fff9dc',
        size: 64,
        isFlash: true
      });

      // Style-specific accompanying halo burst
      if (nameStyle === 'heart') {
        // Parametric heart halo blooming around the name!
        const heartScale = Math.min(this.width, this.height) * 0.0175;
        const heartPalette = ['#ff7eb6', '#ffb3d9', '#fff0f6', '#fda4af'];
        const count = 68;
        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          );
          this.particles.push({
            x,
            y,
            vx: hx * heartScale * 1.48,
            vy: hy * heartScale * 1.48,
            drag: 0.945,
            gravity: 46,
            life: 0,
            maxLife: 1.7 + Math.random() * 0.45,
            color: heartPalette[i % heartPalette.length],
            size: 2.4 + Math.random() * 1.1,
            twinkle: true,
            trail: [],
            trailMax: 6
          });
        }
      } else {
        // Subtle outer starburst ring behind the name
        for (let i = 0; i < 34; i++) {
          const angle = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
          const speed = 155 + Math.random() * 85;
          const ringColor =
            nameStyle === 'rainbow'
              ? `hsl(${Math.round((i / 34) * 360)}, 95%, 72%)`
              : nameStyle === 'willow'
                ? '#ffd166'
                : palette[i % palette.length];
          this.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            drag: 0.955,
            gravity: nameStyle === 'willow' ? 130 : 88,
            life: 0,
            maxLife: 1.1 + Math.random() * 0.45,
            color: ringColor,
            size: 1.8 + Math.random() * 1.1,
            twinkle: true,
            trail: [],
            trailMax: nameStyle === 'willow' ? 9 : 5
          });
        }
      }

      const classicColors = ['#fff6cc', '#ffd86b', palette[0], palette[1] || '#ffffff', '#ffffff'];
      const scriptColors = ['#e0faff', '#a5f3fc', '#fff4cc', '#f9a8d4', '#ffffff'];
      const willowColors = ['#fff6cc', '#ffd166', '#f59e0b', '#fde68a', '#fbbf24'];
      const heartColors = ['#fff0f7', '#ff9ecd', '#fda4af', '#ffd8e8', '#ffffff'];

      for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        const jitterX = (Math.random() - 0.5) * (nameStyle === 'script' ? 0.9 : 1.4);
        const jitterY = (Math.random() - 0.5) * (nameStyle === 'script' ? 0.9 : 1.4);

        let color;
        if (nameStyle === 'rainbow') {
          const ratio = (pt.tx - minX) / spanX;
          const hue = Math.round((ratio * 310 + 10) % 360);
          color = `hsl(${hue}, 96%, 72%)`;
        } else if (nameStyle === 'script') {
          color = scriptColors[i % scriptColors.length];
        } else if (nameStyle === 'willow') {
          color = willowColors[i % willowColors.length];
        } else if (nameStyle === 'heart') {
          color = heartColors[i % heartColors.length];
        } else {
          color = classicColors[i % classicColors.length];
        }

        const isWillow = nameStyle === 'willow';
        const isScript = nameStyle === 'script';

        this.textParticles.push({
          startX: x + (Math.random() - 0.5) * 12,
          startY: y + (Math.random() - 0.5) * 12,
          x,
          y,
          tx: pt.tx + jitterX,
          ty: pt.ty + jitterY,
          vx: (Math.random() - 0.5) * (isWillow ? 10 : 14),
          vy: isWillow ? 26 + Math.random() * 34 : 10 + Math.random() * 24,
          gravity: isWillow ? 118 : 68,
          life: 0,
          burstDuration: (isScript ? 0.52 : 0.56) + Math.random() * 0.14,
          holdDuration: (isWillow ? 1.45 : 1.65) + Math.random() * 0.25,
          fadeDuration: (isWillow ? 1.25 : 0.95) + Math.random() * 0.3,
          color,
          style: nameStyle,
          size: (isScript ? 1.55 : this.width < 520 ? 1.8 : 2.05) + Math.random() * 0.75,
          phase: Math.random() * Math.PI * 2,
          trail: [],
          trailMax: isWillow ? 10 : 5
        });
      }

      if (this.onBurst) this.onBurst('text');
    }

    pickStyle() {
      if (this.skyStyle === 'heart') return 'heart';
      if (this.skyStyle === 'star') return 'star';
      if (this.skyStyle === 'willow') return 'willow';

      // 'mix' mode — rich variety
      const r = Math.random();
      if (r < 0.28) return 'chrysanthemum';
      if (r < 0.52) return 'willow';
      if (r < 0.70) return 'ring';
      if (r < 0.84) return 'double';
      if (r < 0.93) return 'star';
      return 'heart';
    }

    explode(x, y, palette, style, scale = 1) {
      const effectivePalette =
        style === 'willow' && this.skyStyle === 'willow'
          ? ['#fff3c4', '#ffd166', '#f59e0b']
          : palette;

      // Huge atmospheric night-sky glow flash lighting up the sky around the explosion
      const viewScale = Math.max(0.55, Math.min(1.55, Math.min(this.width, this.height) / 680));
      this.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.42,
        color: effectivePalette[0],
        size: 195 * viewScale * scale,
        isFlash: true
      });

      // Parametric Heart Shell (giant full-sky scale!)
      if (style === 'heart') {
        const count = this.width < 600 ? 54 : 76;
        const speedScale = 22 * viewScale * scale;
        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          );
          const spread = 0.92 + Math.random() * 0.16;
          this.particles.push({
            x,
            y,
            vx: hx * speedScale * spread,
            vy: hy * speedScale * spread,
            drag: 0.964,
            gravity: 68,
            life: 0,
            maxLife: 1.65 + Math.random() * 0.45,
            color: effectivePalette[i % effectivePalette.length],
            size: 2.8 + Math.random() * 1.2,
            twinkle: true,
            longRay: true,
            trail: [],
            trailMax: 18
          });
        }
        if (this.onBurst) this.onBurst(style);
        return;
      }

      // Parametric 5-Pointed Star Shell (giant full-sky scale!)
      if (style === 'star') {
        const spikes = 5;
        const outerR = 440 * viewScale * scale;
        const innerR = 195 * viewScale * scale;
        const verts = [];
        for (let i = 0; i < spikes * 2; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const a = (i * Math.PI) / spikes - Math.PI / 2;
          verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
        }
        const segSteps = this.width < 600 ? 6 : 8;
        for (let i = 0; i < verts.length; i++) {
          const a = verts[i];
          const b = verts[(i + 1) % verts.length];
          for (let s = 0; s < segSteps; s++) {
            const u = s / segSteps;
            const vx = (a.x + (b.x - a.x) * u) * (0.95 + Math.random() * 0.1);
            const vy = (a.y + (b.y - a.y) * u) * (0.95 + Math.random() * 0.1);
            this.particles.push({
              x,
              y,
              vx,
              vy,
              drag: 0.965,
              gravity: 75,
              life: 0,
              maxLife: 1.55 + Math.random() * 0.45,
              color: effectivePalette[(i + s) % effectivePalette.length],
              size: 2.7 + Math.random() * 1.2,
              twinkle: true,
              longRay: true,
              trail: [],
              trailMax: 18
            });
          }
        }
        if (this.onBurst) this.onBurst(style);
        return;
      }

      // GIANT Full-Sky Hanabi / New Year's Eve Shell (spans 65%-85% of viewport like the reference video!)
      const isMobile = this.width < 600;
      const grandScale = viewScale * scale;
      const baseCount = style === 'willow' ? 112 : style === 'ring' ? 76 : 126;
      const count = Math.floor(baseCount * (isMobile ? 0.65 : 1));
      const isMultiRainbow = Math.random() < 0.2 && style !== 'willow';
      const hasPistilCore = style !== 'ring' && Math.random() < 0.82;

      // Outer sweeping giant luminous rays with long curved ribbons
      for (let i = 0; i < count; i++) {
        const angle =
          style === 'ring'
            ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.04
            : (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;

        let speed;
        if (style === 'ring') {
          speed = (490 + Math.random() * 65) * grandScale;
        } else if (style === 'willow') {
          // Wide sweeping golden/blue willow umbrella reaching across the entire sky
          const layer = Math.pow(Math.random(), 0.35);
          speed = (240 + layer * 440) * grandScale;
        } else if (style === 'double') {
          speed = (i % 2 === 0 ? 540 + Math.random() * 100 : 300 + Math.random() * 75) * grandScale;
        } else {
          // Full 3D spherical giant chrysanthemum burst
          const layer = Math.pow(Math.random(), 0.38);
          speed = (260 + layer * 410) * grandScale;
        }

        let color;
        if (isMultiRainbow) {
          const hue = Math.round(((angle / (Math.PI * 2)) * 360 + 360) % 360);
          color = `hsl(${hue}, 96%, 68%)`;
        } else if (style === 'double' && i % 2 === 1) {
          color = effectivePalette[2] || '#ffffff';
        } else {
          color = effectivePalette[i % effectivePalette.length];
        }

        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: style === 'willow' ? 0.971 : 0.967,
          gravity: style === 'willow' ? 165 : 108,
          life: 0,
          maxLife: (style === 'willow' ? 2.15 : 1.68) + Math.random() * 0.55,
          color,
          size: (style === 'willow' ? 3.1 : 2.95) + Math.random() * 1.25,
          twinkle: style === 'willow' || Math.random() < 0.45,
          longRay: true,
          trail: [],
          trailMax: style === 'willow' ? 34 : 26
        });
      }

      // Dense luminous inner Pistil flower sphere (like the glowing lavender/pink bloom inside giant gold rays in 00:06!)
      if (hasPistilCore) {
        const corePalette = this.randomPalette();
        const coreCount = isMobile ? 42 : 68;
        for (let i = 0; i < coreCount; i++) {
          const angle = (i / coreCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
          const layer = Math.pow(Math.random(), 0.45);
          const speed = (100 + layer * 220) * grandScale;
          this.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            drag: 0.956,
            gravity: 66,
            life: 0,
            maxLife: 1.15 + Math.random() * 0.4,
            color: corePalette[i % corePalette.length],
            size: 2.5 + Math.random() * 1.0,
            twinkle: true,
            longRay: true,
            trail: [],
            trailMax: 16
          });
        }
      }

      if (this.onBurst) this.onBurst(style);
    }

    loop(now) {
      if (!this.running) return;
      requestAnimationFrame(this._loop);
      // When paused (e.g. editor drawer open) and no active test firework, skip rendering completely!
      if (
        this.paused &&
        this.rockets.length === 0 &&
        this.particles.length === 0 &&
        this.textParticles.length === 0
      ) {
        return;
      }
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt, now * 0.001);
      this.render(now * 0.001);
    }

    update(dt) {
      // Spawn festive New Year's Eve fireworks (lively rhythmic waves, balanced & never overwhelming)
      const maxParticles = this.width < 600 ? 820 : 1480;
      if (!this.reducedMotion && !this.paused && this.intensity > 0) {
        this.launchCooldown -= dt;
        if (this.launchCooldown <= 0 && this.particles.length < maxParticles) {
          // Pick a lively target zone (slightly favoring outer thirds when celebrating so center stays legible)
          const pickBalancedX = () => {
            const lane = Math.random();
            if (lane < 0.36) return this.width * (0.09 + Math.random() * 0.28);
            if (lane < 0.72) return this.width * (0.63 + Math.random() * 0.28);
            return this.width * (0.34 + Math.random() * 0.32);
          };

          const firstX = pickBalancedX();
          this.launchRocket(firstX, this.height * (0.12 + Math.random() * 0.36));

          // Frequently fire a joyful opposite-side partner rocket (New Year's Eve cadence!)
          if (Math.random() < Math.min(0.68, 0.38 * this.intensity)) {
            const partnerX =
              firstX < this.width * 0.5
                ? this.width * (0.58 + Math.random() * 0.32)
                : this.width * (0.1 + Math.random() * 0.32);
            setTimeout(() => {
              if (!this.paused && this.particles.length < maxParticles) {
                this.launchRocket(partnerX, this.height * (0.14 + Math.random() * 0.34));
              }
            }, 170 + Math.random() * 150);

            // Occasional celebratory 3rd accent rocket on high intensity
            if (this.intensity >= 1.15 && Math.random() < 0.24) {
              setTimeout(() => {
                if (!this.paused && this.particles.length < maxParticles) {
                  this.launchRocket(
                    this.width * (0.28 + Math.random() * 0.44),
                    this.height * (0.12 + Math.random() * 0.22)
                  );
                }
              }, 380 + Math.random() * 140);
            }
          }

          const baseInterval = 1.05 / Math.max(0.35, this.intensity);
          this.launchCooldown = baseInterval * (0.62 + Math.random() * 0.52);
        }
      }

      // Update rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.elapsed += dt;
        const t = Math.min(1, r.elapsed / r.duration);
        // Ease-out upward launch
        const ease = 1 - Math.pow(1 - t, 2.2);
        const prevX = r.x;
        const prevY = r.y;
        r.x = r.startX + (r.tx - r.startX) * t;
        r.y = r.startY + (r.ty - r.startY) * ease;
        r.trail.push({ x: prevX, y: prevY });
        if (r.trail.length > 10) r.trail.shift();

        if (t >= 1) {
          if (r.onExplode) {
            r.onExplode();
          } else {
            this.explode(r.tx, r.ty, r.palette, r.style, 0.95 + Math.random() * 0.35);
          }
          this.rockets.splice(i, 1);
        }
      }

      // Update particles
      const dragFrame = dt * 60;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        if (p.isFlash) continue;

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > p.trailMax) p.trail.shift();

        const damp = Math.pow(p.drag, dragFrame);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Update text firework particles (Burst -> Shimmer Hold -> Graceful Gravity Cascade)
      for (let i = this.textParticles.length - 1; i >= 0; i--) {
        const tp = this.textParticles[i];
        tp.life += dt;
        const totalLife = tp.burstDuration + tp.holdDuration + tp.fadeDuration;
        if (tp.life >= totalLife) {
          this.textParticles.splice(i, 1);
          continue;
        }

        tp.trail.push({ x: tp.x, y: tp.y });
        if (tp.trail.length > (tp.trailMax || 5)) tp.trail.shift();

        if (tp.life <= tp.burstDuration) {
          const p = tp.life / tp.burstDuration;
          // Fast explosive ease-out from rocket center to letter target
          const ease = 1 - Math.pow(1 - p, 3.2);
          tp.x = tp.startX + (tp.tx - tp.startX) * ease;
          tp.y = tp.startY + (tp.ty - tp.startY) * ease;
        } else if (tp.life <= tp.burstDuration + tp.holdDuration) {
          // Gentle hovering shimmer in letter shape with very slow drift
          const holdElapsed = tp.life - tp.burstDuration;
          const drift = tp.style === 'willow' ? 12 : 4.5;
          tp.x = tp.tx + Math.sin(holdElapsed * 3.2 + tp.phase) * 0.8;
          tp.y = tp.ty + holdElapsed * drift;
        } else {
          // Dissolve into falling stardust
          tp.vy += (tp.gravity || 68) * dt;
          tp.vx *= Math.pow(0.98, dragFrame);
          tp.x += tp.vx * dt;
          tp.y += tp.vy * dt;
        }
      }
    }

    render(timeSec) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Subtle twinkling stars
      ctx.save();
      for (const s of this.stars) {
        const alpha = 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(timeSec * s.speed + s.phase));
        ctx.fillStyle = `rgba(255, 250, 235, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Draw rockets
      for (const r of this.rockets) {
        if (r.trail.length > 1) {
          for (let i = 1; i < r.trail.length; i++) {
            const alpha = (i / r.trail.length) * 0.75;
            ctx.strokeStyle = `rgba(255, 238, 190, ${alpha.toFixed(3)})`;
            ctx.lineWidth = (i / r.trail.length) * 2.6;
            ctx.beginPath();
            ctx.moveTo(r.trail[i - 1].x, r.trail[i - 1].y);
            ctx.lineTo(r.trail[i].x, r.trail[i].y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw particles
      for (const p of this.particles) {
        const progress = p.life / p.maxLife;
        if (p.isFlash) {
          const alpha = (1 - progress) * 0.45;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * (0.6 + progress));
          grad.addColorStop(0, `rgba(255, 255, 240, ${alpha.toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 220, 140, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.6 + progress), 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        let alpha = 1 - Math.pow(progress, 1.6);
        if (p.twinkle && progress > 0.42) {
          alpha *= 0.45 + 0.55 * Math.sin(p.life * 38 + p.x);
        }
        if (alpha <= 0.02) continue;

        if (p.trail.length > 2) {
          const len = p.trail.length;
          const p0 = p.trail[0];
          const p1 = p.trail[Math.floor(len * 0.38)];
          const p2 = p.trail[Math.floor(len * 0.72)];
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          // Soft outer fading tail (p0 -> p1)
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = alpha * (p.longRay ? 0.24 : 0.2);
          ctx.lineWidth = Math.max(0.7, p.size * 0.45);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Mid glowing arc (p1 -> p2)
          ctx.globalAlpha = alpha * (p.longRay ? 0.56 : 0.42);
          ctx.lineWidth = Math.max(1.0, p.size * 0.78);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();

          // Bright leading streak (p2 -> head)
          ctx.globalAlpha = alpha * (p.longRay ? 0.92 : 0.68);
          ctx.lineWidth = Math.max(1.3, p.size * 1.05);
          ctx.beginPath();
          ctx.moveTo(p2.x, p2.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }

        // White-hot glowing spark tip (gives that sharp radiant chrysanthemum gleam!)
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.longRay && progress < 0.45 ? '#fffdf5' : p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.9, p.size * (1 - progress * 0.35)), 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw text firework sparks with radiant glow
      for (const tp of this.textParticles) {
        const holdEnd = tp.burstDuration + tp.holdDuration;
        let alpha = 1;
        if (tp.life < 0.08) {
          alpha = tp.life / 0.08;
        } else if (tp.life > holdEnd) {
          const fadeP = (tp.life - holdEnd) / tp.fadeDuration;
          alpha = Math.max(0, 1 - Math.pow(fadeP, 1.4));
        }

        // Warm twinkling sparkle effect
        const shimmer = 0.72 + 0.28 * Math.sin(tp.life * 26 + tp.phase);
        const finalAlpha = alpha * shimmer;
        if (finalAlpha <= 0.02) continue;

        // Motion trail during burst, willow weep, & fall phases (single fast stroke)
        const showTrail =
          tp.life <= tp.burstDuration ||
          tp.life > holdEnd ||
          tp.style === 'willow';
        if (tp.trail.length > 1 && showTrail) {
          const oldest = tp.trail[0];
          ctx.strokeStyle = tp.color;
          ctx.lineCap = 'round';
          ctx.globalAlpha = finalAlpha * (tp.style === 'willow' ? 0.62 : 0.45);
          ctx.lineWidth = Math.max(0.9, tp.size * 0.78);
          ctx.beginPath();
          ctx.moveTo(oldest.x, oldest.y);
          ctx.lineTo(tp.x, tp.y);
          ctx.stroke();
        }

        // Soft glowing halo
        ctx.globalAlpha = finalAlpha * (tp.style === 'rainbow' ? 0.45 : 0.32);
        ctx.fillStyle = tp.color;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, tp.size * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Bright white-gold core (rainbow keeps vivid colored core with glitter white sparkle)
        ctx.globalAlpha = finalAlpha;
        ctx.fillStyle =
          tp.style === 'rainbow' && Math.sin(tp.life * 22 + tp.phase) < 0.65
            ? tp.color
            : '#fffdf4';
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, tp.size * 0.88, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  global.FireworksEngine = FireworksEngine;
})(window);
