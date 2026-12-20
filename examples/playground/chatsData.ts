import type { ChatMessage, DialogSummary } from '@reglyph/chats';

export type Entry = ChatMessage & {
  forwarded?: { name: string; lines: string[] }[];
};

export interface Contact extends DialogSummary {
  name: string;
  photo?: number;
  pinned?: boolean;
  muted?: boolean;
  messages: Entry[];
}

const contacts = [
  [
    'Danila Ponyatov',
    'Danila P.',
    'For sure, dude. Have you seen the look on your face?',
    0,
  ],
  [
    'Kostya Dubov',
    'Kostya D.',
    'Why do people invent words if they already exist?',
    1,
  ],
  ['Yulia Satira', 'Yulia S.', 'I finally finished the project!', 2],
  [
    'Timur Levin',
    'Timur L.',
    'He literally signed my shirt, can you imagine?',
    3,
  ],
  ['Kristina Smirnova', 'Kristina S.', 'Hi, did you see the new photos?', 4],
  ['Sasha Romanov', 'Sasha R.', 'Where have you been?', 5],
  ['Sonya Kuzina', 'Sonya K.', 'I’m coming, I’m coming!', 6],
  [
    'Nikita Sokolov',
    'Nikita S.',
    'Hey, could you get back to me when you can?',
  ],
  ['Anna Volkova', 'Anna V.', 'Saturday works for me.', 7],
  ['Max Orlov', 'Max O.', 'I sent the tickets.', 8],
  ['Kate Wilson', 'Kate W.', 'Back at the studio tomorrow.'],
  ['Alex Morgan', 'Alex M.', 'See you soon!'],
] as const;

export function conversations(): Contact[] {
  const now = new Date();
  const earlier = (minutes: number) =>
    new Date(+now - minutes * 60000).toISOString();
  const today = (minutes: number) =>
    new Date(
      Math.max(
        +now - minutes * 60000,
        +new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      ),
    ).toISOString();
  return contacts.map(([name, title, preview, photo], index) => {
    const id = String(index);
    const updatedAt =
      index < 5 ? today(1 + index * 36) : earlier((index - 4) * 1440);
    const messages: Entry[] =
      index === 0
        ? []
        : [
            {
              id: 'older',
              type: 'incoming',
              text: 'Do you have plans for the weekend?',
              createdAt: earlier((index + 3) * 1440),
            },
            {
              id: 'yesterday',
              type: 'outgoing',
              text: 'Let’s talk about it tomorrow.',
              createdAt: earlier(Math.max(1, index - 3) * 1440),
            },
          ];
    if (index === 0) {
      messages.push(
        { id: 'hey', type: 'incoming', text: 'Hey', createdAt: today(8) },
        {
          id: 'share',
          type: 'incoming',
          text: 'Forwarded messages',
          createdAt: today(7),
          forwarded: [
            {
              name: 'Danila Ponyatov',
              lines: ['Hey!! Want to go skating with me today?'],
            },
            {
              name: 'Yulia Satira',
              lines: [
                'Hey… Sorry, I’m completely swamped with studies. If I don’t turn in the project by tonight, I can kiss my exam goodbye.',
                'How about next weekend?',
              ],
            },
          ],
        },
        {
          id: 'ask',
          type: 'incoming',
          text: 'So, do you think she just blew me off?',
          createdAt: today(6),
        },
        {
          id: 'answer',
          type: 'outgoing',
          text: preview,
          createdAt: updatedAt,
          delivery: 'seen',
        },
      );
    } else {
      messages.push({
        id: 'latest',
        text: preview,
        createdAt: updatedAt,
        ...(index === 6
          ? { type: 'outgoing', delivery: 'seen' }
          : { type: 'incoming' }),
      });
    }
    return {
      id,
      title,
      name,
      photo,
      messages,
      updatedAt,
      preview,
      status: index === 0 || index === 2 ? 'online' : 'offline',
      pinned: !index,
      muted: index === 5,
      unreadCount: index === 4 ? 2 : index === 5 ? 5 : 0,
    };
  });
}
