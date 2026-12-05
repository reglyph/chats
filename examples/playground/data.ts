import type { ChatMessage } from '@reglyph/chats';
import cat from './cat.svg';
import support from './support.svg';

export const accents = [
  { name: 'Синий', light: '#3755cf', dark: '#a9bbff' },
  { name: 'Фиолетовый', light: '#6648c8', dark: '#baabff' },
  { name: 'Розовый', light: '#c03255', dark: '#ffa5bd' },
];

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
  heading: 'Юля Смирнова',
  subtitle: 'В сети',
  avatar: cat,
  history: [
    row('date', 'system', 'Сегодня', 15),
    row('hello', 'incoming', 'Привет! Идём сегодня на каток? ⛸️', 6),
    row('reply', 'outgoing', 'Да! Во сколько встречаемся?', 4),
    row(
      'time',
      'incoming',
      'Давай в семь у главного входа. Успеешь после работы?',
      3,
    ),
    row('agree', 'outgoing', 'Успею. Захвачу термос с чаем!', 2),
    row('end', 'incoming', 'А я возьму печенье 🍪', 1),
  ],
};

export const shop = {
  heading: 'Анна из поддержки',
  subtitle: 'В сети',
  avatar: support,
  history: [
    row('date', 'system', 'Сегодня', 15),
    row('hello', 'incoming', 'Добрый день! Чем могу помочь?', 14),
    row('question', 'outgoing', 'Подскажите, когда привезут заказ?', 13),
    row('order', 'outgoing', 'Заказ № 2481', 13),
    row(
      'answer',
      'incoming',
      'Заказ уже у курьера. Он будет у вас сегодня с 16 до 18 часов.',
      11,
    ),
  ],
};
