import { expect, test } from '@playwright/experimental-ct-react';
import { Message, MessageBody, MessageMeta, MessageTime } from '../index';

for (const content of ['single line', 'multiple lines', 'RTL card']) {
  test(`Time and status stay inside the bottom corner (${content})`, async ({
    mount,
  }) => {
    const card = content === 'RTL card';
    const multiline = content === 'multiple lines';
    const text = multiline ? 'Order #42\nReady' : 'Ready';
    const message = await mount(
      <Message
        type={multiline ? 'incoming' : 'outgoing'}
        dir={card ? 'rtl' : 'ltr'}
        style={{ width: 220 }}
      >
        <MessageBody>{card ? <article>Order #42</article> : text}</MessageBody>
        <MessageMeta>
          <MessageTime dateTime="2026-03-15T13:05:00Z">13:05</MessageTime>
          <span aria-label="Read">✓✓</span>
        </MessageMeta>
      </Message>,
    );

    const layout = await message.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const body =
        node.querySelector('article') ??
        node.querySelector('.rg-message__body')!;
      const lines = body.getClientRects();
      const last = lines[lines.length - 1];
      const time = node.querySelector('time')!.getBoundingClientRect();
      const status = node.querySelector('span')!.getBoundingClientRect();
      const style = getComputedStyle(node);

      return {
        padding: parseFloat(style.paddingBlockEnd),
        bottom: box.bottom - time.bottom,
        end:
          style.direction === 'rtl'
            ? status.left - box.left
            : box.right - status.right,
        alignmentError: Math.abs(time.bottom - status.bottom),
        below: time.top >= last.bottom,
        beside: time.left > last.right && time.top < last.bottom,
        multiline: lines[0].top < last.top,
      };
    });

    expect(layout.multiline).toBe(multiline);
    expect(card ? layout.below : layout.beside).toBe(true);
    expect(layout.alignmentError).toBeLessThan(1);

    for (const gap of [layout.bottom, layout.end]) {
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThan(layout.padding);
    }
  });
}
