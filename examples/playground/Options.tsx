import { useRef } from 'react';

interface OptionsProps {
  disabled: boolean;
  onDisabledChange: (disabled: boolean) => void;
  rejectNext: boolean;
  onRejectChange: (reject: boolean) => void;
}

export function Options({
  disabled,
  onDisabledChange,
  rejectNext,
  onRejectChange,
}: OptionsProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="options"
        aria-label="Настройки отправки"
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus();
          dialog.current?.showModal();
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="3" cy="9" r="1.5" />
          <circle cx="9" cy="9" r="1.5" />
          <circle cx="15" cy="9" r="1.5" />
        </svg>
      </button>
      <dialog className="settings" ref={dialog} aria-label="Настройки отправки">
        <form method="dialog">
          <h2>Настройки отправки</h2>
          <label>
            <input
              type="checkbox"
              checked={disabled}
              onChange={(event) => onDisabledChange(event.target.checked)}
            />
            Заблокировать ввод
          </label>
          <label>
            <input
              type="checkbox"
              checked={rejectNext}
              onChange={(event) => onRejectChange(event.target.checked)}
            />
            Отклонить следующую отправку
          </label>
          <button>Готово</button>
        </form>
      </dialog>
    </>
  );
}
