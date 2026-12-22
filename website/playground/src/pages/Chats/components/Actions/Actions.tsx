import { useState } from 'react';
import { ChatPopup } from '@reglyph/chats';
import { Icon } from '../../../../components/Icon/Icon';
import { type Contact } from '../../data/chatsData';

export function Actions({
  person,
  update,
}: {
  person: Contact;
  update: (patch: Partial<Contact>) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement>();
  const apply = (patch: Partial<Contact>) => {
    update(patch);
    setAnchor(undefined);
    anchor?.focus({ preventScroll: true });
  };
  return (
    <>
      <button
        className="thread-options"
        type="button"
        aria-label="Conversation actions"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={(event) => setAnchor(anchor ? undefined : event.currentTarget)}
      >
        <Icon name="more" size={20} />
      </button>
      {anchor && (
        <ChatPopup
          anchor={anchor}
          dismiss={() => setAnchor(undefined)}
          aria-label="Conversation actions"
          className="thread-menu"
        >
          <button
            type="button"
            onClick={() => apply({ pinned: !person.pinned })}
          >
            <Icon name="pin" />
            {person.pinned ? 'Unpin chat' : 'Pin chat'}
          </button>
          <button type="button" onClick={() => apply({ muted: !person.muted })}>
            <Icon name="mute" />
            {person.muted ? 'Unmute chat' : 'Mute chat'}
          </button>
        </ChatPopup>
      )}
    </>
  );
}
