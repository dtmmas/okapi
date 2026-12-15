import { useEffect, useMemo, useRef, useState } from 'react';
import { playKitchenOrderAlert, type KitchenAlertStyle } from '@/lib/kitchen/kitchen-order-alert';
import { isKitchenSoundReady, unlockKitchenSound } from '@/lib/kitchen/kitchen-order-sound';
import { isKitchenVoiceSupported, unlockKitchenVoice } from '@/lib/kitchen/kitchen-order-voice';
import type { KitchenOrder } from '@/types/restaurant';

function collectPendingKeys(orders: KitchenOrder[]) {
  const keys = new Set<string>();
  for (const order of orders) {
    for (const item of order.items) {
      if (item.status === 'PENDING') {
        keys.add(`${order.station}:${item.id}`);
      }
    }
  }
  return keys;
}

export function useKitchenAudioUnlock(audioFeaturesActive: boolean) {
  const [audioReady, setAudioReady] = useState(() => audioFeaturesActive && isKitchenSoundReady());

  useEffect(() => {
    if (!audioFeaturesActive) {
      setAudioReady(false);
      return;
    }
    setAudioReady(isKitchenSoundReady());
  }, [audioFeaturesActive]);

  async function unlockAudio(preview?: { style: KitchenAlertStyle; stations: KitchenOrder['station'][] }) {
    await unlockKitchenSound();
    await unlockKitchenVoice();
    setAudioReady(true);
    if (preview) {
      await playKitchenOrderAlert(preview.style, preview.stations.length ? preview.stations : ['KITCHEN']);
    }
  }

  return {
    audioReady: audioFeaturesActive && audioReady,
    unlockAudio,
    voiceSupported: isKitchenVoiceSupported(),
  };
}

export function useKitchenOrderSoundAlerts(
  orders: KitchenOrder[],
  enabled: boolean,
  alertStyle: KitchenAlertStyle,
  audioReady: boolean,
) {
  const seededRef = useRef(false);
  const seenRef = useRef(new Set<string>());

  const pendingSignature = useMemo(() => {
    return [...collectPendingKeys(orders)].sort().join('|');
  }, [orders]);

  useEffect(() => {
    if (!enabled || !audioReady) {
      return;
    }

    const pendingKeys = new Set(pendingSignature ? pendingSignature.split('|') : []);

    if (!seededRef.current) {
      pendingKeys.forEach((key) => seenRef.current.add(key));
      seededRef.current = true;
      return;
    }

    const newStations = new Set<KitchenOrder['station']>();
    let hasNew = false;
    for (const key of pendingKeys) {
      if (!seenRef.current.has(key)) {
        seenRef.current.add(key);
        hasNew = true;
        const station = key.split(':')[0] as KitchenOrder['station'];
        if (station === 'KITCHEN' || station === 'BAR' || station === 'PASTRY') {
          newStations.add(station);
        }
      }
    }

    if (hasNew) {
      void playKitchenOrderAlert(alertStyle, [...newStations]);
    }
  }, [alertStyle, audioReady, enabled, pendingSignature]);
}