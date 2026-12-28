import type { ChangeEvent, ReactNode } from 'react';
import { chatAccents, type ChatAccent, type ChatTheme } from '@reglyph/chats';
import { Icon } from '../Icon/Icon';

export interface Appearance {
  theme: ChatTheme;
  accent: ChatAccent;
  radius: number;
  timestamps: boolean;
  receipts: boolean;
}

export interface AppearanceControls {
  appearance: Appearance;
  onChange: (next: Appearance) => void;
  onReset: () => void;
  extraSwitches?: ReactNode;
}
interface ToolbarProps extends AppearanceControls {
  context?: string;
  onPreview: () => void;
}

export function Toolbar({
  context,
  appearance,
  onChange,
  onReset,
  extraSwitches,
  onPreview,
}: ToolbarProps) {
  const { theme, accent, radius, timestamps, receipts } = appearance;

  function renderTheme(mode: ChatTheme) {
    function chooseTheme() {
      onChange({ ...appearance, theme: mode });
    }

    return (
      <button
        type="button"
        key={mode}
        aria-pressed={mode === theme}
        onClick={chooseTheme}
      >
        <Icon name={mode === 'light' ? 'sun' : 'moon'} />
        {mode === 'light' ? 'Light' : 'Dark'}
      </button>
    );
  }

  function renderAccent(color: ChatAccent) {
    function chooseAccent() {
      onChange({ ...appearance, accent: color });
    }

    const label = color[0].toUpperCase() + color.slice(1);
    return (
      <button
        type="button"
        data-rg-accent={color}
        key={color}
        aria-label={label}
        title={label}
        aria-pressed={accent === color}
        onClick={chooseAccent}
      >
        {accent === color && <Icon name="check" />}
      </button>
    );
  }

  function changeRadius(event: ChangeEvent<HTMLInputElement>) {
    onChange({ ...appearance, radius: event.currentTarget.valueAsNumber });
  }

  function toggleTimestamps() {
    onChange({ ...appearance, timestamps: !timestamps });
  }

  function toggleReceipts() {
    onChange({ ...appearance, receipts: !receipts });
  }

  const themes = (['light', 'dark'] as const).map(renderTheme);
  const colors = chatAccents.map(renderAccent);
  const backgroundSize = `${(radius / 24) * 100}% 100%`;

  return (
    <div
      className="inspector"
      tabIndex={-1}
      role="group"
      aria-label={context ? `Customize ${context}` : 'Customize'}
    >
      <div className="inspector-head">
        <h2>
          <Icon name="sliders" size={19} />
          {context ?? 'Customize'}
        </h2>
        <button
          type="button"
          className="reset"
          onClick={onReset}
          title="Reset appearance"
        >
          <Icon name="reset" size={14} /> Reset
        </button>
        <button
          type="button"
          className="jump"
          title="Back to preview"
          aria-label="Back to preview"
          onClick={onPreview}
        >
          <Icon name="up" />
        </button>
      </div>
      <div className="controls">
        <div role="group" aria-label="Theme">
          <span className="caption">Theme</span>
          <div className="themes">{themes}</div>
        </div>
        <div role="group" aria-label="Accent color">
          <span className="caption">Accent color</span>
          <div className="palette">{colors}</div>
        </div>
        <label className="radius">
          <span className="caption">
            Bubble radius <span aria-hidden="true">{radius}px</span>
          </span>
          <input
            type="range"
            min="0"
            max="24"
            value={radius}
            aria-valuetext={`${radius} pixels`}
            style={{ backgroundSize }}
            onChange={changeRadius}
          />
        </label>
        <div className="switches">
          <label>
            Timestamps
            <input
              type="checkbox"
              role="switch"
              checked={timestamps}
              onChange={toggleTimestamps}
            />
          </label>
          <label>
            Read receipts
            <input
              type="checkbox"
              role="switch"
              checked={receipts}
              onChange={toggleReceipts}
            />
          </label>
          {extraSwitches}
        </div>
      </div>
      <a
        className="custom-link"
        href={import.meta.env.BASE_URL + 'unstyled.html'}
      >
        Custom CSS example
        <Icon name="external" />
      </a>
    </div>
  );
}
