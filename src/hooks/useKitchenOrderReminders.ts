import { useEffect, useRef } from 'react';
import { collectKitchenReminderCandidates } from '@/lib/kitchen/kitchen-order-reminders';
import { speakNewKitchenOrderAnnouncement } from '@/lib/kitchen/kitchen-order-voice';
import type { KitchenOrder } from '@/types/restaurant';

const STORAGE_KEY = 'okapi-kitchen-smart-reminders';
const COOLDOWN_MS = 3 * 60 * 1000;
const CHECK_INTERVAL_MS = 45 * 1000;

export function readKitchenRemindersEnabled() {
  if (typeof window === 'undefined') {
    return true;
  }
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === null) {
    return true;
  }
  return stored === '1';
}

export function writeKitchenRemindersEnabled(enabled: boolean) {
  window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
}

export function useKitchenOrderReminders(params: {
  orders: KitchenOrder[];
  enabled: boolean;
  alertsReady: boolean;
  now: number;
}) {
  const lastSpokenRef = useRef(new Map<string, number>());

  useEffect(() => {
    if (!params.enabled || !params.alertsReady || !readKitchenRemindersEnabled()) {
      return;
    }

    function runCheck() {
      const candidates = collectKitchenReminderCandidates(params.orders, Date.now());
      const due = candidates.find((candidate) => {
        const last = lastSpokenRef.current.get(candidate.key) ?? 0;
        return Date.now() - last >= COOLDOWN_MS;
      });

      if (!due) {
        return;
      }

      lastSpokenRef.current.set(due.key, Date.now());
      void speakNewKitchenOrderAnnouncement(due.message);
    }

    runCheck();
    const timerId = window.setInterval(runCheck, CHECK_INTERVAL_MS);
    return () => window.clearInterval(timerId);
  }, [params.alertsReady, params.enabled, params.now, params.orders]);
}