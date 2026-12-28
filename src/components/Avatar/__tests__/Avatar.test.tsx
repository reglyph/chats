import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Avatar } from '../index.js';

describe('Avatar', () => {
  it('uses the full name for accessibility and the first and last initials for display', () => {
    render(<Avatar name="élise de Saint" src="   " />);

    const avatar = screen.getByRole('img', { name: 'élise de Saint' });

    expect(avatar).toHaveClass('rg-avatar', 'rg-avatar_variant_circle');
    expect(avatar).toHaveTextContent('ÉS');
    expect(avatar.querySelector('img')).toBeNull();
  });

  it('renders a single initial for a single name and hides an unnamed placeholder', () => {
    const { rerender } = render(<Avatar name="liz" />);

    expect(screen.getByText('L')).toBeInTheDocument();

    rerender(<Avatar name=" " />);
    expect(screen.getByText('?')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('shows a custom fallback on error and resets when the source changes', () => {
    const onError = vi.fn();
    const props = { name: 'Ari', fallback: <span>AR</span>, onError };
    const { rerender } = render(<Avatar {...props} src="/a.png" />);

    const avatar = screen.getByRole('img', { name: 'Ari' });
    const first = screen.getByAltText('');

    expect(first).toHaveClass('rg-image', 'rg-avatar__image');
    fireEvent.error(first);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(avatar).toContainElement(screen.getByText('AR'));
    expect(first).not.toBeInTheDocument();

    rerender(<Avatar {...props} src="/a.png" />);
    expect(screen.queryByAltText('')).toBeNull();

    rerender(<Avatar {...props} src="/b.png" />);
    expect(screen.getByAltText('')).toHaveAttribute('src', '/b.png');
    expect(screen.queryByText('AR')).toBeNull();

    rerender(<Avatar {...props} src="/a.png" />);
    expect(screen.getByAltText('')).toHaveAttribute('src', '/a.png');
    expect(avatar).toBe(screen.getByRole('img', { name: 'Ari' }));
  });

  it('allows the consumer to cancel the default error fallback', () => {
    render(
      <Avatar
        src="/a.png"
        name="Ari"
        onError={(event) => event.preventDefault()}
      />,
    );
    const img = screen.getByAltText('');

    fireEvent.error(img);
    expect(img).toBeInTheDocument();
  });

  it('forwards root props, size and ref without announcing a decorative avatar', () => {
    const ref = createRef<HTMLSpanElement>();

    render(
      <Avatar
        name="Casey"
        decorative
        className="support"
        variant="rounded"
        size={40}
        style={{ width: '4rem' }}
        title="Team"
        ref={ref}
      />,
    );

    expect(screen.queryByRole('img')).toBeNull();
    expect(ref.current).toBe(screen.getByTitle('Team'));
    expect(ref.current).toHaveClass(
      'rg-avatar',
      'rg-avatar_variant_rounded',
      'support',
    );
    expect(ref.current).toHaveStyle({ width: '4rem', height: '40px' });
  });
});
