import { useState } from 'react';
import type {
  ChatMessage,
  MessageRenderProps,
  SendButtonRenderProps,
  SendPayload,
} from '@reglyph/chats';
import { Conversation } from '../Conversation/Conversation';
import { OrderCard } from '../OrderCard/OrderCard';
import type { Appearance } from '../Toolbar/Toolbar';
import { useLocalMessage } from '../../data/localMessage';
import { personal, shop } from '../../data/data';
import { Options } from '../Options/Options';
import { useExample } from '../../features/editor/hooks/useExample';
import { Workspace } from '../Workspace/Workspace';

function Receipt({ local }: { local: boolean }) {
  return (
    <svg
      role="img"
      aria-label={local ? 'Saved locally' : 'Read'}
      width="16"
      height="14"
      viewBox="0 0 18 14"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m1 8 3 3 7-8" />
      {!local && <path d="m7 9 2 2 8-8" />}
    </svg>
  );
}

export function Demo({
  support = false,
  hidden,
  onComparePanel,
}: {
  support?: boolean;
  hidden: boolean;
  onComparePanel?: (codeFirst: boolean) => void;
}) {
  const { heading, avatar, history } = support ? shop : personal;
  const defaults: Appearance = {
    theme: support ? 'dark' : 'light',
    accent: support ? 'red' : 'blue',
    radius: 8,
    timestamps: true,
    receipts: true,
  };
  const [appearance, setAppearance] = useState(defaults);
  const { theme, accent, radius, timestamps, receipts } = appearance;
  const { renderChat, messages, files, apply } = useExample(
    heading,
    support,
    history,
  );
  const { rows, commit, rejectNext, setRejectNext } = useDemoMessages(
    messages,
    heading,
  );
  const [disabled, setDisabled] = useState(false);
  const title = support ? 'Support' : 'Direct chat';
  const sendButton = support ? renderSendButton : undefined;

  function resetAppearance() {
    setAppearance(defaults);
  }

  function renderBody({ message, defaultNode }: MessageRenderProps) {
    if (!support || message.id !== 'order') return defaultNode;
    return <OrderCard label={message.text} />;
  }

  function renderMeta({ message, defaultNode }: MessageRenderProps) {
    const showReceipt = receipts && message.type === 'outgoing';
    if (!showReceipt) return timestamps ? defaultNode : null;
    const local = message.id.startsWith('local-');

    return (
      <>
        {timestamps && defaultNode}
        <Receipt local={local} />
      </>
    );
  }

  return (
    <Workspace
      title={title}
      hidden={hidden}
      onComparePanel={onComparePanel}
      files={files}
      apply={apply}
      appearance={appearance}
      onChange={setAppearance}
      onReset={resetAppearance}
    >
      <div className="canvas">
        <Conversation
          renderChat={renderChat}
          theme={theme}
          accent={accent}
          radius={`${radius}px`}
          avatar={avatar}
          settings={
            <Options
              disabled={disabled}
              onDisabledChange={setDisabled}
              rejectNext={rejectNext}
              onRejectChange={setRejectNext}
            />
          }
          messages={rows}
          renderBody={renderBody}
          renderMeta={renderMeta}
          renderSendButton={sendButton}
          disabled={disabled}
          commit={commit}
        />
      </div>
    </Workspace>
  );
}

function useDemoMessages(history: readonly ChatMessage[], heading: string) {
  const createMessage = useLocalMessage();
  const [sent, setSent] = useState<ChatMessage[]>([]);
  const [rejectNext, setRejectNext] = useState(false);
  const rows = [...history, ...sent];

  function commit(payload: SendPayload) {
    if (rejectNext) {
      setRejectNext(false);
      return false;
    }

    const message = createMessage(payload, rows, heading);
    setSent((current) => [...current, message]);
    return true;
  }

  return { rows, commit, rejectNext, setRejectNext };
}

function renderSendButton({ buttonProps }: SendButtonRenderProps) {
  return (
    <button {...buttonProps}>
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        stroke="currentColor"
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 20V4m-7 7 7-7 7 7" />
      </svg>
    </button>
  );
}
