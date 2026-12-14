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

function scheduleTone(ctx: AudioContext, frequency: number, startAt: number, duration: number, volume: number) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.05);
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

  const now = ctx.currentTime;
  scheduleTone(ctx, 880, now, 0.18, 0.22);
  scheduleTone(ctx, 1174, now + 0.2, 0.22, 0.2);
}