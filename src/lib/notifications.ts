/**
 * Free browser-native notification helper (works on desktop & mobile via SW fallback).
 * Respects user opt-in stored in localStorage.
 */

const PREF_KEY = 'mudra_notifications_enabled';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export function areNotificationsEnabled(): boolean {
  if (!isNotificationSupported()) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    return localStorage.getItem(PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setNotificationsEnabled(enabled: boolean) {
  try {
    localStorage.setItem(PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNotificationSupported()) return false;
  try {
    const result = await Notification.requestPermission();
    const granted = result === 'granted';
    setNotificationsEnabled(granted);
    if (granted) {
      await sendBrowserNotification(
        'Notifications Enabled',
        'You will now receive live order updates, payment confirmations, and curated art picks from Mudra Tailor.'
      );
    }
    return granted;
  } catch {
    return false;
  }
}

export async function sendBrowserNotification(title: string, body: string): Promise<void> {
  if (!areNotificationsEnabled()) return;

  const options: NotificationOptions = {
    body,
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    tag: `mudra-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return;
      }
    }
    new Notification(title, options);
  } catch {
    // Silently ignore if blocked by OS/browser focus settings
  }
}
