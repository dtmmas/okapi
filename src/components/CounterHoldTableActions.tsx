import type { RestaurantTable } from '@/types/restaurant';

type CounterHoldTableActionsProps = {
  table: RestaurantTable;
  compact?: boolean;
  embedded?: boolean;
  showAddOrder?: boolean;
  onAddOrder: () => void;
  onRelease: () => void;
};

export function CounterHoldTableActions({
  table,
  compact = false,
  embedded = false,
  showAddOrder = true,
  onAddOrder,
  onRelease,
}: CounterHoldTableActionsProps) {
  const hold = table.counterHold;
  if (!hold) {
    return null;
  }

  return (
    <div
      className={
        embedded
          ? compact
            ? 'mt-2'
            : 'mt-2'
          : `rounded-2xl border border-amber-300/45 bg-amber-50/90 dark:border-amber-400/25 dark:bg-amber-500/10 ${
              compact ? 'mt-3 px-3 py-2.5' : 'mt-3 p-3'
            }`
      }
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <p className={`font-semibold text-amber-950 dark:text-amber-100 ${compact ? 'text-[10px]' : 'text-xs'}`}>
        Mostrador · {hold.code}
        {hold.customerName ? ` · ${hold.customerName}` : ''}
      </p>
      <p
        className={`mt-1 font-semibold ${
          hold.canReleaseTable ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-200'
        } ${compact ? 'text-[10px]' : 'text-xs'}`}
      >
        {hold.kitchenStatusLabel}
      </p>
      <div className={`flex flex-wrap gap-2 ${compact ? 'mt-2' : 'mt-3'}`}>
        {showAddOrder ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onAddOrder();
            }}
            className={`rounded-2xl border border-amber-300 font-semibold text-amber-900 dark:border-amber-400/40 dark:text-amber-100 ${
              compact ? 'h-9 px-2.5 text-[11px]' : 'h-10 px-3 text-sm'
            }`}
          >
            Agregar pedido
          </button>
        ) : null}
        <button
          type="button"
          disabled={!hold.canReleaseTable}
          onClick={(event) => {
            event.stopPropagation();
            onRelease();
          }}
          className={`rounded-2xl border border-rose-300 font-semibold text-rose-800 disabled:cursor-not-allowed disabled:opacity-45 dark:border-rose-400/40 dark:text-rose-200 ${
            compact ? 'h-9 px-2.5 text-[11px]' : 'h-10 px-3 text-sm'
          }`}
        >
          Cliente se retiró
        </button>
      </div>
    </div>
  );
}