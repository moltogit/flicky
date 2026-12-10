export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

/**
 * Avisos de atención. Opt-in explícito: sin permiso, todas las operaciones
 * son no-ops y `permission()` devuelve `unsupported`.
 */
export interface Notifier {
  permission(): NotificationPermissionState;
  requestPermission(): Promise<NotificationPermissionState>;
  notify(title: string, body: string): void;
}
