import type { ChatTheme } from '../../components/index.js';
import type { widgetLabels } from '../constants/labels.js';
import type { SupportAdapter } from '../../types/transport.js';

export type * from '../../types/transport.js';

export type WidgetLabels = typeof widgetLabels;

export interface WidgetAppearance {
  theme?: ChatTheme;
  locale?: string;
  /** Plain text. Use {count}, {author} and {size} in the corresponding templates. */
  labels?: Partial<WidgetLabels>;
}

export type WidgetOptions = WidgetAppearance & {
  widgetId: string;
} & (
    | { api: string; adapter?: never }
    | { adapter: SupportAdapter; api?: never }
  );

export interface WidgetHandle {
  open(): void;
  close(): void;
  /** Merge appearance settings. Destroy the instance before changing users. */
  update(options: WidgetAppearance): void;
  destroy(): void;
}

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
