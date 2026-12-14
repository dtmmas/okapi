import type { KitchenOrder } from '@/types/restaurant';

const STATION_ORDER: KitchenOrder['station'][] = ['KITCHEN', 'BAR', 'PASTRY'];

export function kitchenAnnouncementForStation(station: KitchenOrder['station']) {
  if (station === 'BAR') {
    return 'Comanda nueva en barra';
  }
  if (station === 'PASTRY') {
    return 'Comanda nueva en pastelería';
  }
  return 'Comanda nueva en cocina';
}

export function sortStationsForAnnouncement(stations: Iterable<KitchenOrder['station']>) {
  const set = new Set(stations);
  return STATION_ORDER.filter((station) => set.has(station));
}

export function isKitchenVoiceSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

let voicesPromise: Promise<SpeechSynthesisVoice[]> | null = null;

function loadVoices() {
  if (!isKitchenVoiceSupported()) {
    return Promise.resolve([]);
  }
  if (voicesPromise) {
    return voicesPromise;
  }

  voicesPromise = new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const current = synth.getVoices();
    if (current.length) {
      resolve(current);
      return;
    }

    const finish = () => {
      synth.removeEventListener('voiceschanged', finish);
      resolve(synth.getVoices());
    };

    synth.addEventListener('voiceschanged', finish);
    window.setTimeout(() => {
      synth.removeEventListener('voiceschanged', finish);
      resolve(synth.getVoices());
    }, 1200);
  });

  return voicesPromise;
}

function pickSpanishFemaleVoice(voices: SpeechSynthesisVoice[]) {
  const spanish = voices.filter((voice) => voice.lang.toLowerCase().startsWith('es'));
  const pool = spanish.length ? spanish : voices;

  const femalePattern =
    /mujer|female|femenin|paula|helena|lucia|laura|monica|soledad|sabina|elena|penelope|karolina|google español|español.*google|microsoft.*spanish.*female/i;
  const malePattern = /hombre|male|masculin|pablo|jorge|diego|carlos|daniel|microsoft.*male/i;

  const hintedFemale = pool.find((voice) => femalePattern.test(voice.name));
  if (hintedFemale) {
    return hintedFemale;
  }

  const notMale = pool.find((voice) => !malePattern.test(voice.name));
  return notMale ?? pool[0] ?? null;
}

export async function unlockKitchenVoice() {
  if (!isKitchenVoiceSupported()) {
    return false;
  }
  await loadVoices();
  return true;
}

export function stopKitchenVoice() {
  if (!isKitchenVoiceSupported()) {
    return;
  }
  window.speechSynthesis.cancel();
}

export async function speakNewKitchenOrderAnnouncement(text?: string) {
  const message = text ?? kitchenAnnouncementForStation('KITCHEN');
  if (!isKitchenVoiceSupported()) {
    return false;
  }

  const voices = await loadVoices();
  const voice = pickSpanishFemaleVoice(voices);

  return new Promise<boolean>((resolve) => {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = voice?.lang ?? 'es-GT';
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = 1.02;
    utterance.pitch = 1.1;
    utterance.volume = 1;
    utterance.onend = () => resolve(true);
    utterance.onerror = () => resolve(false);

    synth.speak(utterance);
  });
}