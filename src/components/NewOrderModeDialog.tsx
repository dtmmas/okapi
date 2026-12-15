import { Banknote, UtensilsCrossed, X } from 'lucide-react';
import { AppIcon } from '@/components/AppIcon';

type NewOrderModeDialogProps = {
  open: boolean;
  tableCode?: string | null;
  onClose: () => void;
  onChooseCounter: () => void;
  onChooseTable: () => void;
  canCounterOrder: boolean;
  canTableOrder: boolean;
};

export function NewOrderModeDialog({
  open,
  tableCode,
  onClose,
  onChooseCounter,
  onChooseTable,
  canCounterOrder,
  canTableOrder,
}: NewOrderModeDialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-[#0b0b10]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-slate-500 dark:text-zinc-500">Nuevo pedido</p>
            <h2 className="mt-1 font-display text-2xl text-slate-950 dark:text-white">¿Cómo tomarás el pedido?</h2>
            {tableCode ? (
              <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
                Mesa <span className="font-semibold text-slate-900 dark:text-white">{tableCode}</span>
              </p>
            ) : null}
          </div>
          <button type="button" onClick={onClose} className="h-9 w-9 rounded-xl border text-slate-600 dark:border-white/10 dark:text-zinc-300">
            <AppIcon icon={X} className="mx-auto h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">Elige mostrador (cobro en caja) o pedido en mesa (cuenta del mesero).</p>
        <div className="mt-4 grid gap-3">
          {canCounterOrder ? (
            <button
              type="button"
              onClick={onChooseCounter}
              className="flex items-center gap-3 rounded-2xl border border-amber-300/40 bg-amber-300/15 px-4 py-3 text-left transition hover:bg-amber-300/20"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/30 bg-white dark:bg-black/20">
                <AppIcon icon={Banknote} className="h-5 w-5 text-amber-800 dark:text-amber-200" />
              </span>
              <span>
                <span className="block font-semibold text-slate-950 dark:text-white">Mostrador</span>
                <span className="mt-0.5 block text-sm text-slate-600 dark:text-zinc-400">Cobras en caja y envías comanda.</span>
              </span>
            </button>
          ) : null}
          {canTableOrder ? (
            <button
              type="button"
              onClick={onChooseTable}
              className="flex items-center gap-3 rounded-2xl border border-violet-300/40 bg-violet-500/10 px-4 py-3 text-left transition hover:bg-violet-500/15"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/30 bg-white dark:bg-black/20">
                <AppIcon icon={UtensilsCrossed} className="h-5 w-5 text-violet-800 dark:text-violet-200" />
              </span>
              <span>
                <span className="block font-semibold text-slate-950 dark:text-white">Pedido en mesa</span>
                <span className="mt-0.5 block text-sm text-slate-600 dark:text-zinc-400">Tomas el pedido como mesero; cobras después.</span>
              </span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}