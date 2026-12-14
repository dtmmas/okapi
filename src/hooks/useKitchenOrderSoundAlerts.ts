import { useEffect, useMemo, useRef, useState } from 'react';
import { playKitchenOrderAlert, type KitchenAlertStyle } from '@/lib/kitchen/kitchen-order-alert';
import { isKitchenSoundReady, unlockKitchenSound } from '@/lib/kitchen/kitchen-order-sound';
import { isKitchenVoiceSupported, unlockKitchenVoice } from '@/lib/kitchen/kitchen-order-voice';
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

function canPlayWithoutUnlock(style: KitchenAlertStyle) {
  if (style === 'voice') {
    return false;
  }
  if (style === 'chime') {
    return isKitchenSoundReady();
  }
  return isKitchenSoundReady();
}

export function useKitchenOrderSoundAlerts(orders: KitchenOrder[], enabled: boolean, alertStyle: KitchenAlertStyle) {
  const seededRef = useRef(false);
  const seenRef = useRef(new Set<string>());
  const [alertsReady, setAlertsReady] = useState(() => canPlayWithoutUnlock(alertStyle));

  const pendingSignature = useMemo(() => {
    return [...collectPendingKeys(orders)].sort().join('|');
  }, [orders]);

  useEffect(() => {
    setAlertsReady(canPlayWithoutUnlock(alertStyle));
  }, [alertStyle]);

  useEffect(() => {
    if (!enabled || !alertsReady) {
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
  }, [alertStyle, alertsReady, enabled, pendingSignature]);

  async function unlockAudio() {
    await unlockKitchenSound();
    await unlockKitchenVoice();
    setAlertsReady(true);
    const previewStations = [...new Set(orders.map((order) => order.station))];
    await playKitchenOrderAlert(alertStyle, previewStations.length ? previewStations : ['KITCHEN']);
  }

  return { audioReady: alertsReady, unlockAudio, voiceSupported: isKitchenVoiceSupported() };
}