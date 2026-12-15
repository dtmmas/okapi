import { ShoppingBag, UtensilsCrossed, X } from 'lucide-react';
import { AppIcon } from '@/components/AppIcon';

export type CounterServiceType = 'DINE_IN' | 'TAKE_OUT';

type CounterServiceTypeDialogProps = {
  open: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onChoose: (serviceType: CounterServiceType) => void;
};

export function counterServiceLabel(serviceType: CounterServiceType) {
  return serviceType === 'TAKE_OUT' ? 'Para llevar' : 'Comer aquí';
}

export function CounterServiceTypeDialog({
  open,
  title = '¿Cómo será el pedido?',
  subtitle = 'Elige si el cliente comerá en el local o lo llevará para fuera.',
  onClose,
  onChoose,
}: CounterServiceTypeDialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-[#0b0b10]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-slate-500 dark:text-zinc-500">Nuevo pedido</p>
            <h2 className="mt-1 font-display text-2xl text-slate-950 dark:text-white">{title}</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl border text-slate-600 dark:border-white/10 dark:text-zinc-300"
          >
            <AppIcon icon={X} className="mx-auto h-4 w-4" />
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onChoose('DINE_IN')}
            className="flex flex-col items-start gap-3 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 text-left transition hover:bg-amber-300/15"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/30 bg-white dark:bg-black/20">
              <AppIcon icon={UtensilsCrossed} className="h-5 w-5 text-amber-800 dark:text-amber-200" />
            </span>
            <span>
              <span className="block font-semibold text-slate-950 dark:text-white">Comer aquí</span>
              <span className="mt-0.5 block text-sm text-slate-600 dark:text-zinc-400">Consumo en el local (mesa después del cobro si aplica).</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => onChoose('TAKE_OUT')}
            className="flex flex-col items-start gap-3 rounded-2xl border border-emerald-300/40 bg-emerald-500/10 p-4 text-left transition hover:bg-emerald-500/15"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/30 bg-white dark:bg-black/20">
              <AppIcon icon={ShoppingBag} className="h-5 w-5 text-emerald-800 dark:text-emerald-200" />
            </span>
            <span>
              <span className="block font-semibold text-slate-950 dark:text-white">Para llevar</span>
              <span className="mt-0.5 block text-sm text-slate-600 dark:text-zinc-400">Sin mesa; cobras y entregas el pedido.</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}