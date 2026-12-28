import { useLayoutEffect, useRef, useState } from 'react';
import type { MessageAnchor } from '../../../index.js';
import type { ChatClient, Conversation } from '../../../client/index.js';
import type { WidgetLabels } from '../../types/common.js';
import { useReadReceipts } from '../../hooks/useReadReceipts.js';
import { DraftBusy } from './DraftBusy.js';
import { focusPanel } from './focus.js';
import { ThreadComposer } from './ThreadComposer.js';
import { ThreadHistory } from './ThreadHistory.js';
import { ThreadNotices } from './ThreadNotices.js';

interface ThreadProps {
  client: ChatClient;
  state: Conversation;
  labels: Required<WidgetLabels>;
  uploads: boolean;
  connected: boolean;
  anchors: Map<string, MessageAnchor>;
}

export function Thread({
  client,
  state,
  labels,
  uploads,
  connected,
  anchors,
}: ThreadProps) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const viewer = client.viewerId;
  const busy = !!(state.draft || state.replyTo || state.attachments?.length);

  useReadReceipts(client, state, list, atEnd, connected);

  useLayoutEffect(() => {
    // Expiry removes this keyed thread. Check focus before the browser
    // drops it on body, leaving the host page and header controls alone.
    const chat = (editor.current ?? list.current)?.closest<HTMLElement>(
      '[data-rg-chat]',
    );

    return () => {
      if (
        client.getSnapshot().error?.scope === 'session' &&
        chat?.matches(':focus-within') &&
        !chat.querySelector('[part="header"]:focus-within')
      )
        focusPanel(chat);
    };
  }, [client]);

  return (
    <>
      <DraftBusy.Provider value={busy}>
        <ThreadHistory
          client={client}
          viewer={viewer}
          labels={labels}
          list={list}
          editor={editor}
          connected={connected}
          anchors={anchors}
          onAtEndChange={setAtEnd}
          dialogId={state.dialogId}
          rows={state.rows}
          unreadCount={state.unreadCount}
          loading={state.loading}
          error={state.error}
          hasOlder={state.hasOlder}
          loadingOlder={state.loadingOlder}
          olderError={state.olderError}
          checking={state.checking}
          checkError={state.checkError}
        />
      </DraftBusy.Provider>
      <ThreadNotices
        client={client}
        labels={labels}
        list={list}
        atEnd={atEnd}
        checking={state.checking}
        checkError={state.checkError}
        updateError={state.updateError}
        readError={state.readError}
      />
      <ThreadComposer
        client={client}
        editor={editor}
        labels={labels}
        viewer={viewer}
        draft={state.draft}
        replyTo={state.replyTo}
        attachments={state.attachments}
        filePolicy={uploads ? state.filePolicy : undefined}
        disabled={state.loading || !!state.error}
      />
    </>
  );
}
