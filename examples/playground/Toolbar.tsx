import type { ChatTheme } from '@reglyph/chats';
import { accents } from './data';

interface ToolbarProps {
  title: string;
  theme: ChatTheme;
  onThemeChange: (theme: ChatTheme) => void;
  accent: number;
  onAccentChange: (index: number) => void;
}

export function Toolbar({
  title,
  theme,
  onThemeChange,
  accent,
  onAccentChange,
}: ToolbarProps) {
  return (
    <div className="toolbar">
      <h2>{title}</h2>
      <div className="palette" role="group" aria-label="Акцент">
        {accents.map((color, index) => (
          <button
            type="button"
            key={color.name}
            style={{ color: color.light }}
            aria-label={color.name}
            title={color.name}
            aria-pressed={accent === index}
            onClick={() => onAccentChange(index)}
          />
        ))}
      </div>
      <button
        type="button"
        className="theme"
        title="Переключить тему"
        aria-label="Тёмная тема"
        aria-pressed={theme === 'dark'}
        onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {theme === 'dark' ? (
            <path d="M21 13a9 9 0 1 1-10-10 7.5 7.5 0 0 0 10 10Z" />
          ) : (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
