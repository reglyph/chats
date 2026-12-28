import { supportWidget } from '../../support-widget/support-widget.js';
import type {
  LauncherRenderProps,
  SupportWidgetProps,
} from '../../types/common.js';

export function Launcher({
  buttonProps,
  open,
  unreadCount,
  renderLauncher,
}: Omit<LauncherRenderProps, 'defaultNode'> &
  Pick<SupportWidgetProps, 'renderLauncher'>) {
  const defaultNode = (
    <button {...buttonProps}>
      <svg
        aria-hidden="true"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {open ? (
          <path d="m6 9 6 6 6-6" />
        ) : (
          <path d="M7 4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6l-6 3v-3.54A4 4 0 0 1 3 14V8a4 4 0 0 1 4-4ZM8 9h8m-8 4h5" />
        )}
      </svg>
      {!open && unreadCount > 0 && (
        <span className={supportWidget('badge')} aria-hidden="true">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );

  return renderLauncher
    ? renderLauncher({ buttonProps, defaultNode, open, unreadCount })
    : defaultNode;
}
