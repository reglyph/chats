import { useState, useSyncExternalStore, type ComponentType } from 'react';
import type { ChatTheme } from '@reglyph/chats';
import Attachments from '../examples/Attachments';
import Avatar from '../examples/Avatar';
import AvatarGroup from '../examples/AvatarGroup';
import ChatContainer from '../examples/ChatContainer';
import ChatHeader from '../examples/ChatHeader';
import ChatInput from '../examples/ChatInput';
import ChatScrollbar from '../examples/ChatScrollbar';
import ChatSidebar from '../examples/ChatSidebar';
import DialogCard from '../examples/DialogCard';
import DialogList from '../examples/DialogList';
import Image from '../examples/Image';
import Loader from '../examples/Loader';
import Message from '../examples/Message';
import MessageGroup from '../examples/MessageGroup';
import MessageList from '../examples/MessageList';
import Search from '../examples/Search';
import Separator from '../examples/Separator';
import Status from '../examples/Status';
import SupportWidget from '../examples/SupportWidget';
import TypingIndicator from '../examples/TypingIndicator';
import './demo.css';

function watchTheme(update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, {
    attributeFilter: ['data-theme'],
  });
  return () => observer.disconnect();
}

function preview<V extends string>(
  Example: ComponentType<{ variant: V; theme: ChatTheme }>,
  options: [V, ...V[]],
) {
  return function Preview() {
    const [variant, setVariant] = useState(options[0]);
    const [revision, reset] = useState(0);
    const dark = useSyncExternalStore(
      watchTheme,
      () => document.documentElement.dataset.theme === 'dark',
      () => false,
    );
    const theme = dark ? 'dark' : 'light';

    function resetExample() {
      setVariant(options[0]);
      reset((id) => id + 1);
    }

    function renderOption(option: V) {
      function selectOption() {
        setVariant(option);
      }

      return (
        <button
          type="button"
          key={option}
          aria-pressed={variant === option}
          onClick={selectOption}
        >
          {option}
        </button>
      );
    }

    const choices = options.map(renderOption);

    return (
      <>
        <div className="rg-example-controls">
          <div role="group" aria-label="Example variants">
            {choices}
          </div>
          <button
            type="button"
            title="Reset example"
            aria-label="Reset example"
            onClick={resetExample}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 4v6h6M3.3 10a9 9 0 1 1 2.2 8.2" />
            </svg>
          </button>
        </div>
        <div className="rg-example-canvas" data-rg-theme={theme} key={revision}>
          <Example variant={variant} theme={theme} />
        </div>
      </>
    );
  };
}

const demos = {
  Attachments: preview(Attachments, ['album', 'ready', 'uploading', 'failed']),
  Avatar: preview(Avatar, ['circle', 'rounded', 'square']),
  AvatarGroup: preview(AvatarGroup, ['team', 'overflow']),
  ChatContainer: preview(ChatContainer, ['neutral', 'light', 'dark']),
  ChatHeader: preview(ChatHeader, ['default', 'minimal', 'narrow']),
  ChatInput: preview(ChatInput, [
    'online',
    'attachments',
    'reply',
    'offline',
    'disabled',
    'custom',
  ]),
  ChatScrollbar: preview(ChatScrollbar, [
    'overlay',
    'custom track',
    'hidden',
    'short history',
  ]),
  ChatSidebar: preview(ChatSidebar, ['search', 'browse']),
  DialogCard: preview(DialogCard, ['default', 'error']),
  DialogList: preview(DialogList, ['browse', 'loading', 'empty', 'error']),
  Image: preview(Image, ['rounded', 'square', 'circle', 'inherit']),
  Loader: preview(Loader, ['skeleton', 'compact', 'custom']),
  Message: preview(Message, ['incoming', 'outgoing', 'system']),
  MessageGroup: preview(MessageGroup, ['incoming', 'outgoing', 'no avatar']),
  MessageList: preview(MessageList, [
    'history',
    'attachment',
    'loading',
    'empty',
  ]),
  Search: preview(Search, ['search', 'disabled']),
  Separator: preview(Separator, ['unread', 'date', 'narrow']),
  Status: preview(Status, ['online', 'offline', 'dnd']),
  SupportWidget: preview(SupportWidget, ['default', 'unread']),
  TypingIndicator: preview(TypingIndicator, ['typing', 'idle', 'custom']),
};

export default function ComponentDemo({ name }: { name: keyof typeof demos }) {
  const Demo = demos[name];
  return (
    <div
      className="not-content rg-example"
      data-pagefind-ignore=""
      role="group"
      aria-label={name + ' example'}
    >
      <Demo />
    </div>
  );
}
