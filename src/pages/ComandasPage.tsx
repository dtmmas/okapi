import { Volume2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { isStation, stationGroup } from '../../shared/station-groups';
import { useLocation, useSearchParams } from 'react-router-dom';
import { AppIcon } from '@/components/AppIcon';
import { Panel } from '@/components/Panel';
import { useKitchenAudioUnlock, useKitchenOrderSoundAlerts } from '@/hooks/useKitchenOrderSoundAlerts';
import { useKitchenOrderReminders } from '@/hooks/useKitchenOrderReminders';
import type { KitchenAlertStyle } from '@/lib/kitchen/kitchen-order-alert';
import { ActiveUserLabel } from '@/components/ActiveUserLabel';
import { StatusBadge } from '@/components/StatusBadge';
import { MergedStationBadge } from '@/components/MergedStationBadge';
import { printReceipt } from '@/lib/printing/print-service';
import { receiptItemNote } from '@/lib/printing/receipt-builders';
import { updateStationItemStatus } from '@/services/api';
import { useSessionStore } from '@/store/useSessionStore';
import type { KitchenOrder } from '@/types/restaurant';

type Column = KitchenOrder['status'];
type KitchenItem = KitchenOrder['items'][number];

function stationLabel(station: KitchenOrder['station']) {
  if (station === 'BAR') {
    return 'Barra';
  }

  if (station === 'PASTRY') {
    return 'Pastelería';
  }

  return 'Cocina';
}

function formatChronometer(now: number, startedAt: string) {
  const startTime = new Date(startedAt).getTime();
  const elapsedSeconds = Math.max(0, Math.floor((now - startTime) / 1000));
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function sortByStartedAt(left: KitchenOrder, right: KitchenOrder) {
  const a = new Date(left.startedAt).getTime();
  const b = new Date(right.startedAt).getTime();
  return b - a;
}

function getActionConfig(status: Column) {
  if (status === 'PENDING') {
    return {
      label: 'Iniciar',
      status: 'IN_PREPARATION' as const,
      style: 'border-amber-300/30 bg-amber-300/10 text-amber-900 hover:bg-amber-300/15 dark:text-white',
    };
  }

  if (status === 'IN_PREPARATION') {
    return {
      label: 'Listo',
      status: 'READY' as const,
      style: 'border-emerald-300/30 bg-emerald-500/10 text-emerald-900 hover:bg-emerald-500/15 dark:text-white',
    };
  }

  if (status === 'READY') {
    return {
      label: 'Entregar',
      status: 'DELIVERED' as const,
      style: 'border-sky-300/30 bg-sky-500/10 text-sky-900 hover:bg-sky-500/15 dark:text-white',
    };
  }

  return null;
}

export default function ComandasPage() {
  const user = useSessionStore((state) => state.user);
  const snapshot = useSessionStore((state) => state.snapshot);
  const refreshSnapshot = useSessionStore((state) => state.refreshSnapshot);
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [now, setNow] = useState(() => Date.now());
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isKds = location.pathname === '/kds';
  const kitchenSoundAlerts = snapshot?.brand.kitchenSoundAlerts ?? true;
  const kitchenSmartReminders = snapshot?.brand.kitchenSmartReminders ?? true;
  const alertStyle = (snapshot?.brand.kitchenAlertStyle ?? 'both') as KitchenAlertStyle;
  const kitchenAudioActive = kitchenSoundAlerts || kitchenSmartReminders;

  const stationFilter = useMemo(() => {
    const raw = (searchParams.get('station') ?? '').toUpperCase();
    return raw === 'KITCHEN' || raw === 'BAR' || raw === 'PASTRY' ? (raw as KitchenOrder['station']) : null;
  }, [searchParams]);
  const layout = snapshot?.brand.stationLayout;
  const baseStation = isStation(user?.role) ? user.role : stationFilter;
  const visibleGroup = useMemo(() => baseStation ? stationGroup(layout, baseStation) : null, [layout, baseStation]);
  const groupTitle = visibleGroup?.map(stationLabel).join(' + ') ?? 'Todas las áreas';

  const allOrders = useMemo(() => {
    const kitchenOrders = snapshot?.kitchenOrders ?? [];
    const barOrders = snapshot?.barOrders ?? [];
    const pastryOrders = snapshot?.pastryOrders ?? [];
    return [...kitchenOrders, ...barOrders, ...pastryOrders].slice().sort(sortByStartedAt);
  }, [snapshot]);

  const filteredOrders = useMemo(() => {
    const visibleOrders = allOrders.filter((order) => order.status !== 'DELIVERED');

    if (!visibleGroup) {
      return visibleOrders;
    }

    return visibleOrders.filter((order) => visibleGroup.includes(order.station));
  }, [allOrders, visibleGroup]);

  const { audioReady, unlockAudio, voiceSupported } = useKitchenAudioUnlock(kitchenAudioActive);

  useKitchenOrderSoundAlerts(filteredOrders, kitchenSoundAlerts, alertStyle, audioReady);

  useKitchenOrderReminders({
    orders: filteredOrders,
    enabled: kitchenSmartReminders,
    alertsReady: audioReady,
    now,
  });

  const previewStations = useMemo(
    () => [...new Set(filteredOrders.map((order) => order.station))],
    [filteredOrders],
  );

  const soundControls = kitchenAudioActive ? (
    <div className="flex flex-wrap items-center gap-2">
      {!audioReady ? (
        <button
          type="button"
          onClick={() =>
            void unlockAudio(
              kitchenSoundAlerts
                ? { style: alertStyle, stations: previewStations.length ? previewStations : ['KITCHEN'] }
                : undefined,
            )
          }
          className="inline-flex h-10 items-center gap-2 rounded-2xl border border-sky-300/35 bg-sky-500/10 px-3 text-sm font-semibold text-sky-900 dark:text-white"
        >
          <AppIcon icon={Volume2} className="h-4 w-4" />
          Activar sonido
        </button>
      ) : null}
      <p className="w-full text-xs text-slate-500 dark:text-zinc-500">
        {kitchenSoundAlerts && kitchenSmartReminders
          ? 'Alertas y asistente activos por configuración.'
          : kitchenSoundAlerts
            ? 'Alertas de comanda nueva activas por configuración.'
            : 'Recordatorios por voz activos por configuración.'}
        {!audioReady ? ' Pulsa «Activar sonido» una vez por recarga de página (requisito del navegador).' : ''}
        {kitchenSmartReminders && voiceSupported
          ? ' El asistente avisa si falta iniciar (3 min), preparación larga (12 min) o listo sin entregar (8 min).'
          : kitchenSoundAlerts && !voiceSupported && alertStyle !== 'chime'
            ? ' Este navegador no tiene voz; el admin puede elegir solo tono en Configuración.'
            : ''}
      </p>
    </div>
  ) : null;

  useEffect(() => {
    if (!user) {
      return;
    }

    const stationRole =
      user.role === 'KITCHEN' ? 'KITCHEN' : user.role === 'BAR' ? 'BAR' : user.role === 'PASTRY' ? 'PASTRY' : null;

    if (!stationRole) {
      return;
    }

    if (stationFilter !== stationRole) {
      setSearchParams({ station: stationRole }, { replace: true });
    }
  }, [user, stationFilter, setSearchParams]);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  useEffect(() => {
    const pollId = window.setInterval(() => {
      void refreshSnapshot();
    }, 5000);

    return () => {
      window.clearInterval(pollId);
    };
  }, [refreshSnapshot]);

  async function handleItemTransition(order: KitchenOrder, item: KitchenItem, nextStatus: Column) {
    setSubmittingKey(`item:${order.station}:${item.id}:${nextStatus}`);
    setErrorMessage(null);
    try {
      await updateStationItemStatus({
        station: order.station,
        orderItemId: item.id,
        status: nextStatus,
      });
      await refreshSnapshot();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No fue posible actualizar el estado del platillo.');
    } finally {
      setSubmittingKey(null);
    }
  }

  const cards = filteredOrders.length ? (
    filteredOrders.map((order) => {
      const chronometer = formatChronometer(now, order.startedAt);
      const waitMinutes = Math.floor((now - new Date(order.startedAt).getTime()) / 60000);
      const needsStartReminder = order.status === 'PENDING' && waitMinutes >= 3;
      const longPreparationReminder = order.status === 'IN_PREPARATION' && waitMinutes >= 12;
      const readyWaitingReminder = order.status === 'READY' && waitMinutes >= 8;
      const reminderRing =
        kitchenSmartReminders && (needsStartReminder || longPreparationReminder || readyWaitingReminder);

      return (
        <article
          key={`${order.id}-${order.station}`}
          className={`w-full max-w-[390px] justify-self-center rounded-[20px] border bg-white p-4 shadow-sm dark:bg-zinc-950/50 dark:shadow-none ${
            reminderRing
              ? 'border-rose-400/60 ring-2 ring-rose-400/35 dark:border-rose-400/40'
              : 'border-slate-200 dark:border-white/10'
          }`}
        >
          <MergedStationBadge layout={layout} station={order.station} />
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-slate-950 dark:border-white/10 dark:bg-slate-900 dark:text-white">
            <span className="text-sm font-semibold">Tiempo</span>
            <span
              role="timer"
              aria-label="Tiempo de la comanda"
              className="text-3xl font-bold leading-none tabular-nums text-slate-950 dark:text-white sm:text-4xl"
            >
              {chronometer}
            </span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">{order.code}</p>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Abrió el pedido: {order.openedByName ?? 'Sin registrar'}</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-500">
                {stationLabel(order.station)}
                {order.tableCode && <> • <span className="table-code">{order.tableCode}</span></>}
              </p>
              <p className="mt-1 truncate text-xs text-slate-700 dark:text-zinc-200">{order.customerName}</p>
              <p className="truncate text-xs text-slate-500 dark:text-zinc-400">{order.area}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <StatusBadge value={order.priority} />
              <button type="button" className="rounded-xl border px-3 py-2 text-xs font-semibold"
                onClick={() => {
                  setErrorMessage(null);
                  void printReceipt({
                    title: `COMANDA: ${stationLabel(order.station)}`,
                    brandName: snapshot?.brand.name ?? 'Restaurante',
                    printedAt: new Date().toLocaleString('es-GT'),
                    metadata: [
                      { label: 'Pedido', value: order.code },
                      { label: 'Mesa / cliente', value: order.tableCode ?? order.customerName },
                      { label: 'Abrió el pedido', value: order.openedByName ?? 'Sin registrar' },
                    ],
                    items: order.items.map(item => ({ left: `${item.quantity} x ${item.product}`, note: receiptItemNote(item) })),
                  }).catch(error => setErrorMessage(error instanceof Error ? error.message : 'No se pudo imprimir la comanda.'));
                }}>
                Imprimir comanda
              </button>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 text-sm text-slate-700 dark:text-zinc-200">
            {order.items.map((item) => {
              const action = getActionConfig(item.status);
              const isSubmittingItem = submittingKey === `item:${order.station}:${item.id}:${action?.status ?? 'none'}`;

              return (
                <div key={item.id} className="rounded-2xl bg-slate-50 px-3 py-2.5 dark:bg-white/[0.03]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-5 text-slate-900 dark:text-white">
                        {item.quantity} x {item.product}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-zinc-300">Envió: {item.sentByName ?? 'Sin registrar'}</p>
                      {item.notes ? <p className="mt-0.5 text-[11px] leading-4 text-slate-500 dark:text-zinc-400">Obs: {item.notes}</p> : null}
                    </div>
                    <StatusBadge value={item.status} className="shrink-0" />
                  </div>

                  {action ? (
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        disabled={Boolean(submittingKey)}
                        onClick={() => void handleItemTransition(order, item, action.status)}
                        className={`h-8 rounded-2xl border px-3 text-[11px] font-semibold transition disabled:opacity-40 ${action.style}`}
                      >
                        {isSubmittingItem ? 'Actualizando...' : action.label}
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </article>
      );
    })
  ) : (
    <p className="text-sm text-slate-500 dark:text-zinc-500">No hay comandas por el filtro seleccionado.</p>
  );

  if (isKds) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-4 text-slate-900 dark:bg-[#07070a] dark:text-white sm:px-6 sm:py-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-semibold">{groupTitle}</h1>
          <div className="flex flex-wrap items-center gap-2">
            {soundControls}
            <ActiveUserLabel />
          </div>
        </div>
        {errorMessage ? (
          <div className="mb-4 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-100">
            {errorMessage}
          </div>
        ) : null}
        <div className="grid gap-4 sm:gap-x-6 sm:gap-y-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{cards}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-100">{errorMessage}</div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'ALL', label: 'Todas' },
            { key: 'KITCHEN', label: 'Cocina' },
            { key: 'BAR', label: 'Bar' },
            { key: 'PASTRY', label: 'Pastelería' },
          ].filter(option => {
            if (isStation(user?.role)) return option.key === user.role;
            return !isStation(option.key) || stationGroup(layout, option.key)[0] === option.key;
          }).map((option) => {
            const active = option.key === 'ALL' ? !baseStation : isStation(option.key) && visibleGroup?.includes(option.key);
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => {
                  if (option.key === 'ALL') {
                    setSearchParams({}, { replace: true });
                    return;
                  }
                  setSearchParams({ station: option.key }, { replace: true });
                }}
                className={`h-11 rounded-2xl border px-4 text-sm font-semibold transition ${
                  active
                    ? 'border-amber-300/40 bg-amber-300/10 text-amber-900 dark:text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.06]'
                }`}
              >
                {isStation(option.key) ? stationGroup(layout, option.key).map(stationLabel).join(' + ') : option.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {soundControls}
          <p className="text-sm text-slate-600 dark:text-zinc-400">{filteredOrders.length} ticket(s)</p>
        </div>
      </div>

      <Panel title="Comandas" subtitle="Cada pedido con su estado y botones de acción">
        <div className="grid gap-4 sm:gap-x-6 sm:gap-y-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{cards}</div>
      </Panel>
    </div>
  );
}
