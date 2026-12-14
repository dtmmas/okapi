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

function scheduleTone(
  ctx: AudioContext,
  destination: AudioNode,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'square',
) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), startAt + 0.008);
  gain.gain.setValueAtTime(volume, startAt + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.02);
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
  master.gain.setValueAtTime(1, ctx.currentTime);
  master.connect(ctx.destination);

  const now = ctx.currentTime;
  const peak = 0.72;
  const beep = 0.2;
  const gap = 0.12;

  // Dos rondas de triple pitido agudo (tipo campana de cocina).
  for (let round = 0; round < 2; round += 1) {
    const base = now + round * (3 * (beep + gap) + 0.35);
    const freqs = [1244, 1567, 1244];
    freqs.forEach((freq, index) => {
      const start = base + index * (beep + gap);
      scheduleTone(ctx, master, freq, start, beep, peak, 'square');
      scheduleTone(ctx, master, freq * 0.5, start, beep, peak * 0.35, 'sine');
    });
  }
}