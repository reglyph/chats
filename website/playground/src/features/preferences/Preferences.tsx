import type { ChangeEvent } from 'react';
import { usePopup } from '../../hooks/usePopup';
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

function renderZone(zone: string) {
  const name = zone.replace(/_/g, ' ');
  return (
    <option key={zone} value={zone}>
      {name}
    </option>
  );
}

const timeZones = zones.filter((zone) => zone !== 'UTC').map(renderZone);

export function Preferences({
  value,
  onChange,
}: {
  value: ChatSettings;
  onChange: (value: ChatSettings) => void;
}) {
  const { anchor, toggle, dismiss, close } = usePopup();
  const separators =
    value.dateSeparators === false
      ? 'off'
      : (value.dateSeparators ?? 'relative');
  const animation =
    value.messageAnimation === false
      ? 'off'
      : (value.messageAnimation ?? 'fade');

  function changeTimeZone(event: ChangeEvent<HTMLSelectElement>) {
    onChange({ ...value, timeZone: event.currentTarget.value });
  }

  function changeSeparators(event: ChangeEvent<HTMLSelectElement>) {
    const mode = event.currentTarget.value;
    onChange({
      ...value,
      dateSeparators: mode === 'off' ? false : (mode as DateSeparators),
    });
  }

  function changeAnimation(event: ChangeEvent<HTMLSelectElement>) {
    const mode = event.currentTarget.value;
    onChange({
      ...value,
      messageAnimation: mode === 'off' ? false : (mode as MessageAnimation),
    });
  }

  return (
    <>
      <button
        type="button"
        className="preferences-button"
        title="Chat settings · Time zone, dates and animations"
        aria-label="Chat settings"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={toggle}
      >
        <Icon name="settings" size={18} />
      </button>
      {anchor && (
        <ChatPopup
          anchor={anchor}
          dismiss={dismiss}
          aria-label="Chat settings"
          className="settings preferences"
        >
          <h2>Chat settings</h2>
          <label>
            Time zone
            <select
              value={value.timeZone ?? 'default'}
              onChange={changeTimeZone}
            >
              <option value="default">Local · {local}</option>
              <option value="UTC">UTC</option>
              {timeZones}
            </select>
          </label>
          <label>
            Day separators
            <select value={separators} onChange={changeSeparators}>
              <option value="relative">Today, yesterday and date</option>
              <option value="date">Date only</option>
              <option value="off">Off</option>
            </select>
          </label>
          <label>
            New messages
            <select value={animation} onChange={changeAnimation}>
              <option value="fade">Fade in</option>
              <option value="slide">Slide in</option>
              <option value="scale">Scale in</option>
              <option value="off">Off</option>
            </select>
          </label>
          <button type="button" onClick={close}>
            Done
          </button>
        </ChatPopup>
      )}
    </>
  );
}
