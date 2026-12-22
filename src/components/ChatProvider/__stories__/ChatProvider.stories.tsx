import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatProvider } from '../index.js';
import { MessageTime } from '../../MessageTime/index.js';

const meta = {
  title: 'Components/ChatProvider',
  component: ChatProvider,
} satisfies Meta<typeof ChatProvider>;

export default meta;
export const NestedTimeZones: StoryObj<typeof meta> = {
  args: { locale: 'en-GB', timeZone: 'UTC' },
  render: (settings) => (
    <ChatProvider {...settings}>
      <p>
        Parent time zone <MessageTime dateTime="2026-01-02T03:04:00Z" />
      </p>
      <ChatProvider timeZone="Asia/Tokyo">
        <p>
          Tokyo <MessageTime dateTime="2026-01-02T03:04:00Z" />
        </p>
      </ChatProvider>
    </ChatProvider>
  ),
};
