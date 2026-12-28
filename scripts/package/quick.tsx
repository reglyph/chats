import { createRoot } from 'react-dom/client';
import { Chat } from './Chat.js';
import { LocalChat } from './LocalChat.js';
import { SupportInput } from './SupportInput.js';
import Landscape from './previews/Image.js';
import History from './previews/MessageList.js';

function focusField(field: HTMLTextAreaElement | null) {
  field?.focus();
}

function acceptDraft() {
  return true;
}

export function Example() {
  const example = new URLSearchParams(location.search).get('example');

  if (example === 'local') return <LocalChat />;
  if (example === 'wrapper')
    return <SupportInput ref={focusField} onSend={acceptDraft} />;
  if (example === 'media')
    return (
      <>
        <Landscape />
        <History variant="attachment" />
      </>
    );

  return <Chat />;
}

createRoot(document.getElementById('root')!).render(<Example />);
