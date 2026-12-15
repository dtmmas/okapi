import type { PermissionCode } from '@/types/restaurant';

/** Acceso a la ruta /kiosk: terminal dedicada, POS o permiso explícito de kiosko. */
export function canAccessKiosk(permissions: PermissionCode[]) {
  return (
    permissions.includes('KIOSK_ONLY') ||
    permissions.includes('POS_USE') ||
    permissions.includes('KIOSK_USE')
  );
}