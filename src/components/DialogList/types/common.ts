import type * as React from 'react';
import type { ChatScrollbarProps } from '../../ChatScrollbar/index.js';
import type { DialogCardProps, DialogSummary } from '../../DialogCard/index.js';

export interface DialogCardRenderProps {
  item: DialogSummary;
  active: boolean;
  onSelect: () => void;
  cardProps: DialogCardProps;
  defaultNode: React.ReactElement;
}

export interface DialogListLabels {
  empty: string;
  noMatches: string;
  loading: string;
  retry: string;
}

export interface DialogListProps
  extends
    Omit<
      React.HTMLAttributes<HTMLUListElement>,
      'children' | 'dangerouslySetInnerHTML' | 'onSelect' | 'style'
    >,
    Pick<ChatScrollbarProps, 'withScrollbar' | 'style'> {
  items: readonly DialogSummary[];
  activeId?: string;
  onSelect: (id: string) => void;
  /** Filtering belongs to the host. This only changes the empty state. */
  filtered?: boolean;
  loading?: boolean;
  error?: React.ReactNode;
  onRetry?: () => void;
  labels?: Partial<DialogListLabels>;
  formatTime?: DialogCardProps['formatTime'];
  formatUnread?: DialogCardProps['formatUnread'];
  renderCard?: (props: DialogCardRenderProps) => React.ReactNode;
  renderState?: (props: {
    state: 'empty' | 'noMatches' | 'loading' | 'error';
    defaultNode: React.ReactNode;
  }) => React.ReactNode;
}
