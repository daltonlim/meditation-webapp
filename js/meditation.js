/**
 * Guided & Open Meditation Timer Engine
 * Includes timed prompts, optional Web Speech gentle voice guidance, and singing bowl intervals.
 */

export const MEDITATION_JOURNEYS = [
  {
    id: 'open',
    name: 'Open Awareness',
    subtitle: 'Quiet spacious presence with gentle periodic reminders',
    recommendedMin: 10,
    prompts: [
      { at: 0.0, text: 'Find a comfortable seat. Let your spine grow tall and your shoulders soften.' },
      { at: 0.08, text: 'Gently close your eyes, or let your gaze rest softly on the light ahead.' },
      { at: 0.22, text: 'Notice the natural rhythm of your breathing without trying to change it.' },
      { at: 0.45, text: 'When a thought wanders by, acknowledge it kindly and return to this breath.' },
      { at: 0.72, text: 'Rest in the quiet space between thoughts. Nothing needs to be fixed right now.' },
      { at: 0.92, text: 'Begin to deepen your breath and gently notice the room around you.' }
    ]
  },
  {
    id: 'bodyscan',
    name: 'Body Scan Release',
    subtitle: 'Melt stored tension progressively from crown to toes',
    recommendedMin: 5,
    prompts: [
      { at: 0.0, text: 'Allow your weight to settle fully into the surface supporting you.' },
      { at: 0.14, text: 'Unclench your jaw, soften your forehead, and let your eyes rest gently.' },
      { at: 0.30, text: 'Drop your shoulders away from your ears. Feel warmth flowing down your arms to your fingertips.' },
      { at: 0.50, text: 'Let your chest and belly soften with every slow exhale.' },
      { at: 0.70, text: 'Release any tightness in your hips, thighs, knees, and calves.' },
      { at: 0.86, text: 'Feel your whole body heavy, warm, supported, and deeply at ease.' }
    ]
  },
  {
    id: 'anxiety',
    name: 'Calming Anxiety',
    subtitle: 'Compassionate grounding for racing thoughts & overwhelm',
    recommendedMin: 5,
    prompts: [
      { at: 0.0, text: 'You are safe in this moment. Place one hand softly over your heart or belly.' },
      { at: 0.16, text: 'Feel the warmth of your hand rising and falling with each breath.' },
      { at: 0.34, text: 'Imagine your worries as passing clouds drifting across a vast, calm night sky.' },
      { at: 0.54, text: 'You are the sky — wide, steady, and untouched by passing weather.' },
      { at: 0.74, text: 'With each exhale, silently repeat: Right now, I am safe. Right now, I can soften.' },
      { at: 0.90, text: 'Carry this steadiness gently with you as you return to your day.' }
    ]
  },
  {
    id: 'sleep',
    name: 'Sleep Wind-Down',
    subtitle: 'Slow sinking stillness to prepare body and mind for rest',
    recommendedMin: 15,
    prompts: [
      { at: 0.0, text: 'Today is complete. Give yourself permission to set everything down.' },
      { at: 0.18, text: 'Take a slow breath in… and let your exhale be twice as soft and unhurried.' },
      { at: 0.38, text: 'Feel gravity cradling your body like warm water holding you effortlessly.' },
      { at: 0.60, text: 'Let each passing sound fade into the distance, carrying your thoughts with it.' },
      { at: 0.82, text: 'Drift quietly toward rest. There is nowhere else you need to be.' }
    ]
  },
  {
    id: 'metta',
    name: 'Loving-Kindness',
    subtitle: 'Cultivate warmth, gratitude, and self-compassion',
    recommendedMin: 10,
    prompts: [
      { at: 0.0, text: 'Breathe gently into the center of your chest, inviting a sense of quiet warmth.' },
      { at: 0.18, text: 'Offer yourself kindness: May I be safe. May I be peaceful. May I be at ease.' },
      { at: 0.42, text: 'Picture someone you care for deeply, wishing them peace and lightness.' },
      { at: 0.66, text: 'Widen that circle of goodwill to everyone moving through this day beside you.' },
      { at: 0.88, text: 'Rest in the quiet fullness of a gentle, open heart.' }
    ]
  }
];

export class MeditationController {
  constructor({ audio, onSessionComplete }) {
    this.audio = audio;
    this.onSessionComplete = onSessionComplete;

    this.journeyId = 'open';
    this.durationMinutes = 10;
    this.intervalBellMin = 0; // 0 = off, else every N mins
    this.running = false;
    this.elapsed = 0;
    this.timerId = null;
    this.lastTick = 0;
    this.lastPromptIdx = -1;
    this.lastIntervalCount = 0;
    this.currentPromptText = MEDITATION_JOURNEYS[0].prompts[0].text;
    this.listeners = new Set();
  }

  onUpdate(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getJourney() {
    return MEDITATION_JOURNEYS.find((j) => j.id === this.journeyId) || MEDITATION_JOURNEYS[0];
  }

  setJourney(id) {
    const j = MEDITATION_JOURNEYS.find((item) => item.id === id);
    if (!j) return;
    this.journeyId = id;
    if (!this.running && this.elapsed === 0) {
      this.durationMinutes = j.recommendedMin;
      this.currentPromptText = j.prompts[0].text;
    }
    this.emit();
  }

  setDuration(mins) {
    this.durationMinutes = Math.max(1, Math.min(90, Number(mins)));
    if (!this.running) {
      this.elapsed = 0;
      this.lastPromptIdx = -1;
      this.lastIntervalCount = 0;
    }
    this.emit();
  }

  setIntervalBell(mins) {
    this.intervalBellMin = Number(mins);
    this.emit();
  }

  start() {
    if (this.running) return;
    this.audio.ensureContext();
    if (typeof this.audio.acquireBackgroundAudio === 'function') {
      this.audio.acquireBackgroundAudio('meditation');
    }
    const isFresh = this.elapsed === 0;
    this.running = true;
    this.lastTick = performance.now();

    if (isFresh) {
      this.audio.playBell('single');
      this.lastPromptIdx = -1;
      this.lastIntervalCount = 0;
      this.checkPrompts(0);
    }

    this.timerId = setInterval(() => this.tick(), 200);
    this.emit();
  }

  pause() {
    if (!this.running) return;
    this.running = false;
    clearInterval(this.timerId);
    this.timerId = null;
    this.audio.stopSpeech();
    if (typeof this.audio.releaseBackgroundAudio === 'function') {
      this.audio.releaseBackgroundAudio('meditation');
    }
    this.emit();
  }

  toggle() {
    if (this.running) this.pause();
    else this.start();
  }

  reset() {
    this.pause();
    this.elapsed = 0;
    this.lastPromptIdx = -1;
    this.lastIntervalCount = 0;
    this.currentPromptText = this.getJourney().prompts[0].text;
    this.emit();
  }

  tick() {
    const now = performance.now();
    const dt = (now - this.lastTick) / 1000;
    this.lastTick = now;
    this.elapsed += dt;

    const totalSec = this.durationMinutes * 60;
    const progress = Math.min(1, this.elapsed / totalSec);

    this.checkPrompts(progress);

    // Optional interval singing bowl
    if (this.intervalBellMin > 0) {
      const intervalSec = this.intervalBellMin * 60;
      const count = Math.floor(this.elapsed / intervalSec);
      if (count > this.lastIntervalCount && this.elapsed < totalSec - 15) {
        this.lastIntervalCount = count;
        this.audio.playBell('interval');
      }
    }

    if (this.elapsed >= totalSec) {
      const completedMins = this.durationMinutes;
      const journeyName = this.getJourney().name;
      this.pause();
      this.audio.playBell('complete');
      this.audio.speak('Your meditation is complete. Take one last grateful breath.');
      if (this.onSessionComplete) {
        this.onSessionComplete({
          type: 'meditation',
          journeyName,
          minutes: completedMins
        });
      }
      this.reset();
      return;
    }

    this.emit();
  }

  checkPrompts(progress) {
    const prompts = this.getJourney().prompts;
    let idx = 0;
    for (let i = 0; i < prompts.length; i++) {
      if (progress >= prompts[i].at) idx = i;
    }
    if (idx !== this.lastPromptIdx) {
      this.lastPromptIdx = idx;
      this.currentPromptText = prompts[idx].text;
      this.audio.speak(this.currentPromptText);
    }
  }

  emit() {
    const totalSec = this.durationMinutes * 60;
    const remaining = Math.max(0, totalSec - this.elapsed);
    const progress = Math.min(1, this.elapsed / totalSec);
    const state = {
      running: this.running,
      journey: this.getJourney(),
      durationMinutes: this.durationMinutes,
      intervalBellMin: this.intervalBellMin,
      elapsed: this.elapsed,
      remaining,
      progress,
      promptText: this.currentPromptText
    };
    this.listeners.forEach((fn) => fn(state));
  }
}
