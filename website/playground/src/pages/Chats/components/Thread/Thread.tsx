import type { MouseEvent } from 'react';
import { ChatContainer, ChatHeader, TypingIndicator } from '@reglyph/chats';
import { Icon } from '../../../../components/Icon/Icon';
import { Portrait } from '../Portrait/Portrait';
import { Actions } from '../Actions/Actions';
import { type ThreadProps } from '../../types/thread';
import { ThreadComposer } from '../ThreadComposer/ThreadComposer';
import { ThreadHistory } from '../ThreadHistory/ThreadHistory';

export function Thread({
  person,
  config,
  layout,
  hidden,
  autoFocus,
  back,
  update,
  send,
}: ThreadProps) {
  const firstName = person.name.split(' ')[0];
  const container = layout.thread({
    theme: config.theme,
    accent: config.accent,
    radius: config.radius + 'px',
  });
  const header = layout.header({
    heading: (
      <>
        {person.name}
        {person.muted && <Icon name="mute" />}
      </>
    ),
    portrait: config.avatars && <Portrait person={person} />,
    presence: <span data-presence={person.status}>{person.status}</span>,
    actions: <Actions person={person} update={update} />,
  });
  function goBack(event: MouseEvent<HTMLButtonElement>) {
    back(event.detail === 0);
  }

  return (
    <ChatContainer
      theme={config.theme}
      accent={config.accent}
      aria-label={person.name}
      {...container}
      className="chat-detail"
      hidden={hidden}
    >
      <ChatHeader
        {...header}
        avatar={
          <>
            <button
              type="button"
              className="chats-back"
              aria-label="Back to chats"
              onClick={goBack}
            >
              <Icon name="back" size={22} />
            </button>
            {header.avatar}
          </>
        }
      />
      <ThreadHistory
        messages={person.messages}
        config={config}
        layout={layout}
      />
      {config.typing && person.typing && (
        <TypingIndicator>
          {firstName} is typing
          <span className="typing-dots" aria-hidden="true">
            ...
          </span>
        </TypingIndicator>
      )}
      <ThreadComposer
        config={config}
        layout={layout}
        autoFocus={autoFocus}
        send={send}
      />
    </ChatContainer>
  );
}
