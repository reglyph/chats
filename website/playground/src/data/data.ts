import type { ChatMessage } from '@reglyph/chats';
import cat from '../assets/cat.svg?url';
import support from '../assets/support.svg?url';

const now = Date.now();
const midnight = new Date(now).setHours(0, 0, 0, 0);

function row(
  id: string,
  type: ChatMessage['type'],
  text: string,
  minutesAgo: number,
): ChatMessage {
  const timestamp = Math.max(midnight, now - minutesAgo * 60_000);
  return { id, type, text, createdAt: new Date(timestamp).toISOString() };
}

export const personal = {
  heading: 'Alex Morgan',
  avatar: cat,
  history: [
    row('hello', 'incoming', 'Still up for skating tonight?', 6),
    row('reply', 'outgoing', 'Yes! What time?', 4),
    row('time', 'incoming', 'Meet me at the main entrance at seven?', 3),
    row('agree', 'outgoing', 'Sounds good. I’ll bring hot chocolate.', 2),
    row('end', 'incoming', 'I’ll bring cookies 🍪', 1),
  ],
};

export const shop = {
  heading: 'Mia Chen',
  avatar: support,
  history: [
    row('hello', 'incoming', 'Hey! How can I help?', 14),
    row('question', 'outgoing', 'When will my order arrive?', 13),
    row('order', 'outgoing', 'Order #2481', 13),
    row(
      'answer',
      'incoming',
      'It’s out for delivery! Expect it between 4 and 6 pm today.',
      11,
    ),
    row('desk', 'outgoing', 'Could you leave it at the front desk?', 9),
    row('note', 'incoming', 'Of course. I’ve added a note for the driver.', 7),
  ],
};
