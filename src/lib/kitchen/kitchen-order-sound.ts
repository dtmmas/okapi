let audioContext: AudioContext | null = null;

function getContext() {
  if (typeof window === 'undefined') {
    return null;
  }
  if (!audioContext) {
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) {
      return null;
    }
    audioContext = new Context();
  }
  return audioContext;
}

export function isKitchenSoundReady() {
  return getContext()?.state === 'running';
}

export async function unlockKitchenSound() {
  const ctx = getContext();
  if (!ctx) {
    return false;
  }
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  return ctx.state === 'running';
}

function scheduleModernNote(
  ctx: AudioContext,
  destination: AudioNode,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(3200, startAt);
  filter.Q.setValueAtTime(0.6, startAt);
  filter.connect(destination);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  gain.connect(filter);

  const base = ctx.createOscillator();
  base.type = 'sine';
  base.frequency.setValueAtTime(frequency, startAt);

  const shimmer = ctx.createOscillator();
  shimmer.type = 'triangle';
  shimmer.frequency.setValueAtTime(frequency * 2.01, startAt);

  const shimmerGain = ctx.createGain();
  shimmerGain.gain.setValueAtTime(volume * 0.18, startAt);

  base.connect(gain);
  shimmer.connect(shimmerGain);
  shimmerGain.connect(gain);

  base.start(startAt);
  shimmer.start(startAt);
  base.stop(startAt + duration + 0.04);
  shimmer.stop(startAt + duration + 0.04);
}

function playModernArpeggio(ctx: AudioContext, destination: AudioNode, startAt: number, volumeScale: number) {
  const notes = [
    { freq: 587.33, at: 0, dur: 0.12 },
    { freq: 739.99, at: 0.1, dur: 0.12 },
    { freq: 880, at: 0.2, dur: 0.12 },
    { freq: 1318.51, at: 0.32, dur: 0.45 },
  ];

  for (const note of notes) {
    scheduleModernNote(ctx, destination, note.freq, startAt + note.at, note.dur, 0.68 * volumeScale);
  }
}

export async function playNewKitchenOrderChime() {
  const ctx = getContext();
  if (!ctx) {
    return;
  }
  const ready = await unlockKitchenSound();
  if (!ready) {
    return;
  }

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.95, ctx.currentTime);
  master.connect(ctx.destination);

  const now = ctx.currentTime;
  playModernArpeggio(ctx, master, now, 1);
  playModernArpeggio(ctx, master, now + 0.92, 0.85);
}