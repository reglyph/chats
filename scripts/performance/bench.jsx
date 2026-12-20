import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import {
  ChatContainer,
  ChatInput,
  MessageList,
  DialogList,
  ChatSidebar,
  Search,
} from '../../dist/chats.js';
const host = document.querySelector('main');
const root = createRoot(host);
const noop = () => {};
const settle = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
function render(content) {
  flushSync(() => root.render(content));
  return host.offsetHeight;
}
const row = (i) => ({
  id: 'm' + i,
  text: 'Sample text for message ' + i,
  createdAt: new Date(Date.UTC(2026, 1, 1, 8) + i * 10000).toISOString(),
  ...(i % 2 ? { type: 'outgoing', delivery: 'sent' } : { type: 'incoming' }),
});

// Keep the draft in the parent and use an inline renderer to exercise a host
// that rerenders the conversation on every edit. Two of every three edits
// coincide with a server arrival.
function TypingTrial({ virtualize }) {
  const [text, setText] = React.useState('');
  const [messages, setMessages] = React.useState(() =>
    Array.from({ length: 500 }, (_, i) => row(i)),
  );
  return (
    <ChatContainer style={{ width: 480, height: 560 }}>
      <MessageList
        virtualize={virtualize}
        messages={messages}
        renderBody={({ defaultNode }) => defaultNode}
      />
      <ChatInput
        value={text}
        onValueChange={(value) => {
          setText(value);
          if (value.length % 3 !== 0) {
            setMessages((rows) => [
              ...rows,
              { ...row(rows.length), type: 'incoming', delivery: undefined },
            ]);
          }
        }}
        onSend={noop}
      />
    </ChatContainer>
  );
}

globalThis.startTyping = async (virtualize) => {
  render(null);
  render(<TypingTrial virtualize={virtualize} />);
  await settle();
};

globalThis.measure = async function (n, iterations, kind) {
  const values = {};
  let calls = 0;
  const counts = {};
  function record(label, f) {
    calls = 0;
    const start = performance.now();
    f();
    const ms = performance.now() - start;
    (values[label] ??= []).push(Math.round(ms * 100) / 100);
    counts[label] = calls;
  }
  const body = ({ defaultNode }) => {
    calls++;
    return defaultNode;
  };
  const items = Array.from({ length: n }, (_, i) => ({
    id: String(i),
    title: 'Person ' + i,
    unreadCount: i % 5,
    updatedAt: row(i).createdAt,
    preview: 'Last conversation update',
  }));
  const card = ({ defaultNode }) => {
    calls++;
    return defaultNode;
  };
  const inbox = (activeId, value) =>
    render(
      <ChatContainer style={{ width: 370, height: 560 }}>
        <ChatSidebar style={{ height: 560 }}>
          <Search value={value} onValueChange={noop} />
          <DialogList
            items={items}
            activeId={activeId}
            renderCard={card}
            onSelect={noop}
          />
        </ChatSidebar>
      </ChatContainer>,
    );
  const rows = Array.from({ length: n }, (_, i) => row(i));
  const plus = [...rows, row(n)];
  const seen = rows.slice();
  seen[n - 1] = { ...seen[n - 1], delivery: 'seen' };
  const chat = (messages, value, renderBody = body) =>
    render(
      <ChatContainer style={{ width: 480, height: 560 }}>
        <MessageList
          {...(kind === 'virtual' ? { virtualize: true } : {})}
          messages={messages}
          renderBody={renderBody}
        />
        <ChatInput value={value} onValueChange={noop} onSend={noop} />
      </ChatContainer>,
    );
  let elements = 0;
  for (let i = 0; i < iterations; i++) {
    render(null);
    await settle();
    if (kind === 'inbox') {
      record('mount', () => inbox('0', 'a'));
      await settle();
      elements = host.querySelectorAll('*').length;
      record('sameItems', () => inbox('0', 'ab'));
      record('select', () => inbox('1', 'ab'));
      continue;
    }
    record('mount', () => chat(rows, 'a'));
    await settle();
    elements = host.querySelectorAll('*').length;
    record('draftStable', () => chat(rows, 'ab'));
    record('draftInline', () => chat(rows, 'abc', (props) => body(props)));
    chat(rows, 'abc');
    await settle();
    record('receipt', () => chat(seen, 'abc'));
    chat(rows, 'abc');
    await settle();
    record('append', () => chat(plus, 'abc'));
    chat(rows, 'abc');
    await settle();
    const log = host.querySelector('[role=log]');
    const max = log.scrollHeight - log.clientHeight;
    log.scrollTop = max - 300;
    const scroll = new Event('scroll');
    record('scroll', () => log.dispatchEvent(scroll));
    if (i === iterations - 1) {
      let reads = 0;
      const original = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function () {
        if (this.hasAttribute('data-message-id')) reads++;
        return original.call(this);
      };
      try {
        log.dispatchEvent(new Event('scroll'));
      } finally {
        Element.prototype.getBoundingClientRect = original;
      }
      counts.rowBounds = reads;
    }
  }
  render(null);
  return {
    elements,
    counts,
    median: Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, median(v)]),
    ),
    values,
  };
};
