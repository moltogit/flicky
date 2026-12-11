import type { NotificationPermissionState, Notifier } from '../../application/ports/notifier';

const toState = (
  permission: NotificationPermission | 'unsupported',
): NotificationPermissionState => {
  if (permission === 'granted' || permission === 'denied' || permission === 'default') {
    return permission;
  }
  return 'unsupported';
};

const iconUrl = (): string => {
  try {
    return new URL('icons/icon-192.png', document.baseURI).href;
  } catch {
    return 'icons/icon-192.png';
  }
};

/** Avisos locales mientras la app sigue viva; no sustituyen a push. */
export class WebNotifier implements Notifier {
  permission(): NotificationPermissionState {
    if (typeof Notification === 'undefined') {
      return 'unsupported';
    }
    return toState(Notification.permission);
  }

  async requestPermission(): Promise<NotificationPermissionState> {
    if (typeof Notification === 'undefined') {
      return 'unsupported';
    }
    try {
      return toState(await Notification.requestPermission());
    } catch {
      return 'denied';
    }
  }

  notify(title: string, body: string): void {
    if (this.permission() !== 'granted') {
      return;
    }

    const show = (registration: ServiceWorkerRegistration): void => {
      void registration.showNotification(title, {
        body,
        icon: iconUrl(),
        badge: iconUrl(),
        tag: 'flicky-attention',
      });
    };

    if (navigator.serviceWorker === undefined) {
      return;
    }

    void navigator.serviceWorker.ready.then(show).catch(() => {
      // sin service worker no hay notificación persistente
    });
  }
}
