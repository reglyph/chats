import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  ChatContainer,
  ChatHeader,
  SupportWidget,
  type MessageAnchor,
} from '../../../index.js';
import type { ChatClient } from '../../../client/index.js';
import type { WidgetAppearance } from '../../types/common.js';
import { widgetLabels } from '../../constants/labels.js';
import { Thread } from '../Thread/Thread.js';
import { usePolling } from '../../hooks/usePolling.js';

interface Props {
  client: ChatClient;
  open: boolean;
  onOpenChange(open: boolean): void;
  uploads: boolean;
  view: Required<WidgetAppearance>;
}

export function Widget({ client, open, onOpenChange, uploads, view }: Props) {
  const state = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const connected = usePolling(client, state);
  const labels = useMemo(() => ({ ...widgetLabels, ...view.labels }), [view]);

  const [anchors] = useState(() => new Map<string, MessageAnchor>());

  useEffect(() => {
    if (state.error) anchors.clear();
  }, [anchors, state.error]);

  return (
    <SupportWidget
      lang={view.locale}
      theme={view.theme}
      open={open}
      onOpenChange={onOpenChange}
      unreadCount={state.unreadCount}
      labels={{
        ...labels,
        unread: (count) =>
          (count === 1 ? labels.unreadOne : labels.unread).replace(
            '{count}',
            String(count),
          ),
      }}
    >
      {open && (
        <ChatContainer locale={view.locale} aria-label={labels.panel}>
          <ChatHeader
            part="header"
            heading={labels.heading}
            subtitle={state.loading ? labels.connecting : undefined}
            actions={
              <button
                type="button"
                className="rg-widget-action"
                part="close"
                aria-label={labels.close}
                onClick={() => onOpenChange(false)}
              >
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <path d="m5 5 10 10M15 5 5 15" />
                </svg>
              </button>
            }
          />
          <Thread
            key={state.dialogId}
            client={client}
            state={state}
            labels={labels}
            uploads={uploads}
            connected={connected}
            anchors={anchors}
          />
        </ChatContainer>
      )}
    </SupportWidget>
  );
}
