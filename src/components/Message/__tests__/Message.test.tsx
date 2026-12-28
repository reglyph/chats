import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import {
  Message,
  MessageBody,
  MessageMeta,
  MessageSender,
  MessageTime,
} from '../index.js';

describe('Message', () => {
  it('keeps the compound and named APIs interchangeable', () => {
    expect(Message.Sender).toBe(MessageSender);
    expect(Message.Body).toBe(MessageBody);
    expect(Message.Meta).toBe(MessageMeta);
    expect(Message.Time).toBe(MessageTime);

    render(
      <>
        <Message type="incoming">
          <Message.Sender name="Alex" />
          <Message.Body>Order ready?</Message.Body>
        </Message>
        <Message type="outgoing">
          <MessageSender name="Support" />
          <MessageBody>Yes, ready for pickup.</MessageBody>
        </Message>
      </>,
    );

    expect(screen.getByText('Alex')).toHaveClass('rg-message__sender');
    expect(screen.getByText('Support')).toHaveClass('rg-message__sender');
    expect(screen.getByText('Order ready?')).toHaveClass('rg-message__body');
    expect(screen.getByText('Yes, ready for pickup.')).toHaveClass(
      'rg-message__body',
    );
  });

  it.each(['incoming', 'outgoing', 'system'] as const)(
    'forwards the ref and preserves native props on a %s message',
    (type) => {
      const ref = createRef<HTMLDivElement>();

      render(
        <Message
          type={type}
          className="order"
          data-id="7"
          style={{ marginTop: 16 }}
          ref={ref}
        >
          Ready
        </Message>,
      );

      expect(ref.current).toBe(screen.getByText('Ready'));
      expect(ref.current).toHaveClass(
        'rg-message',
        `rg-message_type_${type}`,
        'order',
      );
      expect(ref.current).toHaveAttribute('data-id', '7');
      expect(ref.current).not.toHaveAttribute('type');
      expect(ref.current).toHaveStyle({ marginTop: '16px' });
    },
  );

  it('renders custom content with host-formatted time and metadata', () => {
    const sender = createRef<HTMLSpanElement>();
    const body = createRef<HTMLDivElement>();
    const meta = createRef<HTMLDivElement>();
    const time = createRef<HTMLTimeElement>();

    render(
      <Message type="incoming">
        <Message.Sender name="Noor" className="author" ref={sender} />
        <Message.Body ref={body} className="product" dir="rtl">
          <strong>Order #123</strong>
        </Message.Body>
        <Message.Meta ref={meta} className="footer">
          <Message.Time
            ref={time}
            className="local"
            dateTime="2026-03-15T13:05:00Z"
          >
            1:05 PM
          </Message.Time>
          Seen
        </Message.Meta>
      </Message>,
    );

    expect(sender.current).toHaveClass('rg-message__sender', 'author');
    expect(body.current).toHaveClass('rg-message__body', 'product');
    expect(body.current).toHaveAttribute('dir', 'rtl');
    expect(body.current).toContainElement(screen.getByText('Order #123'));
    expect(meta.current).toHaveClass('rg-message__meta', 'footer');
    expect(meta.current).toHaveTextContent('Seen');
    expect(time.current).toHaveClass('rg-message__time', 'local');
    expect(time.current).toHaveAttribute('datetime', '2026-03-15T13:05:00Z');
    expect(time.current).toHaveTextContent('1:05 PM');
  });

  it('preserves long multiline text verbatim', () => {
    const text = 'Hello\n' + 'x'.repeat(500);
    const ref = createRef<HTMLDivElement>();

    render(
      <Message type="outgoing">
        <Message.Body ref={ref}>{text}</Message.Body>
      </Message>,
    );

    expect(ref.current?.textContent).toBe(text);
  });
});
