import type { ReactNode } from 'react';
import { chatAccents, type ChatAccent, type ChatTheme } from '@reglyph/chats';
import { Icon } from './Icon';

export interface Appearance {
  theme: ChatTheme;
  accent: ChatAccent;
  radius: number;
  timestamps: boolean;
  receipts: boolean;
}

interface ToolbarProps {
  appearance: Appearance;
  onChange: (next: Appearance) => void;
  onReset: () => void;
  children?: ReactNode;
}

export function Toolbar({
  appearance,
  onChange,
  onReset,
  children,
}: ToolbarProps) {
  const { theme, accent, radius, timestamps, receipts } = appearance;
  return (
    <div className="inspector">
      <div className="inspector-head">
        <h2>
          <Icon name="sliders" size={19} />
          Customize
        </h2>
        <button type="button" className="reset" onClick={onReset}>
          <Icon name="reset" size={14} /> Reset
        </button>
      </div>
      <div className="controls">
        <div role="group" aria-label="Theme">
          <span className="caption">Theme</span>
          <div className="themes">
            {(['light', 'dark'] as const).map((mode) => (
              <button
                type="button"
                key={mode}
                aria-pressed={mode === theme}
                onClick={() => onChange({ ...appearance, theme: mode })}
              >
                <Icon name={mode === 'light' ? 'sun' : 'moon'} />
                {mode === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Accent color">
          <span className="caption">Accent color</span>
          <div className="palette">
            {chatAccents.map((color) => {
              const label = color[0].toUpperCase() + color.slice(1);
              return (
                <button
                  type="button"
                  data-rg-accent={color}
                  key={color}
                  aria-label={label}
                  title={label}
                  aria-pressed={accent === color}
                  onClick={() => onChange({ ...appearance, accent: color })}
                >
                  {accent === color && <Icon name="check" />}
                </button>
              );
            })}
          </div>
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
            style={{ backgroundSize: `${(radius / 24) * 100}% 100%` }}
            onChange={(event) =>
              onChange({ ...appearance, radius: event.target.valueAsNumber })
            }
          />
        </label>
        <div className="switches">
          <label>
            Timestamps
            <input
              type="checkbox"
              role="switch"
              checked={timestamps}
              onChange={() =>
                onChange({ ...appearance, timestamps: !timestamps })
              }
            />
          </label>
          <label>
            Read receipts
            <input
              type="checkbox"
              role="switch"
              checked={receipts}
              onChange={() => onChange({ ...appearance, receipts: !receipts })}
            />
          </label>
          {children}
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
