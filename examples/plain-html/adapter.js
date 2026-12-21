// Local fixture only. Replace the guest identity with host authorization.
(() => {
  const base = 'http://127.0.0.1:4191/alt';
  let token;

  async function request(path, signal, body, download = false) {
    const form = body instanceof FormData;
    const response = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      signal,
      redirect: 'error',
      credentials: 'omit',
      headers: {
        Authorization: 'Bearer ' + (path === '/session' ? 'demo-guest' : token),
        ...(body && !form && { 'Content-Type': 'application/json' }),
      },
      body: form ? body : JSON.stringify(body),
    });
    if (download && response.ok) return response.blob();
    const data = await response.json();
    if (!response.ok) {
      const { target, reason, temporary, rejected } = data.error;
      throw { scope: target, code: reason, retryable: temporary, rejected };
    }
    return data;
  }

  const dialog = (id) => '/dialogs/' + encodeURIComponent(id);
  const file = (asset) => ({
    id: asset.key,
    kind: asset.category,
    name: asset.label,
    size: asset.bytes,
  });

  function message(row) {
    const quote = row.reference;
    return {
      id: row.message_id,
      clientId: row.request_id,
      seq: row.position,
      version: row.revision,
      senderId: row.author,
      body: row.content,
      createdAt: new Date(row.timestamp).toISOString(),
      delivery: ['sent', 'delivered', 'seen'][row.receipt - 1],
      unavailable: row.deleted,
      attachment: row.asset && file(row.asset),
      attachments: row.assets?.map(file),
      replyTo:
        quote &&
        (quote.hidden
          ? { id: quote.key, state: 'unavailable' }
          : {
              id: quote.key,
              state: 'available',
              author: quote.label,
              excerpt: quote.snippet,
            }),
    };
  }

  const adapter = {
    idempotentSend: true,
    async openSession({ widgetId, signal }) {
      const session = await request('/session', signal, { widgetId });
      signal.throwIfAborted();
      token = session.token;
      const { types, bytes, count } = session.limits;
      return {
        viewerId: session.user,
        dialogId: session.thread,
        filePolicy: { accept: types, maxBytes: bytes, maxFiles: count },
      };
    },
    async history({ dialogId, signal, limit, before }) {
      const query = new URLSearchParams({ limit });
      if (before) query.set('before', before);
      const page = await request(
        dialog(dialogId) + '/messages?' + query,
        signal,
      );
      return {
        items: page.rows.reverse().map(message),
        before: page.previous,
        after: page.watermark,
      };
    },
    async changes({ dialogId, signal, after }) {
      const page = await request(
        dialog(dialogId) + '/events?' + new URLSearchParams({ after }),
        signal,
      );
      return { items: page.updates.map(message), after: page.next };
    },
    async send({
      dialogId,
      signal,
      clientId,
      text,
      attachmentId,
      attachmentIds,
      replyToId,
    }) {
      const { record } = await request(dialog(dialogId) + '/messages', signal, {
        request_id: clientId,
        content: text,
        asset_key: attachmentId,
        asset_keys: attachmentIds,
        reference_key: replyToId,
      });
      return message(record);
    },
    async upload(selected, { dialogId, signal }) {
      const data = new FormData();
      const extension = selected.name.split('.').pop();
      const suffix =
        selected.name.includes('.') && /^[a-z0-9]{1,6}$/i.test(extension)
          ? '.' + extension
          : '';
      data.append('asset', selected, 'guest-upload' + suffix);
      const { asset } = await request(
        dialog(dialogId) + '/attachments',
        signal,
        data,
      );
      return file(asset);
    },
    download({ dialogId, attachmentId, signal }) {
      return request(
        dialog(dialogId) + '/attachments/' + encodeURIComponent(attachmentId),
        signal,
        undefined,
        true,
      );
    },
    async read({ dialogId, messageId, signal }) {
      await request(dialog(dialogId) + '/read', signal, {
        message_id: messageId,
      });
    },
    dispose() {
      token = undefined;
    },
  };

  window.ReglyphChats.mount({
    widgetId: document.currentScript.dataset.widgetId,
    theme: 'dark',
    labels: { open: 'Ask support', heading: 'Guest support' },
    adapter,
  });
})();
