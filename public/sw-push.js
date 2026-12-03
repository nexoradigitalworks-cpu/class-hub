// Service Worker Push Event Handler for ClassHub
// Handles background web push notifications and deep-linking navigation

function resolveTabFromNotificationType(notificationType) {
  switch ((notificationType || '').toUpperCase()) {
    case 'NOTICE':
    case 'AVVISO':
      return 'avvisi';
    case 'INTERROGATION':
    case 'VOLUNTEER':
    case 'INTERROGAZIONE':
      return 'interrogazioni';
    case 'SURVEY':
    case 'SONDAGGIO':
      return 'sondaggi';
    case 'REPRESENTATION':
    case 'RAPPRESENTANZA':
      return 'rappresentanza';
    case 'MATERIAL':
    case 'MATERIALE':
      return 'materiali';
    case 'TIMETABLE':
    case 'ORARIO':
      return 'orario';
    case 'PROFILE':
    case 'STUDENT_PROFILE':
      return 'studenti';
    case 'EVENT':
    case 'VERIFICA':
    default:
      return 'calendario';
  }
}

function buildDeepLinkUrl(data) {
  const rawUrl = (data && data.url) || '/';
  const tab = (data && data.tab) || resolveTabFromNotificationType(data && data.notificationType);

  try {
    const parsed = new URL(rawUrl, self.location.origin);
    if (!parsed.searchParams.get('tab') && tab) {
      parsed.searchParams.set('tab', tab);
    }
    if (data && data.referenceId && !parsed.searchParams.get('ref')) {
      parsed.searchParams.set('ref', String(data.referenceId));
    }
    return {
      url: parsed.pathname + parsed.search,
      tab
    };
  } catch {
    return {
      url: `/?tab=${encodeURIComponent(tab || 'calendario')}`,
      tab: tab || 'calendario'
    };
  }
}

self.addEventListener('push', (event) => {
  if (!event.data) return;

  try {
    const data = event.data.json();
    const title = data.title || 'ClassHub';
    const options = {
      body: data.body || 'Nuovo aggiornamento nella tua classe',
      icon: data.icon || '/pwa-192x192.png',
      badge: '/favicon.svg',
      tag: data.tag || 'classhub-notification',
      renotify: true,
      vibrate: [150, 80, 150],
      data: {
        url: data.url || '/',
        tab: data.tab,
        referenceId: data.referenceId,
        notificationType: data.notificationType
      }
    };

    event.waitUntil(
      self.registration.showNotification(title, options)
    );
  } catch (err) {
    console.error('Error handling push event:', err);
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const payload = event.notification.data || {};
  const { url: targetUrl, tab: targetTab } = buildDeepLinkUrl(payload);

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          try {
            client.postMessage({
              type: 'CLASSHUB_NAVIGATE',
              tab: targetTab,
              url: targetUrl,
              referenceId: payload.referenceId
            });
          } catch {
            // Ignore postMessage failure
          }
          if (client.url && client.navigate && !client.url.includes(`tab=${targetTab}`)) {
            return client.navigate(targetUrl).then((c) => (c ? c.focus() : client.focus())).catch(() => client.focus());
          }
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
