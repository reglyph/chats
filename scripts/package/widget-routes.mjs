// Per-page responses exercise the installed script without a listening API server.
export async function installWidgetRoutes(page, initial = []) {
  const items = [...initial];

  await page.route('**/support/**', async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());

    if (pathname.endsWith('/session'))
      return route.fulfill({
        json: { viewerId: 'viewer', dialogId: 'dialog', token: 'test' },
      });
    if (pathname.endsWith('/events'))
      return route.fulfill({
        json: { items: [], after: String(items.length) },
      });
    if (!pathname.endsWith('/messages')) return route.abort();
    if (request.method() === 'GET')
      return route.fulfill({
        json: { items, before: null, after: String(items.length) },
      });

    const { clientId, text } = request.postDataJSON();
    const seq = items.length + 1;
    const row = {
      id: String(seq),
      senderId: 'viewer',
      body: text,
      clientId,
      seq,
      version: 1,
      delivery: 'sent',
      createdAt: new Date().toISOString(),
    };

    items.push(row);

    return route.fulfill({ json: row });
  });
}
