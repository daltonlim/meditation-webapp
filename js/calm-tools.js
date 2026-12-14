/**
 * Calm Down Toolkit
 * - 5-4-3-2-1 Sensory Grounding (Panic / Anxiety SOS)
 * - Progressive Muscle Relaxation (PMR) guided tense & release timer
 * - Worry Release (visual dissolving into stardust)
 * - Calming Affirmations deck
 * - Mood Check-In & private localStorage mindfulness tracker
 */

export const GROUNDING_STEPS = [
  {
    count: 5,
    sense: 'See',
    title: '5 things you can see',
    prompt: 'Look slowly around the room. Name five small details — a soft shadow, a color, a texture, a reflection.',
    accent: '#38bdf8'
  },
  {
    count: 4,
    sense: 'Feel',
    title: '4 things you can physically feel',
    prompt: 'Notice the chair beneath you, the fabric against your skin, cool air on your face, or your feet on the floor.',
    accent: '#818cf8'
  },
  {
    count: 3,
    sense: 'Hear',
    title: '3 things you can hear',
    prompt: 'Listen softly without judging — distant hums, birds, rain, music, or the quiet sound of your own breath.',
    accent: '#2dd4bf'
  },
  {
    count: 2,
    sense: 'Smell',
    title: '2 things you can smell',
    prompt: 'Take a gentle sniff of the air — tea, soap, fresh breeze, or recall two scents that bring you comfort.',
    accent: '#c084fc'
  },
  {
    count: 1,
    sense: 'Taste',
    title: '1 thing you can taste or appreciate',
    prompt: 'Notice any subtle taste on your tongue, take a slow sip of water, and appreciate one kindness you showed yourself today.',
    accent: '#fb923c'
  }
];

export const PMR_GROUPS = [
  { name: 'Hands & Forearms', tense: 'Clench both fists gently and feel the warmth build.', release: 'Open your fingers wide and let your hands go completely limp.' },
  { name: 'Shoulders & Neck', tense: 'Draw your shoulders slowly up toward your ears.', release: 'Drop them heavily down and feel the space open around your neck.' },
  { name: 'Face & Jaw', tense: 'Scrunch your forehead and press your lips gently together.', release: 'Unclench your jaw, part your teeth slightly, and smooth your brow.' },
  { name: 'Chest & Upper Back', tense: 'Take a deep breath and gently draw your shoulder blades back.', release: 'Exhale fully and let your ribcage sink into warm heaviness.' },
  { name: 'Belly & Core', tense: 'Tighten your stomach muscles softly as if bracing for a gentle tap.', release: 'Let your belly soften completely and rise freely with your breath.' },
  { name: 'Legs & Thighs', tense: 'Press your heels gently downward and engage your thighs.', release: 'Let your legs grow heavy, melting into the floor or bed.' },
  { name: 'Feet & Toes', tense: 'Curl your toes gently underneath for five calm seconds.', release: 'Uncurl completely and feel a wave of quiet calm from head to toe.' }
];

export const AFFIRMATIONS = [
  'Nothing in this moment requires my panic. One slow breath is enough.',
  'My thoughts are passing visitors; I do not have to invite every one to stay.',
  'It is safe to slow down. Rest is productive and deeply deserved.',
  'I release what I cannot control and soften into what is right here.',
  'My nervous system is allowed to stand down. Right now, I am safe.',
  'Even the stormiest ocean is calm beneath the surface.',
  'I can take today one gentle, unhurried step at a time.',
  'Exhaling tension, inhaling clarity and quiet strength.',
  'I do not have to figure out everything tonight. Peace comes first.',
  'Just like still water, my mind settles naturally when left undisturbed.'
];

export const MOOD_OPTIONS = [
  {
    id: 'anxious',
    label: 'Anxious',
    emoji: '🌊',
    advice: 'Try 3 minutes of Physiological Sigh breathing paired with Soft Rain.',
    actionLabel: 'Start Panic Relief',
    preset: { view: 'breathe', pattern: 'sigh', soundPreset: 'rainy-sanctuary', scene: 'ocean' }
  },
  {
    id: 'stressed',
    label: 'Stressed',
    emoji: '⚡',
    advice: 'Box Breathing resets cortisol and steadies focus in under 2 minutes.',
    actionLabel: 'Start Box Breathing',
    preset: { view: 'breathe', pattern: 'box', soundPreset: 'temple-dawn', scene: 'aurora' }
  },
  {
    id: 'tired',
    label: 'Exhausted',
    emoji: '🌙',
    advice: 'Drift into 4-7-8 breathing or a Sleep Wind-Down with Theta harmonics.',
    actionLabel: 'Wind Down Now',
    preset: { view: 'meditate', journey: 'sleep', soundPreset: 'deep-sleep', scene: 'ember' }
  },
  {
    id: 'restless',
    label: 'Overthinking',
    emoji: '💭',
    advice: 'Release racing thoughts in the Worry Cloud, then tune into 432 Hz Stillness.',
    actionLabel: 'Clear My Mind',
    preset: { view: 'calm', tool: 'worry', soundPreset: 'quiet-mind', scene: 'ripples' }
  },
  {
    id: 'peaceful',
    label: 'Peaceful',
    emoji: '✨',
    advice: 'Deepen your stillness with Coherent 5.5 breathing or Open Awareness.',
    actionLabel: 'Deepen Stillness',
    preset: { view: 'meditate', journey: 'open', soundPreset: 'ocean-drift', scene: 'forest' }
  }
];

const STATS_KEY = 'stillwater_stats_v1';

export function loadMindfulnessStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { totalMinutes: 0, sessions: 0, streakDays: 0, lastDate: null, lastMood: null };
    return { totalMinutes: 0, sessions: 0, streakDays: 0, lastDate: null, lastMood: null, ...JSON.parse(raw) };
  } catch {
    return { totalMinutes: 0, sessions: 0, streakDays: 0, lastDate: null, lastMood: null };
  }
}

export function recordMindfulSession(minutes) {
  const stats = loadMindfulnessStats();
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  if (stats.lastDate !== today) {
    stats.streakDays = stats.lastDate === yesterday ? stats.streakDays + 1 : 1;
    stats.lastDate = today;
  }
  stats.totalMinutes += Math.max(1, Math.round(minutes));
  stats.sessions += 1;

  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch (_) {}
  return stats;
}

export function saveLastMood(moodId) {
  const stats = loadMindfulnessStats();
  stats.lastMood = moodId;
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch (_) {}
  return stats;
}

export class PMRController {
  constructor({ audio, onUpdate }) {
    this.audio = audio;
    this.onUpdate = onUpdate;
    this.running = false;
    this.groupIdx = 0;
    this.phase = 'tense'; // 'tense' (5s) -> 'release' (10s)
    this.secondsLeft = 5;
    this.intervalId = null;
  }

  start() {
    if (this.running) return;
    this.audio.ensureContext();
    this.running = true;
    this.emit();
    this.audio.playBreathCue('inhale');
    this.intervalId = setInterval(() => this.tick(), 1000);
  }

  pause() {
    this.running = false;
    clearInterval(this.intervalId);
    this.intervalId = null;
    this.emit();
  }

  reset() {
    this.pause();
    this.groupIdx = 0;
    this.phase = 'tense';
    this.secondsLeft = 5;
    this.emit();
  }

  tick() {
    this.secondsLeft -= 1;
    if (this.secondsLeft <= 0) {
      if (this.phase === 'tense') {
        this.phase = 'release';
        this.secondsLeft = 10;
        this.audio.playBreathCue('exhale');
      } else {
        this.groupIdx += 1;
        if (this.groupIdx >= PMR_GROUPS.length) {
          this.pause();
          this.audio.playBell('complete');
          this.groupIdx = 0;
          this.phase = 'tense';
          this.secondsLeft = 5;
          this.onUpdate({ completed: true, running: false, groupIdx: 0, group: PMR_GROUPS[0], phase: 'tense', secondsLeft: 5 });
          return;
        }
        this.phase = 'tense';
        this.secondsLeft = 5;
        this.audio.playBreathCue('inhale');
      }
    }
    this.emit();
  }

  emit() {
    this.onUpdate({
      completed: false,
      running: this.running,
      groupIdx: this.groupIdx,
      totalGroups: PMR_GROUPS.length,
      group: PMR_GROUPS[this.groupIdx],
      phase: this.phase,
      secondsLeft: this.secondsLeft
    });
  }
}
