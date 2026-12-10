import type { PermissionCode } from '@/types/restaurant';

export function hasPosTableOrderPermission(permissions: PermissionCode[]) {
  return permissions.includes('POS_USE') || permissions.includes('POS_TABLE_ORDER');
}

/** Cobro en mostrador vs ir a mesa: solo el permiso explícito de cajero en salón. */
export function canCashierChooseTableOrder(permissions: PermissionCode[]) {
  return permissions.includes('POS_TABLE_ORDER');
}

export function canAccessPosRoutes(permissions: PermissionCode[]) {
  return hasPosTableOrderPermission(permissions);
}

export function canReturnToCashierFromPos(permissions: PermissionCode[]) {
  return permissions.includes('CASH_MANAGE');
}

export function needsOpenCashShiftForPos(permissions: PermissionCode[], role: string) {
  if (role === 'WAITER') {
    return true;
  }
  return hasPosTableOrderPermission(permissions) && !permissions.includes('CASH_MANAGE');
}