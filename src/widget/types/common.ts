import type { ChatTheme } from '../../components/index.js';
import type { widgetLabels } from '../constants/labels.js';
import type { SupportAdapter } from '../../types/transport.js';

export type * from '../../types/transport.js';

// Existing complete translations can adopt these actions incrementally.
type NewActions = 'loadFile' | 'editMessage' | 'duplicateFile';
export type WidgetLabels = Omit<typeof widgetLabels, NewActions> &
  Partial<Pick<typeof widgetLabels, NewActions>>;

/** Display options that can change without reopening the support session. */
export interface WidgetAppearance {
  theme?: ChatTheme;
  locale?: string;
  /** Plain text. Use {count}, {author} and {size} in the corresponding templates. */
  labels?: Partial<WidgetLabels>;
}

/** Mount one widget with either an HTTP base URL or your own adapter. */
export type WidgetOptions = WidgetAppearance & {
  /** Identifies this instance for window.ReglyphChats.get(widgetId). */
  widgetId: string;
} & (
    | { api: string; adapter?: never }
    | { adapter: SupportAdapter; api?: never }
  );

/** Controls one mounted widget. Closing the panel preserves its session. */
export interface WidgetHandle {
  open(): void;
  close(): void;
  /** Merge appearance settings. Destroy the instance before changing users. */
  update(options: WidgetAppearance): void;
  /** Release the instance before mounting another user or backend with the same ID. */
  destroy(): void;
}

/** The browser global installed by the standalone script. */
export interface ReglyphChats {
  readonly version: string;
  get(widgetId: string): WidgetHandle | undefined;
  mount(options: WidgetOptions): WidgetHandle;
}

declare global {
  interface Window {
    /** Available after loading the classic widget.js script. */
    ReglyphChats?: ReglyphChats;
  }
}
