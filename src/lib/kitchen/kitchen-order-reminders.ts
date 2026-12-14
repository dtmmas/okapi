import type { KitchenOrder } from '@/types/restaurant';

export type KitchenReminderKind = 'pending_start' | 'long_preparation' | 'ready_waiting';

export type KitchenReminderCandidate = {
  key: string;
  kind: KitchenReminderKind;
  station: KitchenOrder['station'];
  message: string;
};

const THRESHOLDS_MINUTES = {
  pendingStart: 3,
  longPreparation: 12,
  readyWaiting: 8,
} as const;

function stationPhrase(station: KitchenOrder['station']) {
  if (station === 'BAR') {
    return 'barra';
  }
  if (station === 'PASTRY') {
    return 'pastelería';
  }
  return 'cocina';
}

function ticketLabel(order: KitchenOrder) {
  if (order.tableCode) {
    return `mesa ${order.tableCode}`;
  }
  return order.customerName || order.code;
}

function pickPendingMessage(order: KitchenOrder, minutes: number) {
  const area = stationPhrase(order.station);
  const subject = ticketLabel(order);
  const variants = [
    `Atención: ${subject} lleva ${minutes} minutos sin iniciar en ${area}. Pulse iniciar.`,
    `Recordatorio inteligente: falta dar iniciar a la comanda de ${subject} en ${area}.`,
    `Oye equipo, ${subject} sigue pendiente de iniciar en ${area}, van ${minutes} minutos.`,
  ];
  return variants[minutes % variants.length];
}

function pickPreparationMessage(order: KitchenOrder, minutes: number) {
  const area = stationPhrase(order.station);
  const subject = ticketLabel(order);
  const variants = [
    `La comanda de ${subject} en ${area} lleva ${minutes} minutos en preparación. Revísala, por favor.`,
    `Recordatorio: ${subject} en ${area} tiene mucho tiempo en cocina, van ${minutes} minutos.`,
    `Atención en ${area}: ${subject} superó los ${THRESHOLDS_MINUTES.longPreparation} minutos en preparación.`,
  ];
  return variants[order.id % variants.length];
}

function pickReadyMessage(order: KitchenOrder, minutes: number) {
  const area = stationPhrase(order.station);
  const subject = ticketLabel(order);
  const variants = [
    `La comanda de ${subject} en ${area} está lista hace ${minutes} minutos. Falta entregarla.`,
    `Recordatorio: ${subject} en ${area} espera entrega, lleva ${minutes} minutos lista.`,
    `Atención: comanda lista en ${area} para ${subject}, no olviden entregarla.`,
  ];
  return variants[(order.id + minutes) % variants.length];
}

export function collectKitchenReminderCandidates(orders: KitchenOrder[], nowMs: number) {
  const reminders: KitchenReminderCandidate[] = [];

  for (const order of orders) {
    if (order.status === 'DELIVERED') {
      continue;
    }

    const minutes = Math.max(0, Math.floor((nowMs - new Date(order.startedAt).getTime()) / 60000));

    if (order.status === 'PENDING' && minutes >= THRESHOLDS_MINUTES.pendingStart) {
      reminders.push({
        key: `${order.station}:${order.id}:pending_start`,
        kind: 'pending_start',
        station: order.station,
        message: pickPendingMessage(order, minutes),
      });
      continue;
    }

    if (order.status === 'IN_PREPARATION' && minutes >= THRESHOLDS_MINUTES.longPreparation) {
      reminders.push({
        key: `${order.station}:${order.id}:long_preparation`,
        kind: 'long_preparation',
        station: order.station,
        message: pickPreparationMessage(order, minutes),
      });
      continue;
    }

    if (order.status === 'READY' && minutes >= THRESHOLDS_MINUTES.readyWaiting) {
      reminders.push({
        key: `${order.station}:${order.id}:ready_waiting`,
        kind: 'ready_waiting',
        station: order.station,
        message: pickReadyMessage(order, minutes),
      });
    }

    const pendingItems = order.items.filter((item) => item.status === 'PENDING');
    if (pendingItems.length && order.status !== 'PENDING' && minutes >= THRESHOLDS_MINUTES.pendingStart) {
      reminders.push({
        key: `${order.station}:${order.id}:pending_items`,
        kind: 'pending_start',
        station: order.station,
        message: `Hay platillos nuevos sin iniciar en ${stationPhrase(order.station)} para ${ticketLabel(order)}. Pulse iniciar en cada ítem.`,
      });
    }
  }

  return reminders;
}