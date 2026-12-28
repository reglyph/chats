import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';
import { Search } from '../index.js';
import { Popup } from '../../ChatPopup/ChatPopup.js';

it('clears the search before dismissing its popup and restoring focus', () => {
  const { container } = render(<button type="button">Open</button>);
  const anchor = container.querySelector('button')!;
  const dismiss = vi.fn();
  const change = vi.fn();
  const view = (value: string) => (
    <Popup anchor={anchor} dismiss={dismiss}>
      <Search value={value} onValueChange={change} />
    </Popup>
  );
  const { rerender } = render(view('Alex'));
  const input = screen.getByRole('searchbox');

  input.focus();
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(change).toHaveBeenCalledWith('');
  expect(dismiss).not.toHaveBeenCalled();
  rerender(view(''));
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(dismiss).toHaveBeenCalledOnce();
  expect(anchor).toHaveFocus();
});

it('provides a controlled search field and a clear action that restores focus', () => {
  const ref = createRef<HTMLInputElement>();
  const changed = vi.fn();
  const submit = vi.fn();
  const form = (value: string) => (
    <form onSubmit={submit}>
      <Search
        ref={ref}
        className="filter"
        value={value}
        onValueChange={changed}
      />
    </form>
  );
  const { rerender } = render(form(''));
  const field = screen.getByRole('searchbox', { name: 'Search conversations' });

  expect(ref.current).toBe(field);
  expect(field).toHaveClass('rg-search__field', 'filter');
  expect(field).toHaveAttribute('placeholder', 'Search');
  expect(screen.queryByRole('button')).toBeNull();
  fireEvent.change(field, { target: { value: 'Alex' } });
  expect(changed).toHaveBeenCalledExactlyOnceWith('Alex');
  expect(field).toHaveValue('');

  rerender(form('Alex'));
  const clear = screen.getByRole('button', { name: 'Clear search' });

  clear.focus();
  fireEvent.click(clear);
  expect(changed).toHaveBeenLastCalledWith('');
  expect(field).toHaveFocus();
  expect(submit).not.toHaveBeenCalled();
  rerender(form(''));
  expect(screen.queryByRole('button')).toBeNull();
});

it('honors canceled events and reserves Escape for clearing an active query', () => {
  const changed = vi.fn();
  const props = { value: 'Mia', onValueChange: changed };
  const { rerender } = render(
    <Search
      {...props}
      onChange={(event) => event.preventDefault()}
      onKeyDown={(event) => event.preventDefault()}
    />,
  );
  const field = screen.getByRole('searchbox');

  fireEvent.change(field, { target: { value: 'Other' } });
  fireEvent.keyDown(field, { key: 'Escape' });
  rerender(<Search {...props} />);
  fireEvent.keyDown(field, { key: 'Escape', isComposing: true });
  expect(changed).not.toHaveBeenCalled();
  expect(fireEvent.keyDown(field, { key: 'Escape' })).toBe(false);
  expect(changed).toHaveBeenCalledExactlyOnceWith('');
  rerender(<Search {...props} value="" />);
  expect(fireEvent.keyDown(field, { key: 'Escape' })).toBe(true);
});

it.each([{ disabled: true }, { readOnly: true }])(
  'locks both actions for %o',
  (props) => {
    const changed = vi.fn();

    render(<Search value="Taylor" onValueChange={changed} {...props} />);
    const field = screen.getByRole('searchbox');

    fireEvent.keyDown(field, { key: 'Escape' });
    fireEvent.change(field, { target: { value: 'Guest' } });
    expect(changed).not.toHaveBeenCalled();
    expect(screen.queryByRole('button')).toBeNull();
  },
);

it('merges errors with host descriptions and supports custom names and icons', () => {
  const { rerender } = render(
    <>
      <span id="hint">Loaded contacts</span>
      <span id="name">Find a contact</span>
      <Search
        value="Ada"
        onValueChange={vi.fn()}
        aria-labelledby="name"
        aria-describedby="hint"
        placeholder="By name"
        error="Not available"
        clearLabel="Reset filter"
        clearIcon="Reset"
        icon={null}
      />
    </>,
  );
  const field = screen.getByRole('searchbox', { name: 'Find a contact' });

  expect(field).not.toHaveAttribute('aria-label');
  expect(field).toHaveAttribute('placeholder', 'By name');
  expect(field).toHaveAccessibleDescription('Loaded contacts Not available');
  expect(field).toBeInvalid();
  expect(screen.getByRole('alert')).toHaveTextContent('Not available');
  expect(
    screen.getByRole('button', { name: 'Reset filter' }),
  ).toHaveTextContent('Reset');

  rerender(
    <Search value="" onValueChange={vi.fn()} aria-label="Search orders" />,
  );
  expect(
    screen.getByRole('searchbox', { name: 'Search orders' }),
  ).toHaveAttribute('placeholder', 'Search orders');
  expect(screen.queryByRole('alert')).toBeNull();
});
