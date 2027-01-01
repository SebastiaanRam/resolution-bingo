const worker = self as unknown as ServiceWorkerGlobalScope;

worker.addEventListener('push', (event) => {
  const data = event.data?.json() ?? {};
  event.waitUntil(
    worker.registration.showNotification(data.title ?? 'Resolution bingo', {
      body: data.body,
      icon: '/icon-192.png',
      data: { url: data.url ?? '/' }
    })
  );
});

worker.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url ?? '/', worker.location.origin).href;
  event.waitUntil(
    (async () => {
      const [open] = await worker.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (!open) return worker.clients.openWindow(url);
      await open.focus();
      return open.navigate(url).catch(() => worker.clients.openWindow(url));
    })()
  );
});
