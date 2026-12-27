import {
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { SupportWidget, type ChatTheme } from '@reglyph/chats';

interface WidgetPreviewProps {
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unreadCount: number;
  theme: ChatTheme;
}

export function WidgetPreview({ children, ...widget }: WidgetPreviewProps) {
  const [saved, setSaved] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (widget.open) preview.current?.scrollIntoView({ block: 'nearest' });
  }, [widget.open]);

  function saveInstructions(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(true);
  }

  function editInstructions() {
    setSaved(false);
  }

  return (
    <div className="store-preview" ref={preview}>
      <form className="delivery" onSubmit={saveInstructions}>
        <small>Order #2481</small>
        <h2>Ready for pickup</h2>
        <p>Central Station · Open until 7 pm</p>
        <label>
          Pickup instructions
          <input type="text" onChange={editInstructions} />
        </label>
        <button type="submit">
          {saved ? 'Saved locally' : 'Save instructions'}
        </button>
      </form>
      <SupportWidget {...widget} accent="red" embedded>
        {children}
      </SupportWidget>
    </div>
  );
}
