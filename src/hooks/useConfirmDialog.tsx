import { useCallback, useRef, useState } from 'react';
import { ConfirmDialog, type ConfirmDialogTone } from '@/components/ConfirmDialog';

export type ConfirmDialogOptions = {
  title?: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmDialogTone;
};

export function useConfirmDialog() {
  const resolverRef = useRef<((value: boolean) => void) | null>(null);
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmDialogOptions>({ message: '' });

  const ask = useCallback((next: ConfirmDialogOptions) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setOptions(next);
      setOpen(true);
    });
  }, []);

  const finish = useCallback((result: boolean) => {
    setOpen(false);
    resolverRef.current?.(result);
    resolverRef.current = null;
  }, []);

  const dialog = (
    <ConfirmDialog
      open={open}
      title={options.title}
      message={options.message}
      detail={options.detail}
      confirmLabel={options.confirmLabel}
      cancelLabel={options.cancelLabel}
      tone={options.tone}
      onConfirm={() => finish(true)}
      onCancel={() => finish(false)}
    />
  );

  return { ask, dialog };
}