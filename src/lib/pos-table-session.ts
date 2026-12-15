import type { ConfirmDialogOptions } from '@/hooks/useConfirmDialog';
import type { RestaurantOrder, RestaurantTable } from '@/types/restaurant';

export function posTableHasActiveSession(table: RestaurantTable | null | undefined, activeOrder: RestaurantOrder | null | undefined) {
  if (!table) {
    return false;
  }
  if (activeOrder) {
    return true;
  }
  if (table.counterHold) {
    return true;
  }
  return table.status === 'OCCUPIED';
}

export function defaultPosCustomerName(table: RestaurantTable | null | undefined, activeOrder: RestaurantOrder | null | undefined) {
  const fromOrder = activeOrder?.customerName?.trim();
  if (fromOrder) {
    return fromOrder;
  }
  const fromCounter = table?.counterHold?.customerName?.trim();
  if (fromCounter) {
    return fromCounter;
  }
  if (table && posTableHasActiveSession(table, activeOrder)) {
    return `Mesa ${table.code}`;
  }
  return '';
}

export function occupiedTableAddOrderDialog(table: RestaurantTable): ConfirmDialogOptions {
  const label = table.counterHold?.customerName?.trim() || 'Cliente en mesa';
  return {
    title: 'Mesa ocupada',
    message: `Mesa ${table.code}`,
    detail: `${label}. ¿Desea agregar otro pedido a esta mesa?`,
    confirmLabel: 'Sí, agregar pedido',
    cancelLabel: 'No',
    tone: 'warning',
  };
}