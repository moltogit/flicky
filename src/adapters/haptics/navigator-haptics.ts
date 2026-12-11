import type { HapticPattern, Haptics } from '../../application/ports/haptics';

export class NavigatorHaptics implements Haptics {
  vibrate(pattern: HapticPattern): void {
    if (!this.isSupported()) {
      return;
    }
    const value = typeof pattern === 'number' ? pattern : [...pattern];
    navigator.vibrate(value);
  }

  isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'vibrate' in navigator;
  }
}
