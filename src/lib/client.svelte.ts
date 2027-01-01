import { refreshAll } from '$app/navigation';

export const toast = $state({ message: '' });

let timer: ReturnType<typeof setTimeout>;

export function notify(message: string) {
  toast.message = message;
  clearTimeout(timer);
  timer = setTimeout(() => (toast.message = ''), 3500);
}

/** Sends a JSON mutation, then reloads page data. Returns false if it was refused. */
export async function api(url: string, body: unknown = {}, method = 'POST'): Promise<boolean> {
  try {
    const response = await fetch(url, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      notify(data?.message ?? 'Something went wrong.');
      return false;
    }
    toast.message = '';
    await refreshAll();
    return true;
  } catch {
    notify('You seem to be offline.');
    return false;
  }
}

function urlBase64ToBytes(value: string) {
  const padded = (value + '='.repeat((4 - (value.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

export const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

export async function enablePush(): Promise<boolean> {
  if ((await Notification.requestPermission()) !== 'granted') {
    notify('Notifications are blocked for this app.');
    return false;
  }
  const { publicKey } = await (await fetch('/api/push')).json();
  if (!publicKey) {
    notify('Notifications are not configured on this server.');
    return false;
  }
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToBytes(publicKey)
  });
  return api('/api/push', subscription.toJSON());
}

export async function disablePush() {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await api('/api/push', { endpoint: subscription.endpoint }, 'DELETE');
  await subscription.unsubscribe();
}
