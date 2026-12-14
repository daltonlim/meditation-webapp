/**
 * Stillwater /simplified
 * Minimal breathing & calm experience styled with Spotify Wrapped 2026's
 * WebGL fluid topographic bands, Archivo extended typography, and bold palettes.
 */

import { MeditationAudioEngine, MUSIC_TRACKS } from '../js/audio-engine.js';
import { BreathingController } from '../js/breathing.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* ---------- Wrapped 2026 Palettes & WebGL Topo Shader ---------- */

const PALETTES = [
  { name: 'lilac', bg: '#121022', a: '#4038ff', b: '#8fc23a', c: '#7d83ff', d: '#cfcbff', ink: '#a99dff', mode: [0, 1, 0, 0, 0.25], density: 1.5, flow: 0.55 },
  { name: 'lime',  bg: '#121610', a: '#ff5a48', b: '#6f63ff', c: '#8fe8ff', d: '#eef6ff', ink: '#d4f66a', mode: [1, 0, 0, 0, 0.2],  density: 1.45, flow: 0.5 },
  { name: 'coral', bg: '#1a1311', a: '#e8473c', b: '#2fe36b', c: '#3f7dff', d: '#c9ecff', ink: '#ff8b7a', mode: [0, 0, 1, 0, 0.2],  density: 1.55, flow: 0.52 }
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform float uLevel;
uniform float uBass;
uniform float uDensity;
uniform float uFlow;
uniform vec3 uBg;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uD;
uniform vec4 uW;
uniform float uCenter;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = m * p; a *= 0.45; }
  return v / 0.84;
}

vec3 ramp(float t) {
  vec3 c = uBg;
  c = mix(c, uA, smoothstep(0.00, 0.22, t));
  c = mix(c, uB, smoothstep(0.22, 0.42, t));
  c = mix(c, uC, smoothstep(0.42, 0.62, t));
  c = mix(c, uD, smoothstep(0.62, 0.80, t));
  c = mix(c, uBg, smoothstep(0.86, 1.0, t));
  return c;
}

void main() {
  vec2 uv = vUv;
  float asp = uRes.x / max(uRes.y, 1.0);
  vec2 p = uv - 0.5;
  p.x *= asp;
  float t = uTime * uFlow;

  vec2 q = vec2(fbm(p * 1.3 + vec2(0.0, t * 0.08)), fbm(p * 1.3 + vec2(5.2, -t * 0.07)));
  vec2 w = p + (q - 0.5) * (0.45 + uLevel * 0.42);
  float n = fbm(w * 1.5 + t * 0.04);

  float hE = smoothstep(0.26, 0.72, abs(w.y) + (n - 0.5) * 0.3) * 1.05 + (n - 0.5) * 0.12;

  vec2 rc = asp > 1.0 ? vec2(asp * 0.5 + 0.12, 0.0) : vec2(0.0, 0.66);
  vec2 rs = asp > 1.0 ? vec2(1.15, 0.8) : vec2(0.9, 1.15);
  float d1 = length((w - rc) * rs);
  float d2 = length((w + rc) * rs);
  float hR = max(1.0 - d1 * 1.3, 1.0 - d2 * 1.3) + (n - 0.5) * 0.14 - uBass * 0.06;

  vec2 c = vec2(0.2, 0.42);
  vec2 dv = w - c;
  float r = length(dv);
  float ang = atan(dv.y, dv.x) + r * 3.5 - t * 0.15;
  vec2 sw = c + r * vec2(cos(ang), sin(ang));
  float mask = smoothstep(0.12, 0.6, length(w * vec2(0.5, 1.0)));
  float hS = (fbm(sw * 1.4 + 3.0) * 1.25 - 0.1 + abs(w.y) * 0.3) * mask;

  float hF = (n * 1.35 - 0.1) * (0.15 + 0.85 * mask);
  float hC = 1.0 - length(w) * 2.1 + (n - 0.5) * 0.25;

  float h = dot(uW, vec4(hE, hR, hS, hF)) + uCenter * hC;
  h += (uLevel * 0.26 + uBass * 0.14) * smoothstep(0.0, 0.3, h);

  float k = h * uDensity - t * 0.08;
  float band = fract(k);
  float amp = smoothstep(0.05, 0.4, h);
  vec3 col = mix(uBg, ramp(band), amp);

  col *= 1.0 - 0.32 * length((uv - 0.5) * vec2(0.8, 1.0));
  gl_FragColor = vec4(col, 1.0);
}`;

class TopoBackdrop {
  constructor(canvas) {
    this.canvas = canvas;
    this.paletteIdx = 0;
    this.breathEnergy = 0.2;
    this.targetBreathEnergy = 0.2;
    this.target = this.toVec(PALETTES[0]);
    this.cur = this.target.slice();
    this.initGL();
  }

  toVec(p) {
    return [
      ...hexToRgb(p.bg),
      ...hexToRgb(p.a),
      ...hexToRgb(p.b),
      ...hexToRgb(p.c),
      ...hexToRgb(p.d),
      ...p.mode,
      p.density,
      p.flow
    ];
  }

  setPalette(idx) {
    this.paletteIdx = idx % PALETTES.length;
    const p = PALETTES[this.paletteIdx];
    this.target = this.toVec(p);
    document.body.dataset.palette = p.name;
    try { localStorage.setItem('stillwater_simple_palette', String(this.paletteIdx)); } catch (_) {}
  }

  setBreathEnergy(val) {
    this.targetBreathEnergy = Math.max(0, Math.min(1, val));
  }

  initGL() {
    const gl = this.canvas.getContext('webgl', { antialias: false });
    if (!gl) return;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (name) => gl.getUniformLocation(prog, name);
    const uni = {
      res: u('uRes'),
      time: u('uTime'),
      level: u('uLevel'),
      bass: u('uBass'),
      density: u('uDensity'),
      flow: u('uFlow'),
      bg: u('uBg'),
      a: u('uA'),
      b: u('uB'),
      c: u('uC'),
      d: u('uD'),
      w: u('uW'),
      center: u('uCenter')
    };

    const start = performance.now();
    const frame = () => {
      const scale = Math.min(0.6, 1100 / Math.max(this.canvas.clientWidth, 1));
      const w = Math.max(1, Math.round(this.canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(this.canvas.clientHeight * scale));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
        gl.viewport(0, 0, w, h);
      }

      for (let i = 0; i < this.cur.length; i++) {
        this.cur[i] += (this.target[i] - this.cur[i]) * 0.04;
      }
      this.breathEnergy += (this.targetBreathEnergy - this.breathEnergy) * 0.08;

      gl.uniform2f(uni.res, w, h);
      gl.uniform1f(uni.time, (performance.now() - start) / 1000);
      gl.uniform1f(uni.level, this.breathEnergy * 0.7);
      gl.uniform1f(uni.bass, this.breathEnergy * 0.55);
      gl.uniform3f(uni.bg, this.cur[0], this.cur[1], this.cur[2]);
      gl.uniform3f(uni.a, this.cur[3], this.cur[4], this.cur[5]);
      gl.uniform3f(uni.b, this.cur[6], this.cur[7], this.cur[8]);
      gl.uniform3f(uni.c, this.cur[9], this.cur[10], this.cur[11]);
      gl.uniform3f(uni.d, this.cur[12], this.cur[13], this.cur[14]);
      gl.uniform4f(uni.w, this.cur[15], this.cur[16], this.cur[17], this.cur[18]);
      gl.uniform1f(uni.center, this.cur[19]);
      gl.uniform1f(uni.density, this.cur[20]);
      gl.uniform1f(uni.flow, this.cur[21]);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}

/* ---------- Simplified App Controller ---------- */

const SIMPLE_TRACKS = MUSIC_TRACKS.map((t) => ({
  id: t.id,
  name: t.id === 'silence' ? 'Nature Only' : t.name,
  mood: t.id === 'silence' ? 'No music' : t.mood
}));

const AMBIENT_MODES = {
  none:  { rain: 0,    ocean: 0,    forest: 0, hearth: 0, brown: 0 },
  rain:  { rain: 0.35, ocean: 0,    forest: 0, hearth: 0, brown: 0 },
  ocean: { rain: 0,    ocean: 0.45, forest: 0, hearth: 0, brown: 0 },
  brown: { rain: 0,    ocean: 0,    forest: 0, hearth: 0, brown: 0.35 }
};

class SimplifiedStillwater {
  constructor() {
    this.topo = new TopoBackdrop($('#topo-canvas'));
    this.audio = new MeditationAudioEngine();
    this.ambientMode = 'rain';
    this.applyAmbientLevels('rain', false);

    this.breathing = new BreathingController({
      audio: this.audio,
      visuals: this.topo,
      onSessionComplete: () => {}
    });
    // Endless calm loop in simplified mode
    this.breathing.setDurationMinutes(0);

    this.lastPhaseCount = 0;
    this.init();
  }

  init() {
    // Restore saved palette, pace multiplier, track, and ambient layer
    try {
      const savedPalette = Number(localStorage.getItem('stillwater_simple_palette'));
      if (Number.isInteger(savedPalette) && savedPalette >= 0) {
        this.topo.setPalette(savedPalette);
      }
      const savedMult = Number(localStorage.getItem('stillwater_breath_multiplier'));
      if (Number.isFinite(savedMult) && savedMult >= 0.5 && savedMult <= 2.5) {
        this.breathing.setMultiplier(savedMult);
      }
      const savedTrack = localStorage.getItem('stillwater_simple_track');
      if (savedTrack && SIMPLE_TRACKS.some((t) => t.id === savedTrack)) {
        this.audio.setTrack(savedTrack, false);
      }
      const savedAmb = localStorage.getItem('stillwater_simple_ambient');
      if (savedAmb && AMBIENT_MODES[savedAmb]) {
        this.applyAmbientLevels(savedAmb, false);
      }
    } catch (_) {}

    this.renderSoundMenuList();
    this.bindUI();
    this.audio.onChange((st) => this.renderAudio(st));
    this.breathing.onUpdate((st) => this.renderBreathing(st));

    this.renderAudio(this.audio.getState());
    this.breathing.emitState();
  }

  applyAmbientLevels(mode, autoPlay = true) {
    const levels = AMBIENT_MODES[mode] || AMBIENT_MODES.none;
    this.ambientMode = mode;
    Object.entries(levels).forEach(([k, v]) => {
      this.audio.setLayerLevel(k, v, false);
    });
    if (autoPlay && !this.audio.isPlaying && mode !== 'none') {
      this.audio.play();
    }
    try { localStorage.setItem('stillwater_simple_ambient', mode); } catch (_) {}
    this.renderAmbientChips();
  }

  renderSoundMenuList() {
    $('#sound-menu-list').innerHTML = SIMPLE_TRACKS.map((t) => `
      <button class="sound-option" data-track="${t.id}" role="menuitem">
        <span class="sound-option-text">
          <strong>${t.name}</strong>
          <small>${t.mood}</small>
        </span>
        <span class="sound-option-dot" aria-hidden="true"></span>
      </button>
    `).join('');
  }

  renderAmbientChips() {
    $$('#ambient-chips [data-ambient]').forEach((btn) => {
      btn.classList.toggle('on', btn.dataset.ambient === this.ambientMode);
    });
  }

  setSoundMenuOpen(open) {
    $('#sound-menu').classList.toggle('hidden', !open);
    $('#btn-sound-menu').setAttribute('aria-expanded', String(open));
  }

  bindUI() {
    const toggle = () => this.breathing.toggle();
    $('#btn-toggle').addEventListener('click', toggle);
    $('#breath-hero').addEventListener('click', toggle);
    $('#btn-reset').addEventListener('click', () => this.breathing.reset());

    // Pattern pills
    $('#pattern-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pattern]');
      if (!btn) return;
      this.breathing.setPattern(btn.dataset.pattern);
    });

    // Pace multiplier stepper
    const persistMult = () => {
      try { localStorage.setItem('stillwater_breath_multiplier', String(this.breathing.multiplier)); } catch (_) {}
    };
    $('#btn-pace-down').addEventListener('click', () => {
      this.breathing.stepMultiplier(-0.25);
      persistMult();
    });
    $('#btn-pace-up').addEventListener('click', () => {
      this.breathing.stepMultiplier(0.25);
      persistMult();
    });

    // Sound play/pause & quick music picker popover
    $('#btn-sound').addEventListener('click', () => this.audio.togglePlay());
    $('#btn-sound-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      const isClosed = $('#sound-menu').classList.contains('hidden');
      this.setSoundMenuOpen(isClosed);
    });

    $('#sound-menu-list').addEventListener('click', (e) => {
      const opt = e.target.closest('[data-track]');
      if (!opt) return;
      const trackId = opt.dataset.track;
      if (trackId === 'silence' && this.ambientMode === 'none') {
        this.applyAmbientLevels('rain', false);
      }
      this.audio.setTrack(trackId, true);
      try { localStorage.setItem('stillwater_simple_track', trackId); } catch (_) {}
      this.setSoundMenuOpen(false);
    });

    $('#ambient-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ambient]');
      if (!btn) return;
      this.applyAmbientLevels(btn.dataset.ambient, true);
    });

    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('#sound-picker-wrap')) {
        this.setSoundMenuOpen(false);
      }
    });

    // Palette switcher (lilac -> lime -> coral)
    $('#btn-palette').addEventListener('click', () => {
      this.topo.setPalette(this.topo.paletteIdx + 1);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.setSoundMenuOpen(false);
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        toggle();
      } else if (e.key === 'm' || e.key === 'M') {
        this.audio.togglePlay();
      } else if (e.key === 'ArrowRight') {
        this.breathing.stepMultiplier(0.25);
        persistMult();
      } else if (e.key === 'ArrowLeft') {
        this.breathing.stepMultiplier(-0.25);
        persistMult();
      }
    });
  }

  renderAudio(state) {
    const track = SIMPLE_TRACKS.find((t) => t.id === state.currentTrackId) || SIMPLE_TRACKS[0];
    $('#sound-bars').classList.toggle('is-playing', state.isPlaying && !state.isMuted);
    $('#sound-label').textContent = state.isPlaying && !state.isMuted ? track.name : 'Sound Off';
    $$('#sound-menu-list [data-track]').forEach((btn) => {
      btn.classList.toggle('on', btn.dataset.track === state.currentTrackId);
    });
    this.renderAmbientChips();
  }

  renderBreathing(state) {
    const { running, pattern, phase, phaseIndex, progress, remainingPhase, orbScale, cyclesCompleted, totalElapsed, multiplier } = state;

    // Top phase progress bar segments
    const bar = $('#phase-progress');
    if (this.lastPhaseCount !== pattern.phases.length) {
      this.lastPhaseCount = pattern.phases.length;
      bar.innerHTML = pattern.phases.map(() => '<i><b></b></i>').join('');
    }
    const segs = Array.from(bar.children);
    segs.forEach((seg, i) => {
      const fill = seg.firstElementChild;
      seg.classList.toggle('done', totalElapsed > 0 && i < phaseIndex);
      if (totalElapsed === 0) {
        fill.style.width = '0%';
      } else if (i < phaseIndex) {
        fill.style.width = '100%';
      } else if (i === phaseIndex) {
        fill.style.width = `${(progress * 100).toFixed(1)}%`;
      } else {
        fill.style.width = '0%';
      }
    });

    // Header summary
    $('#pattern-summary').textContent = `${pattern.name.toUpperCase()} · ${pattern.ratio}`;
    $('#cycle-count').textContent = cyclesCompleted > 0 ? `${cyclesCompleted} ${cyclesCompleted === 1 ? 'CYCLE' : 'CYCLES'}` : '';

    // Center hero readout & subtle breathing scale
    const heroScale = running ? 0.92 + (orbScale - 0.56) * 0.34 : 1;
    $('#breath-hero').style.transform = `scale(${heroScale.toFixed(4)})`;

    if (!running && totalElapsed === 0) {
      $('#phase-word').textContent = 'BREATHE';
      $('#countdown').textContent = Math.ceil(pattern.phases[0].duration);
      $('#phase-hint').textContent = 'Tap to begin.';
      $('#btn-toggle').textContent = 'Start';
      $('#btn-reset').classList.add('hidden');
    } else {
      $('#phase-word').textContent = phase.label.toUpperCase();
      $('#countdown').textContent = Math.max(1, Math.ceil(remainingPhase));
      $('#phase-hint').textContent = phase.hint;
      $('#btn-toggle').textContent = running ? 'Pause' : 'Resume';
      $('#btn-reset').classList.remove('hidden');
    }

    // Active pattern pill
    $$('#pattern-tabs [data-pattern]').forEach((btn) => {
      btn.classList.toggle('on', btn.dataset.pattern === pattern.id);
    });

    // Pace multiplier stepper
    $('#pace-readout').textContent = `${multiplier}×`;
    $('#btn-pace-down').disabled = multiplier <= 0.5;
    $('#btn-pace-up').disabled = multiplier >= 2.5;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.stillwaterSimple = new SimplifiedStillwater();
});
