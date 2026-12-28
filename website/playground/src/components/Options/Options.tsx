import type { ChangeEvent } from 'react';
import { usePopup } from '../../hooks/usePopup';
import { ChatPopup } from '@reglyph/chats';

interface OptionsProps {
  disabled: boolean;
  onDisabledChange: (disabled: boolean) => void;
  rejectNext: boolean;
  onRejectChange: (reject: boolean) => void;
}

export function Options({
  disabled,
  onDisabledChange,
  rejectNext,
  onRejectChange,
}: OptionsProps) {
  const { anchor, toggle, dismiss, close } = usePopup();

  function changeDisabled(event: ChangeEvent<HTMLInputElement>) {
    onDisabledChange(event.currentTarget.checked);
  }

  function changeRejection(event: ChangeEvent<HTMLInputElement>) {
    onRejectChange(event.currentTarget.checked);
  }

  return (
    <>
      <button
        type="button"
        className="options"
        aria-label="Send settings"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={toggle}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="3" cy="9" r="1.5" />
          <circle cx="9" cy="9" r="1.5" />
          <circle cx="15" cy="9" r="1.5" />
        </svg>
      </button>
      {anchor && (
        <ChatPopup
          className="settings"
          anchor={anchor}
          dismiss={dismiss}
          aria-label="Send settings"
        >
          <h2>Send settings</h2>
          <label>
            <input
              type="checkbox"
              checked={disabled}
              onChange={changeDisabled}
            />
            Disable input
          </label>
          <label>
            <input
              type="checkbox"
              checked={rejectNext}
              onChange={changeRejection}
            />
            Reject next message
          </label>
          <button type="button" onClick={close}>
            Done
          </button>
        </ChatPopup>
      )}
    </>
  );
}
