import { useState } from 'react';
import {
  ChatPopup,
  type ChatSettings,
  type DateSeparators,
  type MessageAnimation,
} from '@reglyph/chats';
import { Icon } from '../../components/Icon/Icon';

const local = new Intl.DateTimeFormat().resolvedOptions().timeZone;
const intl = Intl as typeof Intl & {
  supportedValuesOf?: (key: 'timeZone') => string[];
};
const zones = intl.supportedValuesOf?.('timeZone') ?? [
  'America/Los_Angeles',
  'America/New_York',
  'Asia/Tokyo',
  'Europe/Berlin',
  'Europe/London',
  'Pacific/Auckland',
];

export function Preferences({
  value,
  onChange,
}: {
  value: ChatSettings;
  onChange: (value: ChatSettings) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement>();
  return (
    <>
      <button
        type="button"
        className="preferences-button"
        title="Chat settings · Time zone, dates and animations"
        aria-label="Chat settings"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={(event) => setAnchor(anchor ? undefined : event.currentTarget)}
      >
        <Icon name="settings" size={18} />
      </button>
      {anchor && (
        <ChatPopup
          anchor={anchor}
          dismiss={() => setAnchor(undefined)}
          aria-label="Chat settings"
          className="settings preferences"
        >
          <h2>Chat settings</h2>
          <label>
            Time zone
            <select
              value={value.timeZone ?? 'default'}
              onChange={(e) => onChange({ ...value, timeZone: e.target.value })}
            >
              <option value="default">Local · {local}</option>
              <option value="UTC">UTC</option>
              {zones
                .filter((zone) => zone !== 'UTC')
                .map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replace(/_/g, ' ')}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Day separators
            <select
              value={
                value.dateSeparators === false
                  ? 'off'
                  : (value.dateSeparators ?? 'relative')
              }
              onChange={(e) =>
                onChange({
                  ...value,
                  dateSeparators:
                    e.target.value === 'off'
                      ? false
                      : (e.target.value as DateSeparators),
                })
              }
            >
              <option value="relative">Today, yesterday and date</option>
              <option value="date">Date only</option>
              <option value="off">Off</option>
            </select>
          </label>
          <label>
            New messages
            <select
              value={
                value.messageAnimation === false
                  ? 'off'
                  : (value.messageAnimation ?? 'fade')
              }
              onChange={(e) =>
                onChange({
                  ...value,
                  messageAnimation:
                    e.target.value === 'off'
                      ? false
                      : (e.target.value as MessageAnimation),
                })
              }
            >
              <option value="fade">Fade in</option>
              <option value="slide">Slide in</option>
              <option value="scale">Scale in</option>
              <option value="off">Off</option>
            </select>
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
