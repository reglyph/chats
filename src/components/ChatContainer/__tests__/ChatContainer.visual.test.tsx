import { expect, test } from '@playwright/experimental-ct-react';
import { Conversation } from '../__stories__/Conversation';

for (const theme of ['light', 'dark'] as const) {
  test(`Conversation in ${theme} mode`, async ({ mount }) => {
    const component = await mount(
      <Conversation
        theme={theme}
        withReplies={false}
        style={{ '--rg-font-family-sans': '"DejaVu Sans", sans-serif' }}
      />,
    );

    await expect(component).toHaveScreenshot(`chat-${theme}.png`);
  });
}
