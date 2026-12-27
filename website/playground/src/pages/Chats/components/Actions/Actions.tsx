import { usePopup } from '../../../../hooks/usePopup';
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
  const { anchor, toggle, dismiss, close } = usePopup({ preventScroll: true });

  function togglePin() {
    update({ pinned: !person.pinned });
    close();
  }

  function toggleMute() {
    update({ muted: !person.muted });
    close();
  }

  return (
    <>
      <button
        className="thread-options"
        type="button"
        aria-label="Conversation actions"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={toggle}
      >
        <Icon name="more" size={20} />
      </button>
      {anchor && (
        <ChatPopup
          anchor={anchor}
          dismiss={dismiss}
          aria-label="Conversation actions"
          className="thread-menu"
        >
          <button type="button" onClick={togglePin}>
            <Icon name="pin" />
            {person.pinned ? 'Unpin chat' : 'Pin chat'}
          </button>
          <button type="button" onClick={toggleMute}>
            <Icon name="mute" />
            {person.muted ? 'Unmute chat' : 'Mute chat'}
          </button>
        </ChatPopup>
      )}
    </>
  );
}
