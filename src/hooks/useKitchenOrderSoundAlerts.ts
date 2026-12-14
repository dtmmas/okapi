import { useEffect, useMemo, useRef, useState } from 'react';
import { isKitchenSoundReady, playNewKitchenOrderChime, unlockKitchenSound } from '@/lib/kitchen/kitchen-order-sound';
import type { KitchenOrder } from '@/types/restaurant';

const STORAGE_KEY = 'okapi-kitchen-sound-alerts';

export function readKitchenSoundEnabled() {
  if (typeof window === 'undefined') {
    return true;
  }
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === null) {
    return true;
  }
  return stored === '1';
}

export function writeKitchenSoundEnabled(enabled: boolean) {
  window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
}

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

export function useKitchenOrderSoundAlerts(orders: KitchenOrder[], enabled: boolean) {
  const seededRef = useRef(false);
  const seenRef = useRef(new Set<string>());
  const [audioReady, setAudioReady] = useState(() => isKitchenSoundReady());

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

    let hasNew = false;
    for (const key of pendingKeys) {
      if (!seenRef.current.has(key)) {
        seenRef.current.add(key);
        hasNew = true;
      }
    }

    if (hasNew) {
      void playNewKitchenOrderChime();
    }
  }, [audioReady, enabled, pendingSignature]);

  async function unlockAudio() {
    const ready = await unlockKitchenSound();
    setAudioReady(ready);
    if (ready) {
      void playNewKitchenOrderChime();
    }
  }

  return { audioReady, unlockAudio };
}