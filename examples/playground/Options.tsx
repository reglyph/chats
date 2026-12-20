import { useState } from 'react';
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
  const [anchor, setAnchor] = useState<HTMLButtonElement>();
  return (
    <>
      <button
        type="button"
        className="options"
        aria-label="Send settings"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={(event) => setAnchor(anchor ? undefined : event.currentTarget)}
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
          dismiss={() => setAnchor(undefined)}
          aria-label="Send settings"
        >
          <h2>Send settings</h2>
          <label>
            <input
              type="checkbox"
              checked={disabled}
              onChange={(event) => onDisabledChange(event.target.checked)}
            />
            Disable input
          </label>
          <label>
            <input
              type="checkbox"
              checked={rejectNext}
              onChange={(event) => onRejectChange(event.target.checked)}
            />
            Reject next message
          </label>
          <button
            type="button"
            onClick={() => {
              setAnchor(undefined);
              anchor.focus();
            }}
          >
            Done
          </button>
        </ChatPopup>
      )}
    </>
  );
}
