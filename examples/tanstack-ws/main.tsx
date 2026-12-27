import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Chat, type Exchange } from './Chat.js';
import { Chat as QuickChat } from './QuickChat.js';
import type { Role } from './room.js';
import '@reglyph/chats/styles.css';
import './style.css';

const client = new QueryClient({
  defaultOptions: {
    queries: { networkMode: 'always', refetchOnReconnect: false },
    mutations: { networkMode: 'always' },
  },
});
const selected = new URLSearchParams(location.search).get('as');
const roles: Role[] =
  selected === 'agent' || selected === 'customer'
    ? [selected]
    : ['customer', 'agent'];

function App() {
  const [last, setLast] = useState<Exchange>();
  if (location.pathname === '/quick')
    return (
      <div className="single">
        <header className="bar">
          <h1>HTTP quick start</h1>
          <a href="/">Both views</a>
        </header>
        <div className="order">
          <h2>Order #4821</h2>
          <span>Customer</span>
        </div>
        <section className="view">
          <QuickChat />
        </section>
        <p>Press Enter to send the first message. Choose Reply to quote it.</p>
        <p>
          This example shows the receipts for this tab. Open the{' '}
          <a href="/?as=agent" target="_blank" rel="noreferrer">
            agent view ↗
          </a>{' '}
          to see each saved message arrive over WebSocket.
        </p>
      </div>
    );
  function renderPanel(role: Role) {
    const title = role === 'customer' ? 'Customer view' : 'Agent view';

    return (
      <section className="view" key={role} data-role={role}>
        <div className="role">
          <h3>{title}</h3>
          <a href={'/?as=' + role} target="_blank" rel="noreferrer">
            Open separately ↗
          </a>
        </div>
        <Chat role={role} onSent={setLast} />
      </section>
    );
  }

  const panels = roles.map(renderPanel);
  const draft = last
    ? JSON.stringify(last.draft, null, 2)
    : 'Send a message from either side.';
  const receipt = last
    ? JSON.stringify(last.receipt, null, 2)
    : 'The server assigns the ID and time.';

  return (
    <div className={roles.length === 1 ? 'single' : ''}>
      <header className="bar">
        <h1>
          <svg width="35" height="35" viewBox="0 0 36 36" aria-hidden="true">
            <rect width="36" height="36" fill="#087666" rx="11" />
            <path
              d="M8 11a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-8l-7 5v-6a3 3 0 0 1-2-2z"
              fill="#fff"
            />
            <path
              d="M13 14h10m-10 5h6"
              stroke="#087666"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          Reglyph Chats
        </h1>
        {roles.length === 1 ? (
          <a href="/">Both views</a>
        ) : (
          <strong>TanStack Query + WebSocket</strong>
        )}
      </header>
      <div className="order">
        <h2>Order #4821</h2>
        <span>Store pickup</span>
      </div>
      <div className="panels">{panels}</div>
      <p>
        <a href="/quick" target="_blank" rel="noreferrer">
          Try the README example over HTTP ↗
        </a>
      </p>
      <section className="exchange">
        <div>
          <h3>onSend {last && <span>· {last.role}</span>}</h3>
          <pre>{draft}</pre>
        </div>
        <div>
          <h3>Server acknowledgement</h3>
          <pre>{receipt}</pre>
        </div>
      </section>
    </div>
  );
}

createRoot(document.querySelector('main')!).render(
  <QueryClientProvider client={client}>
    <App />
  </QueryClientProvider>,
);
