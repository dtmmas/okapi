import { playNewKitchenOrderChime } from '@/lib/kitchen/kitchen-order-sound';
import { speakNewKitchenOrderAnnouncement } from '@/lib/kitchen/kitchen-order-voice';

export type KitchenAlertStyle = 'chime' | 'voice' | 'both';

const STYLE_STORAGE_KEY = 'okapi-kitchen-alert-style';

export function readKitchenAlertStyle(): KitchenAlertStyle {
  if (typeof window === 'undefined') {
    return 'voice';
  }
  const stored = window.localStorage.getItem(STYLE_STORAGE_KEY);
  if (stored === 'chime' || stored === 'voice' || stored === 'both') {
    return stored;
  }
  return 'voice';
}

export function writeKitchenAlertStyle(style: KitchenAlertStyle) {
  window.localStorage.setItem(STYLE_STORAGE_KEY, style);
}

export async function playKitchenOrderAlert(style: KitchenAlertStyle = readKitchenAlertStyle()) {
  if (style === 'voice' || style === 'both') {
    await speakNewKitchenOrderAnnouncement();
  }
  if (style === 'chime' || style === 'both') {
    await playNewKitchenOrderChime();
  }
}