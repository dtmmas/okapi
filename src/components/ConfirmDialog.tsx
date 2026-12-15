export type ConfirmDialogTone = 'default' | 'warning' | 'danger';

type ConfirmDialogProps = {
  open: boolean;
  title?: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmDialogTone;
  onConfirm: () => void;
  onCancel: () => void;
};

function toneClasses(tone: ConfirmDialogTone) {
  if (tone === 'danger') {
    return 'border-rose-300/40 bg-rose-500/10 text-rose-900 dark:text-rose-100';
  }
  if (tone === 'warning') {
    return 'border-amber-300/40 bg-amber-300/10 text-amber-950 dark:text-amber-100';
  }
  return 'border-slate-900/10 bg-slate-900 text-white dark:border-white/15 dark:bg-white dark:text-slate-950';
}

export function ConfirmDialog({
  open,
  title = 'Confirmar',
  message,
  detail,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'default',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 px-4 py-8 backdrop-blur-[2px]">
      <div
        className="relative w-full max-w-sm rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-2xl shadow-slate-950/10 dark:border-white/10 dark:bg-[#0b0b10] dark:shadow-black/40"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-slate-500 dark:text-zinc-500">{title}</p>
        <h2 id="confirm-dialog-title" className="mt-2 font-display text-2xl leading-tight text-slate-950 dark:text-white">
          {message}
        </h2>
        {detail ? <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">{detail}</p> : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/[0.04]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex h-11 items-center justify-center rounded-2xl border px-4 text-sm font-semibold transition ${toneClasses(tone)}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}