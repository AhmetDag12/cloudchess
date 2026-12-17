import { uiText } from '../i18n/language.ts';
const NOTIF_PREF_KEY = 'cloudchess_notifications_v1';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const out = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    out[i] = rawData.charCodeAt(i);
  }
  return out;
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPref(): boolean {
  try {
    return localStorage.getItem(NOTIF_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

export function setNotificationPref(enabled: boolean): void {
  try {
    localStorage.setItem(NOTIF_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export async function fetchPushVapidStatus(apiUrl: string): Promise<{
  enabled: boolean;
  publicKey?: string;
}> {
  try {
    const res = await fetch(`${apiUrl}/api/push/vapid-key`);
    if (!res.ok) return { enabled: false };
    const data = (await res.json()) as { ok?: boolean; enabled?: boolean; publicKey?: string };
    return {
      enabled: Boolean(data.ok && data.enabled && data.publicKey),
      publicKey: data.publicKey,
    };
  } catch {
    return { enabled: false };
  }
}

export async function enableNotifications(
  apiUrl: string,
  authToken?: string
): Promise<{ ok: boolean; pushRegistered: boolean; error?: string }> {
  if (!isNotificationSupported()) {
    return { ok: false, pushRegistered: false, error: uiText("Tarayıcı bildirimleri desteklenmiyor.", "This browser does not support notifications.") };
  }

  let perm = Notification.permission;
  if (perm === 'default') {
    perm = await Notification.requestPermission();
  }
  if (perm !== 'granted') {
    setNotificationPref(false);
    return { ok: false, pushRegistered: false, error: uiText("Bildirim izni verilmedi.", "Notification permission denied.") };
  }

  setNotificationPref(true);

  let pushRegistered = false;
  if (authToken && 'serviceWorker' in navigator && 'PushManager' in window) {
    try {
      const vapid = await fetchPushVapidStatus(apiUrl);
      if (vapid.enabled && vapid.publicKey) {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          const appKey = urlBase64ToUint8Array(vapid.publicKey);
          const buf = new ArrayBuffer(appKey.length);
          new Uint8Array(buf).set(appKey);
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: buf,
          });
        }
        const json = sub.toJSON();
        if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
          const res = await fetch(`${apiUrl}/api/push/subscribe`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              endpoint: json.endpoint,
              keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
            }),
          });
          pushRegistered = res.ok;
        }
      }
    } catch {
      // Yerel sekme bildirimleri yine de açık kalır
    }
  }

  return { ok: true, pushRegistered };
}

export async function disableNotifications(apiUrl: string, authToken?: string): Promise<void> {
  setNotificationPref(false);
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager?.getSubscription();
      const endpoint = sub?.endpoint;
      if (sub) await sub.unsubscribe().catch(() => {});
      if (authToken && endpoint) {
        await fetch(`${apiUrl}/api/push/unsubscribe`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ endpoint }),
        }).catch(() => {});
      }
    }
  } catch {
    // ignore
  }
}

export function showLocalNotificationIfHidden(title: string, body: string, tag?: string): void {
  if (!isNotificationSupported()) return;
  if (!getNotificationPref() || Notification.permission !== 'granted') return;
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') return;
  try {
    new Notification(title, {
      body,
      icon: '/icon-192.png',
      tag: tag || 'cloudchess-local',
    });
  } catch {
    // Bazı mobil tarayıcılarda yalnız SW notification desteklenir
  }
}
