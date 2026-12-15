import { StatusBadge } from '@/components/StatusBadge';
import { TableCardMark } from '@/components/TableCardMark';
import type { RestaurantOrder, RestaurantTable } from '@/types/restaurant';

type CashierOccupiedTableCardProps = {
  table: RestaurantTable;
  order: RestaurantOrder;
  currencySymbol: string;
  isReadyToCharge: boolean;
  onOpenCharge: () => void;
  onAddOrder?: () => void;
  onCounterRelease?: () => void;
};

function sharedCustomerName(table: RestaurantTable, order: RestaurantOrder) {
  const counter = table.counterHold?.customerName?.trim();
  const waiter = order.customerName?.trim();
  if (!counter || !waiter) {
    return null;
  }
  if (counter.toLowerCase() === waiter.toLowerCase()) {
    return counter;
  }
  return null;
}

export function CashierOccupiedTableCard({
  table,
  order,
  currencySymbol,
  isReadyToCharge,
  onOpenCharge,
  onAddOrder,
  onCounterRelease,
}: CashierOccupiedTableCardProps) {
  const hold = table.counterHold;
  const dual = Boolean(hold);
  const client = sharedCustomerName(table, order);
  const pending = (order.pendingAmount ?? order.total ?? 0).toFixed(2);

  return (
    <article
      data-table-status={table.status}
      className={`w-full rounded-[22px] border border-slate-200 bg-white px-3 py-3 shadow-sm dark:border-white/10 dark:bg-white/[0.03] dark:shadow-none sm:px-4 ${
        isReadyToCharge ? 'ring-2 ring-violet-400' : ''
      }`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-white/8">
        <div className="flex min-w-0 items-center gap-2">
          <TableCardMark status={table.status} size="xs" className="shadow-none" />
          <div className="min-w-0">
            <p className="table-code text-lg font-semibold leading-none text-slate-950 dark:text-white sm:text-xl">
              {table.code}
              <span className="ml-2 text-xs font-normal text-slate-500 dark:text-zinc-400">{table.area}</span>
            </p>
            {client ? <p className="mt-1 truncate text-xs text-slate-600 dark:text-zinc-400">{client}</p> : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {dual ? (
            <span className="rounded-full border border-amber-300/45 bg-amber-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-amber-950 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100">
              Mostrador + mesa
            </span>
          ) : (
            <span className="rounded-full border border-violet-300/35 bg-violet-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-violet-900 dark:text-violet-100">
              Pedido en mesa
            </span>
          )}
          {isReadyToCharge ? <StatusBadge value="BILL_REQUESTED" className="px-2 py-0.5 text-[9px]" /> : null}
        </div>
      </header>

      {dual && hold ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-slate-100 pb-2 text-[11px] dark:border-white/6 sm:text-xs">
          <span className="font-semibold text-amber-900 dark:text-amber-100">Mostrador</span>
          <span className="font-mono text-slate-700 dark:text-zinc-300">{hold.code}</span>
          {!client && hold.customerName ? (
            <span className="truncate text-slate-600 dark:text-zinc-400">{hold.customerName}</span>
          ) : null}
          <span
            className={`min-w-0 flex-1 basis-full sm:basis-auto sm:truncate ${
              hold.canReleaseTable ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-200'
            }`}
          >
            {hold.kitchenStatusLabel}
          </span>
          {onAddOrder ? (
            <button
              type="button"
              onClick={onAddOrder}
              className="h-8 rounded-xl border border-amber-300 px-2.5 text-[11px] font-semibold text-amber-900 dark:border-amber-400/40 dark:text-amber-100"
            >
              + Pedido
            </button>
          ) : null}
          {onCounterRelease ? (
            <button
              type="button"
              disabled={!hold.canReleaseTable}
              onClick={onCounterRelease}
              className="h-8 rounded-xl border border-rose-300 px-2.5 text-[11px] font-semibold text-rose-800 disabled:opacity-45 dark:border-rose-400/40 dark:text-rose-200"
            >
              Cliente se retiró
            </button>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        onClick={onOpenCharge}
        className="mt-2 flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl px-1 py-1.5 text-left text-[11px] transition hover:bg-violet-500/5 sm:text-xs"
      >
        <span className="font-semibold text-violet-900 dark:text-violet-100">Cuenta mesero</span>
        <span className="font-mono text-slate-700 dark:text-zinc-300">{order.code}</span>
        <StatusBadge value={order.status} className="px-1.5 py-0.5 text-[8px]" />
        {!client && order.customerName ? (
          <span className="truncate text-slate-600 dark:text-zinc-400">{order.customerName}</span>
        ) : null}
        <span className="ml-auto font-semibold text-slate-950 dark:text-white">
          {currencySymbol} {pending}
        </span>
        <span className="w-full text-[10px] font-semibold text-violet-800 dark:text-violet-200 sm:w-auto">
          {isReadyToCharge ? 'Toca para cobrar' : 'Pendiente de cuenta solicitada'}
        </span>
      </button>
    </article>
  );
}