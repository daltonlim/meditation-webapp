/**
 * Stillwater Ambient Visual Engine
 * 60fps Canvas backdrop with 5 selectable calming scenes, breath-reactive glow,
 * interactive water ripples, and worry-release stardust bursts.
 */

export const VISUAL_SCENES = [
  {
    id: 'aurora',
    name: 'Aurora Mist',
    subtitle: 'Northern lights & midnight stars',
    swatch: 'linear-gradient(135deg, #0b122b 0%, #1d4ed8 45%, #2dd4bf 100%)',
    accent: '#5eead4'
  },
  {
    id: 'ocean',
    name: 'Bioluminescent Sea',
    subtitle: 'Luminous waves & deep teal calm',
    swatch: 'linear-gradient(135deg, #041b2d 0%, #0e7490 50%, #38bdf8 100%)',
    accent: '#38bdf8'
  },
  {
    id: 'forest',
    name: 'Twilight Fireflies',
    subtitle: 'Misty peaks & drifting warm light',
    swatch: 'linear-gradient(135deg, #071917 0%, #134e4a 55%, #facc15 100%)',
    accent: '#fde047'
  },
  {
    id: 'ripples',
    name: 'Zen Ripples',
    subtitle: 'Tap anywhere for gentle water rings',
    swatch: 'linear-gradient(135deg, #0c1021 0%, #312e81 55%, #a5b4fc 100%)',
    accent: '#a5b4fc'
  },
  {
    id: 'ember',
    name: 'Warm Dusk',
    subtitle: 'Evening rose-amber embers',
    swatch: 'linear-gradient(135deg, #1b0f24 0%, #7c2d12 55%, #fb923c 100%)',
    accent: '#fdba74'
  }
];

export class AmbientVisualEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sceneId = 'aurora';
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.time = 0;
    this.breathEnergy = 0.25;
    this.targetBreathEnergy = 0.25;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.stars = [];
    this.particles = [];
    this.ripples = [];
    this.stardust = [];

    this.resize();
    this.seedEntities();
    this.bindEvents();
    this.rafId = null;
    this.lastTs = performance.now();
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  seedEntities() {
    this.stars = Array.from({ length: 78 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.78,
      r: 0.6 + Math.random() * 1.4,
      twinkleOffset: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 1.5
    }));

    this.particles = Array.from({ length: 44 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.45,
      r: 1.4 + Math.random() * 3.4,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.55
    }));
  }

  setScene(sceneId) {
    if (!VISUAL_SCENES.some((s) => s.id === sceneId)) return;
    this.sceneId = sceneId;
    if (sceneId === 'ripples') {
      this.spawnRipple(this.width * 0.5, this.height * 0.42, 1.15);
    }
  }

  setBreathEnergy(val) {
    this.targetBreathEnergy = Math.max(0, Math.min(1, val));
  }

  spawnRipple(x, y, strength = 1) {
    this.ripples.push({
      x,
      y,
      r: 8,
      maxR: (160 + Math.random() * 120) * strength,
      alpha: 0.52 * strength,
      speed: 1.1 + Math.random() * 0.55
    });
    if (this.ripples.length > 24) this.ripples.shift();
  }

  burstStardust(x, y) {
    for (let i = 0; i < 65; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
      const speed = 0.7 + Math.random() * 2.6;
      this.stardust.push({
        x: x + (Math.random() - 0.5) * 140,
        y: y + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed * 0.8,
        vy: Math.sin(angle) * speed - 0.5,
        r: 1.5 + Math.random() * 3.0,
        life: 1,
        decay: 0.005 + Math.random() * 0.006,
        hue: Math.random() < 0.5 ? 185 + Math.random() * 45 : 35 + Math.random() * 30
      });
    }
  }

  start() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  update(dt) {
    const speedFactor = this.reducedMotion ? 0.2 : 1;
    this.time += dt * speedFactor;
    this.breathEnergy += (this.targetBreathEnergy - this.breathEnergy) * Math.min(1, dt * 3.5);

    // Periodic ambient ripple in Zen Ripples scene
    if (this.sceneId === 'ripples' && Math.random() < dt * 0.42) {
      this.spawnRipple(
        this.width * (0.15 + Math.random() * 0.7),
        this.height * (0.15 + Math.random() * 0.7),
        0.9
      );
    }

    // Update particles
    for (const p of this.particles) {
      p.x += p.vx * (dt * 60) * speedFactor;
      p.y += p.vy * (dt * 60) * speedFactor;
      p.phase += dt * 1.4;
      if (p.y < -20) {
        p.y = this.height + 20;
        p.x = Math.random() * this.width;
      }
      if (p.x < -20) p.x = this.width + 20;
      if (p.x > this.width + 20) p.x = -20;
    }

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += rp.speed * (dt * 60) * (this.reducedMotion ? 0.4 : 1);
      rp.alpha *= Math.pow(0.985, dt * 60);
      if (rp.r > rp.maxR || rp.alpha < 0.01) {
        this.ripples.splice(i, 1);
      }
    }

    // Update worry-release stardust
    for (let i = this.stardust.length - 1; i >= 0; i--) {
      const s = this.stardust[i];
      s.x += s.vx * (dt * 60);
      s.y += s.vy * (dt * 60);
      s.vy -= 0.012 * (dt * 60);
      s.life -= s.decay * (dt * 60);
      if (s.life <= 0) this.stardust.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    if (this.sceneId === 'aurora') {
      this.drawAurora(ctx, w, h);
    } else if (this.sceneId === 'ocean') {
      this.drawOcean(ctx, w, h);
    } else if (this.sceneId === 'forest') {
      this.drawForest(ctx, w, h);
    } else if (this.sceneId === 'ripples') {
      this.drawRipplesScene(ctx, w, h);
    } else {
      this.drawEmber(ctx, w, h);
    }

    // Breath-reactive ambient center glow
    const glowR = Math.min(w, h) * (0.34 + this.breathEnergy * 0.16);
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, glowR);
    const glowAlpha = 0.06 + this.breathEnergy * 0.11;
    glow.addColorStop(0, this.getGlowColor(glowAlpha));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Interactive ripples overlay (works across every scene!)
    for (const rp of this.ripples) {
      ctx.save();
      ctx.strokeStyle = this.getGlowColor(rp.alpha);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();

      if (rp.r > 24) {
        ctx.strokeStyle = this.getGlowColor(rp.alpha * 0.45);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r * 0.68, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Worry release stardust particles
    for (const s of this.stardust) {
      ctx.save();
      ctx.fillStyle = `hsla(${s.hue}, 90%, 78%, ${s.life})`;
      ctx.shadowColor = `hsla(${s.hue}, 95%, 72%, ${s.life})`;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  getGlowColor(alpha) {
    const map = {
      aurora: `rgba(94, 234, 212, ${alpha})`,
      ocean: `rgba(56, 189, 248, ${alpha})`,
      forest: `rgba(250, 204, 21, ${alpha})`,
      ripples: `rgba(165, 180, 252, ${alpha})`,
      ember: `rgba(251, 146, 60, ${alpha})`
    };
    return map[this.sceneId] || `rgba(129, 140, 248, ${alpha})`;
  }

  drawStars(ctx, w, h, maxAlpha = 0.75) {
    for (const st of this.stars) {
      const pulse = 0.45 + 0.55 * Math.sin(this.time * st.speed + st.twinkleOffset);
      ctx.fillStyle = `rgba(226, 238, 255, ${pulse * maxAlpha})`;
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAurora(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#050816');
    bg.addColorStop(0.55, '#0c1631');
    bg.addColorStop(1, '#091124');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    this.drawStars(ctx, w, h, 0.7);

    // 3 flowing silk aurora curtains
    const bands = [
      { yBase: h * 0.28, amp: 55, freq: 0.0026, speed: 0.32, color1: 'rgba(45, 212, 191, 0.20)', color2: 'rgba(99, 102, 241, 0.02)' },
      { yBase: h * 0.36, amp: 68, freq: 0.0021, speed: -0.24, color1: 'rgba(129, 140, 248, 0.20)', color2: 'rgba(192, 132, 252, 0.02)' },
      { yBase: h * 0.22, amp: 44, freq: 0.0031, speed: 0.19, color1: 'rgba(56, 189, 248, 0.16)', color2: 'rgba(16, 185, 129, 0.01)' }
    ];

    bands.forEach((b, idx) => {
      const grad = ctx.createLinearGradient(0, b.yBase - 140, 0, b.yBase + 190);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.35, b.color1);
      grad.addColorStop(1, b.color2);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      const step = Math.max(24, w / 28);
      for (let x = 0; x <= w + step; x += step) {
        const wave =
          Math.sin(x * b.freq + this.time * b.speed + idx * 1.4) * b.amp +
          Math.cos(x * b.freq * 0.55 - this.time * b.speed * 0.7) * (b.amp * 0.55);
        ctx.lineTo(x, b.yBase + wave - this.breathEnergy * 18);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });

    // Soft floating ambient bokeh motes
    for (const p of this.particles) {
      const a = p.alpha * (0.45 + 0.55 * Math.sin(p.phase));
      ctx.fillStyle = `rgba(165, 243, 252, ${a * 0.55})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawOcean(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#041220');
    bg.addColorStop(0.5, '#072438');
    bg.addColorStop(1, '#03131f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    this.drawStars(ctx, w, h, 0.35);

    // 4 layered undulating bioluminescent ocean waves
    const waves = [
      { y: h * 0.55, amp: 24, freq: 0.004, speed: 0.55, fill: 'rgba(14, 116, 144, 0.24)', stroke: 'rgba(56, 189, 248, 0.38)' },
      { y: h * 0.64, amp: 30, freq: 0.0032, speed: -0.42, fill: 'rgba(8, 145, 178, 0.22)', stroke: 'rgba(45, 212, 191, 0.32)' },
      { y: h * 0.74, amp: 22, freq: 0.0046, speed: 0.36, fill: 'rgba(15, 118, 110, 0.25)', stroke: 'rgba(125, 211, 252, 0.28)' },
      { y: h * 0.84, amp: 18, freq: 0.0052, speed: -0.3, fill: 'rgba(6, 78, 99, 0.32)', stroke: 'rgba(165, 243, 252, 0.22)' }
    ];

    waves.forEach((wv, i) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      const step = Math.max(20, w / 34);
      for (let x = 0; x <= w + step; x += step) {
        const y =
          wv.y +
          Math.sin(x * wv.freq + this.time * wv.speed + i) * wv.amp +
          Math.cos(x * wv.freq * 0.5 - this.time * 0.3) * (wv.amp * 0.4) -
          this.breathEnergy * 12;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = wv.fill;
      ctx.fill();
      ctx.strokeStyle = wv.stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Bioluminescent plankton glimmers
    for (const p of this.particles) {
      const glow = 0.35 + 0.65 * Math.sin(p.phase * 1.4);
      ctx.fillStyle = `rgba(103, 232, 249, ${glow * 0.65})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawForest(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#041214');
    bg.addColorStop(0.55, '#0b2626');
    bg.addColorStop(1, '#061514');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Pale moon halo
    const moonX = w * 0.78;
    const moonY = h * 0.18;
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 150);
    moonHalo.addColorStop(0, 'rgba(226, 244, 238, 0.25)');
    moonHalo.addColorStop(0.4, 'rgba(134, 239, 172, 0.08)');
    moonHalo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moonHalo;
    ctx.fillRect(0, 0, w, h);

    this.drawStars(ctx, w, h, 0.55);

    // Distant misty mountain ridge silhouettes
    const ridges = [
      { y: h * 0.66, amp: 52, freq: 0.0028, shift: 1.0, color: 'rgba(13, 45, 44, 0.68)' },
      { y: h * 0.76, amp: 40, freq: 0.0038, shift: 3.1, color: 'rgba(8, 32, 31, 0.82)' },
      { y: h * 0.86, amp: 28, freq: 0.0052, shift: 5.4, color: 'rgba(4, 20, 19, 0.94)' }
    ];
    ridges.forEach((rg) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 24; x += 24) {
        const y = rg.y + Math.sin(x * rg.freq + rg.shift) * rg.amp + Math.cos(x * rg.freq * 2.1) * (rg.amp * 0.35);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = rg.color;
      ctx.fill();
    });

    // Warm glowing fireflies
    for (const p of this.particles) {
      const pulse = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(p.phase * 1.6), 2);
      const x = p.x + Math.sin(this.time * 0.6 + p.phase) * 14;
      const g = ctx.createRadialGradient(x, p.y, 0, x, p.y, p.r * 5);
      g.addColorStop(0, `rgba(254, 240, 138, ${pulse * 0.9})`);
      g.addColorStop(0.4, `rgba(250, 204, 21, ${pulse * 0.35})`);
      g.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, p.y, p.r * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRipplesScene(ctx, w, h) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    bg.addColorStop(0, '#141c38');
    bg.addColorStop(0.6, '#0b1024');
    bg.addColorStop(1, '#060914');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle concentric sanctuary rings around center
    ctx.save();
    for (let i = 1; i <= 5; i++) {
      const radius = i * 74 + Math.sin(this.time * 0.7 + i) * 6 + this.breathEnergy * 18;
      ctx.strokeStyle = `rgba(165, 180, 252, ${0.09 - i * 0.012})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.42, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawEmber(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#120a1f');
    bg.addColorStop(0.55, '#291529');
    bg.addColorStop(1, '#3b191d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm horizon sunset glow
    const sun = ctx.createRadialGradient(w * 0.5, h * 0.92, 10, w * 0.5, h * 0.92, Math.max(w, h) * 0.7);
    sun.addColorStop(0, 'rgba(251, 146, 60, 0.28)');
    sun.addColorStop(0.5, 'rgba(244, 114, 182, 0.10)');
    sun.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    this.drawStars(ctx, w, h, 0.4);

    // Soft rising amber lantern embers
    for (const p of this.particles) {
      const flicker = 0.4 + 0.6 * Math.sin(p.phase * 2.2);
      const x = p.x + Math.sin(this.time * 0.8 + p.phase) * 10;
      const g = ctx.createRadialGradient(x, p.y, 0, x, p.y, p.r * 4.2);
      g.addColorStop(0, `rgba(255, 237, 213, ${flicker * 0.85})`);
      g.addColorStop(0.45, `rgba(251, 146, 60, ${flicker * 0.4})`);
      g.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, p.y, p.r * 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
