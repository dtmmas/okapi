import { RotateCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppIcon } from '@/components/AppIcon';
import { ActiveUserLabel } from '@/components/ActiveUserLabel';
import { CashierOccupiedTableCard } from '@/components/CashierOccupiedTableCard';
import { CounterHoldTableActions } from '@/components/CounterHoldTableActions';
import { NewOrderModeDialog } from '@/components/NewOrderModeDialog';
import type { CounterServiceType } from '@/components/CounterServiceTypeDialog';
import type { RestaurantTable } from '@/types/restaurant';
import { getAreaIcon } from '@/lib/area-icons';
import { getSortedAreas, normalizeAreaName, sortTablesInArea } from '@/lib/tables';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';
import { occupiedTableAddOrderDialog } from '@/lib/pos-table-session';
import { canCashierChooseTableOrder } from '@/lib/user-permissions';
import { releaseCounterTable } from '@/services/api';
import { useSessionStore } from '@/store/useSessionStore';

export default function CashierTablesPage() {
  const navigate = useNavigate();
  const snapshot = useSessionStore((state) => state.snapshot);
  const user = useSessionStore((state) => state.user);
  const refreshSnapshot = useSessionStore((state) => state.refreshSnapshot);
  const refreshUser = useSessionStore((state) => state.refreshUser);
  const logout = useSessionStore((state) => state.logout);

  const tables = snapshot?.tables ?? [];
  const tableAreas = snapshot?.tableAreas ?? [];
  const activeOrders = snapshot?.activeOrders ?? [];
  const cashShiftOpen = Boolean(snapshot?.cashShift?.isOpen);
  const currencySymbol = snapshot?.brand.currencySymbol ?? 'Q';
  const [activeArea, setActiveArea] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [orderModeContext, setOrderModeContext] = useState<{ table?: RestaurantTable } | null>(null);
  const { ask, dialog: confirmDialog } = useConfirmDialog();
  const canCounterOrder = Boolean(user?.permissions.includes('CASH_MANAGE'));
  const canTableOrder = canCashierChooseTableOrder(user?.permissions ?? []);

  useEffect(() => {
    void refreshSnapshot();
    void refreshUser();
  }, [refreshSnapshot, refreshUser]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void refreshSnapshot();
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [refreshSnapshot]);

  useEffect(() => {
    if (!snapshot) {
      return;
    }
    if (!cashShiftOpen) {
      navigate('/caja', { replace: true });
    }
  }, [cashShiftOpen, navigate, snapshot]);

  const orderByTableCode = useMemo(() => {
    return new Map(activeOrders.map((order) => [order.tableCode ?? '', order]));
  }, [activeOrders]);
  const hasAccountsToCharge = activeOrders.some((order) => Boolean(order.tableCode));
  const occupiedTables = useMemo(
    () =>
      sortTablesInArea(
        tables.filter((table) => Boolean(table.code ? orderByTableCode.get(table.code) : null)),
      ),
    [orderByTableCode, tables],
  );
  const areaTabs = useMemo(() => getSortedAreas(occupiedTables.map((table) => table.area), tableAreas), [occupiedTables, tableAreas]);

  useEffect(() => {
    if (!areaTabs.length) {
      setActiveArea('');
      return;
    }
    if (activeArea && areaTabs.includes(activeArea)) {
      return;
    }
    setActiveArea(areaTabs[0]);
  }, [activeArea, areaTabs]);

  const visibleTables = useMemo(() => {
    const filtered = !activeArea
      ? occupiedTables
      : occupiedTables.filter((table) => normalizeAreaName(table.area) === activeArea);
    return sortTablesInArea(filtered);
  }, [activeArea, occupiedTables]);

  const chargeCountByArea = useMemo(() => {
    const counts = new Map<string, number>();
    for (const table of occupiedTables) {
      const area = normalizeAreaName(table.area);
      counts.set(area, (counts.get(area) ?? 0) + 1);
    }
    return counts;
  }, [occupiedTables]);
  const readyToChargeCount = useMemo(() => activeOrders.filter((order) => order.readyForPayment).length, [activeOrders]);
  const counterOnlyTables = useMemo(
    () =>
      tables.filter(
        (table) =>
          table.counterHold &&
          (!user?.branchId || table.branchId === user.branchId) &&
          !orderByTableCode.get(table.code),
      ),
    [orderByTableCode, tables, user?.branchId],
  );

  async function goCounterOrder(table: RestaurantTable | undefined, serviceType: CounterServiceType) {
    if (table) {
      if (!(await ask(occupiedTableAddOrderDialog(table)))) {
        return;
      }
      navigate('/cashier/mostrador', {
        state: {
          counterServiceType: 'DINE_IN' as const,
          counterTableId: table.id,
          counterTableCode: table.code,
          counterCustomerName: table.counterHold?.customerName,
        },
      });
      return;
    }
    navigate('/cashier/mostrador', { state: { counterServiceType: serviceType } });
  }

  function goTableOrder(table?: RestaurantTable, fromModePicker = false) {
    navigate('/pos/mesas', {
      state: table ? { preselectTableId: table.id, skipOccupiedConfirm: fromModePicker } : null,
    });
  }

  function openNewOrderMode(table?: RestaurantTable) {
    if (canTableOrder && !canCounterOrder) {
      goTableOrder(table);
      return;
    }
    if (canCounterOrder) {
      setOrderModeContext(table ? { table } : {});
      return;
    }
  }
  const unassignedCounterOrders = useMemo(
    () => (snapshot?.unassignedCounterOrders ?? []).filter((order) => !user?.branchId || order.branchId === user.branchId),
    [snapshot?.unassignedCounterOrders, user?.branchId],
  );

  function handleNewOrderClick() {
    openNewOrderMode();
  }

  async function releaseTable(tableId: number, tableCode: string, counterHold?: { canReleaseTable: boolean; kitchenStatusLabel: string }) {
    if (counterHold && !counterHold.canReleaseTable) {
      setReleaseError(counterHold.kitchenStatusLabel);
      return;
    }
    if (
      !(await ask({
        title: 'Liberar mesa',
        message: `Mesa ${tableCode}`,
        detail: '¿El cliente se retiró? La mesa se cierra y queda registrado a tu nombre.',
        confirmLabel: 'Sí, liberar mesa',
        cancelLabel: 'Cancelar',
        tone: 'danger',
      }))
    ) {
      return;
    }
    setReleaseError(null);
    try {
      const result = await releaseCounterTable(tableId);
      await refreshSnapshot();
      setNotice(`Mesa ${result.tableCode} cerrada por ${result.closedByName}.`);
    } catch (err) {
      setReleaseError(err instanceof Error ? err.message : 'No fue posible cerrar la mesa.');
    }
  }

  if (!user || !snapshot) {
    return null;
  }

  if (!cashShiftOpen) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-4 text-slate-900 dark:bg-[#07070a] dark:text-white sm:px-6 sm:py-6">
      <header className="w-full text-left">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-slate-500 dark:text-zinc-500">Caja</p>
            <h1 className="mt-3 font-display text-3xl text-slate-950 dark:text-white sm:text-4xl lg:text-5xl 2xl:text-6xl">Mesas</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400 sm:text-base lg:text-lg">
              Pedidos en mesa por cobrar. Si la mesa también tiene mostrador, todo va en una sola tarjeta compacta.
            </p>
            <p className="mt-2 text-xs uppercase tracking-[0.25em] text-amber-300">Cajero logeado: {user.name}</p>
            <p className="mt-2 text-xs uppercase tracking-[0.25em] text-violet-600 dark:text-violet-300">
              {readyToChargeCount} cuenta(s) solicitada(s) para cobro
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleNewOrderClick}
              className="inline-flex h-11 items-center gap-2 rounded-2xl border border-amber-300/40 bg-amber-300 px-4 text-sm font-semibold text-zinc-950 sm:h-12 lg:h-14 lg:px-5"
            >
              Nuevo pedido
            </button>
            <button
              type="button"
              onClick={() => void refreshSnapshot()}
              className="inline-flex h-11 items-center gap-2 rounded-2xl border border-violet-300/30 bg-violet-500/10 px-4 text-sm font-semibold text-violet-900 transition hover:bg-violet-500/15 dark:text-white sm:h-12 sm:text-base lg:h-14 lg:px-5 lg:text-lg"
            >
              <AppIcon icon={RotateCw} className="h-4 w-4" />
              Actualizar
            </button>
            <button
              type="button"
              onClick={() => navigate('/caja')}
              className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-100 dark:hover:bg-white/[0.06] sm:h-12 sm:text-base lg:h-14 lg:px-5 lg:text-lg"
            >
              Caja
            </button>
            <ActiveUserLabel height="h-11 sm:h-12 lg:h-14" />
            <button
              type="button"
              onClick={logout}
              className="session-exit h-11 rounded-2xl border px-4 text-sm font-semibold transition sm:h-12 sm:text-base lg:h-14 lg:px-5 lg:text-lg"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mt-6 w-full min-w-0">
        {notice ? <p className="mb-4 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p> : null}
        {releaseError ? <p className="mb-4 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">{releaseError}</p> : null}
        {unassignedCounterOrders.length ? (
          <section className="mb-6 rounded-[28px] border border-amber-300/40 bg-white p-5 dark:border-amber-300/20 dark:bg-white/[0.03]">
            <h2 className="text-lg font-semibold">Pedidos de mostrador sin mesa</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">Ya están cobrados y la comanda salió. Asigna la mesa cuando el cliente se siente.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {unassignedCounterOrders.map((order) => (
                <button key={order.id} type="button" onClick={() => navigate('/cashier/mostrador', { state: { assignOrderId: order.id } })} className="rounded-2xl border px-4 py-2 text-left text-sm">
                  <span className="font-semibold">{order.code}</span>
                  <span className="ml-2 text-slate-500">{order.customerName}</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}
        {counterOnlyTables.length ? (
          <section className="mb-6">
            <h2 className="text-lg font-semibold">Clientes de mostrador en mesa</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
              Consumo ya pagado en caja. Solo libera la mesa cuando cocina, barra y pastelería marcaron la comanda como entregada.
            </p>
            <div className="mt-3 grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(16rem,1fr))]">
              {counterOnlyTables.map((table) => (
                <div key={table.id} className="rounded-[24px] border bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{table.area}</p>
                  <p className="mt-1 text-2xl font-semibold">{table.code}</p>
                  <CounterHoldTableActions
                    table={table}
                    onAddOrder={() => openNewOrderMode(table)}
                    onRelease={() => void releaseTable(table.id, table.code, table.counterHold)}
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}
        {!hasAccountsToCharge ? (
          <div className="mb-4 rounded-[28px] border border-slate-200 bg-white px-6 py-5 text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:shadow-none">
            No hay cuentas por cobrar. Cuando un mesero envíe un pedido a una mesa, aquí aparecerá como ocupada.
          </div>
        ) : null}
        {areaTabs.length ? (
          <div className="mb-5 flex flex-wrap gap-2">
            {areaTabs.map((area) => {
              const count = occupiedTables.filter((table) => normalizeAreaName(table.area) === area).length;
              const chargeCount = chargeCountByArea.get(area) ?? 0;
              const isActive = area === activeArea;
              const AreaIcon = getAreaIcon(area);
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => setActiveArea(area)}
                  className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'border-amber-300/35 bg-amber-300/10 text-amber-900 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="relative inline-flex">
                    <AppIcon icon={AreaIcon} className="h-4 w-4" />
                    {chargeCount > 0 ? (
                      <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-4 text-white">
                        {chargeCount}
                      </span>
                    ) : null}
                  </span>
                  <span>{area}</span>
                  <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs dark:bg-white/10">{count}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="isolate grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(16rem,1fr))] lg:grid-cols-2 xl:grid-cols-3">
          {visibleTables.map((table) => {
            const order = table.code ? orderByTableCode.get(table.code) ?? null : null;
            const isReadyToCharge = Boolean(order?.readyForPayment);

            if (!order) {
              return null;
            }

            return (
              <CashierOccupiedTableCard
                key={table.id}
                table={table}
                order={order}
                currencySymbol={currencySymbol}
                isReadyToCharge={isReadyToCharge}
                onOpenCharge={() => navigate(`/cashier/cobrar/${table.id}`)}
                onAddOrder={table.counterHold ? () => openNewOrderMode(table) : undefined}
                onCounterRelease={
                  table.counterHold ? () => void releaseTable(table.id, table.code, table.counterHold) : undefined
                }
              />
            );
          })}
        </div>
      </main>

      <NewOrderModeDialog
        open={orderModeContext !== null}
        tableCode={orderModeContext?.table?.code ?? null}
        skipServiceStep={Boolean(orderModeContext?.table)}
        canCounterOrder={canCounterOrder}
        canTableOrder={canTableOrder}
        onClose={() => setOrderModeContext(null)}
        onChooseCounter={(serviceType) => {
          const table = orderModeContext?.table;
          setOrderModeContext(null);
          void goCounterOrder(table, serviceType);
        }}
        onChooseTable={() => {
          const table = orderModeContext?.table;
          setOrderModeContext(null);
          goTableOrder(table, true);
        }}
      />
      {confirmDialog}
    </div>
  );
}
