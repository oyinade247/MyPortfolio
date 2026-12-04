// Synthesised instrument sounds (Web Audio). No audio files. Only plays when the admin has turned sound on.
let ctx: AudioContext | null = null;
let enabled = false;
let lastTick = 0;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

export function isSoundEnabled() {
  return enabled;
}

/** Browsers only allow audio after a user gesture. Call from a pointer or key event. */
export function unlockAudio() {
  if (!enabled) return;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

function pluck(freq: number, dur: number, gain: number, when = 0, type: OscillatorType = 'sine') {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  // A little downward pitch bend gives a plucked, kalimba-like attack.
  osc.frequency.exponentialRampToValueAtTime(freq * 0.995, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  /** Soft tick when a row is hovered. Throttled. */
  tick() {
    const now = performance.now();
    if (now - lastTick < 90) return;
    lastTick = now;
    pluck(1760, 0.05, 0.035, 0, 'triangle');
  },
  /** A short click for buttons. */
  click() {
    pluck(520, 0.09, 0.06, 0, 'square');
  },
  /** A small arpeggio when a timeline entry comes into view. */
  chime(step = 0) {
    const base = [523.25, 659.25, 783.99, 1046.5];
    pluck(base[step % base.length], 0.9, 0.05, 0);
  },
};
