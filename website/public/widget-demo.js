// The static documentation never sends a visitor's input to a service.
(() => {
  const rows = [
    {
      id: 'welcome',
      seq: 1,
      version: 1,
      body: 'Your order is ready at Central Station. What would you like to ask?',
      senderId: 'agent',
      createdAt: new Date().toISOString(),
    },
  ];

  window.ReglyphChats.mount({
    widgetId: 'store',
    adapter: {
      idempotentSend: false,
      async openSession() {
        return { viewerId: 'visitor', dialogId: 'pickup' };
      },
      async history() {
        return { items: rows, before: null, after: String(rows.length) };
      },
      async changes({ after }) {
        return { items: rows.slice(Number(after)), after: String(rows.length) };
      },
      async send({ clientId, text, replyToId }) {
        const original = rows.find((row) => row.id === replyToId);
        const row = {
          id: clientId,
          clientId,
          seq: rows.length + 1,
          version: 1,
          body: text,
          senderId: 'visitor',
          createdAt: new Date().toISOString(),
          replyTo: original && {
            id: original.id,
            author: original.senderId,
            state: 'available',
            excerpt: original.body,
          },
        };
        rows.push(row);
        return row;
      },
    },
  });
})();
