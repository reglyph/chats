import { useState } from 'react';
import { Avatar, type ChatTheme, type SendPayload } from '@reglyph/chats';
import { Conversation } from './Conversation';
import { OrderCard } from './OrderCard';
import { Toolbar } from './Toolbar';
import { accents, personal, shop } from './data';
import { Options } from './Options';

const clock = new Intl.DateTimeFormat('ru-RU', {
  hour: '2-digit',
  minute: '2-digit',
});

function Receipt({ local }: { local: boolean }) {
  return (
    <svg
      role="img"
      aria-label={local ? 'Сохранено локально' : 'Прочитано'}
      width="16"
      height="14"
      viewBox="0 0 18 14"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m1 8 3 3 7-8" />
      {!local && <path d="m7 9 2 2 8-8" />}
    </svg>
  );
}

export function Demo({ support = false }: { support?: boolean }) {
  const { heading, subtitle, avatar, history } = support ? shop : personal;
  const [theme, setTheme] = useState<ChatTheme>(support ? 'dark' : 'light');
  const [accent, setAccent] = useState(support ? 1 : 0);
  const [messages, setMessages] = useState(history);
  const [disabled, setDisabled] = useState(false);
  const [rejectNext, setRejectNext] = useState(false);
  const title = support ? 'Поддержка' : 'Личный чат';

  function commit({ text }: SendPayload) {
    if (rejectNext) {
      setRejectNext(false);
      return false;
    }
    const createdAt = new Date().toISOString();
    setMessages((rows) => [
      ...rows,
      { id: `local-${rows.length}`, type: 'outgoing', createdAt, text },
    ]);
    return true;
  }

  return (
    <section className="demo" aria-label={title}>
      <Toolbar
        title={title}
        theme={theme}
        onThemeChange={setTheme}
        accent={accent}
        onAccentChange={setAccent}
      />
      <Conversation
        aria-label={heading}
        theme={theme}
        className="panel"
        style={{ '--rg-accent': accents[accent][theme] }}
        header={{
          heading,
          subtitle: <span className="online">{subtitle}</span>,
          avatar: <Avatar decorative src={avatar} name={heading} />,
          actions: (
            <Options
              disabled={disabled}
              onDisabledChange={setDisabled}
              rejectNext={rejectNext}
              onRejectChange={setRejectNext}
            />
          ),
        }}
        feed={{
          messages,
          formatTime: (iso) => clock.format(new Date(iso)),
          renderBody: ({ message, defaultNode }) =>
            message.id === 'order' ? <OrderCard /> : defaultNode,
          renderMeta: ({ message, defaultNode }) =>
            message.type === 'outgoing' ? (
              <>
                {defaultNode}
                <Receipt local={message.id.startsWith('local-')} />
              </>
            ) : (
              defaultNode
            ),
        }}
        renderSendButton={
          support
            ? ({ buttonProps }) => (
                <button {...buttonProps}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    fill="none"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 20V4m-7 7 7-7 7 7" />
                  </svg>
                </button>
              )
            : undefined
        }
        disabled={disabled}
        commit={commit}
      />
    </section>
  );
}
