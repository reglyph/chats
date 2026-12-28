import * as React from 'react';
import {
  fieldFocus,
  InboxSearch,
  useFieldEntry,
} from '../../shared/focus/index.js';
import { search } from './search/search.js';
import type { SearchProps } from './types/common.js';

const defaultLabel = 'Search conversations';

function SearchIcon({ clear = false }: { clear?: boolean }) {
  const size = clear ? 18 : 20;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      {clear ? (
        <path d="M5 5 19 19M19 5 5 19" />
      ) : (
        <>
          <circle cx="10" cy="10" r="6.5" />
          <path d="m15 15 5.5 5.5" />
        </>
      )}
    </svg>
  );
}

export const Search = React.forwardRef<HTMLInputElement, SearchProps>(
  (
    {
      value,
      onValueChange,
      error,
      clearLabel = 'Clear search',
      icon = <SearchIcon />,
      clearIcon = <SearchIcon clear />,
      className,
      disabled,
      readOnly,
      onKeyDown,
      onChange,
      'aria-label': label,
      'aria-describedby': describedBy,
      'aria-invalid': invalid,
      placeholder,
      ...rest
    },
    ref,
  ) => {
    const field = React.useRef<HTMLInputElement>(null);
    const inbox = React.useContext(InboxSearch);

    useFieldEntry(
      inbox,
      field,
      !disabled && !rest.hidden && (rest.tabIndex ?? 0) >= 0,
    );
    React.useImperativeHandle(ref, () => field.current!, []);
    const errorId = React.useId();
    const editable = !disabled && !readOnly;
    const canClear = editable && value.length > 0;

    function clear() {
      field.current?.focus({ preventScroll: true });
      onValueChange('');
    }

    return (
      <div className={search()} dir={rest.dir} hidden={rest.hidden}>
        <input
          aria-keyshortcuts={inbox ? 'ArrowDown ArrowUp Enter' : undefined}
          {...rest}
          {...fieldFocus<HTMLInputElement>(rest)}
          ref={field}
          type="search"
          className={search(
            'field',
            { icon: icon != null, clear: canClear },
            className,
          )}
          value={value}
          placeholder={placeholder ?? label ?? 'Search'}
          aria-label={
            label ??
            (rest['aria-labelledby'] ? undefined : placeholder || defaultLabel)
          }
          aria-invalid={error ? true : invalid}
          aria-describedby={
            [describedBy, error && errorId].filter(Boolean).join(' ') ||
            undefined
          }
          disabled={disabled}
          readOnly={readOnly}
          onChange={(event) => {
            onChange?.(event);

            if (!event.defaultPrevented && editable)
              onValueChange(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);

            if (
              event.defaultPrevented ||
              event.key !== 'Escape' ||
              event.nativeEvent.isComposing ||
              event.nativeEvent.keyCode === 229 ||
              !canClear
            )
              return;

            event.preventDefault();
            clear();
          }}
        />
        {icon != null && (
          <span className={search('icon')} aria-hidden="true">
            {icon}
          </span>
        )}
        {canClear && (
          <button
            type="button"
            className={search('clear')}
            tabIndex={inbox?.node ? -1 : undefined}
            aria-label={clearLabel}
            onClick={clear}
          >
            <span aria-hidden="true">{clearIcon}</span>
          </button>
        )}
        {error && (
          <div className={search('error')} id={errorId} role="alert">
            {error}
          </div>
        )}
      </div>
    );
  },
);

Search.displayName = 'Search';
