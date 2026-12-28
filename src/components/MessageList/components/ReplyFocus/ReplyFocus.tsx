import { Component, type RefObject } from 'react';
import { visible } from '../../../../shared/focus/utils/visible.js';
import { rowIndex } from '../../utils/rowIndex.js';

interface Props {
  viewport: RefObject<HTMLDivElement | null>;
}

interface Selection {
  action: Element;
  id: string;
}

// Layout effects run too late to tell whether a removed or disabled button
// had focus. Snapshot only the active action before React mutates the list.
export class ReplyFocus extends Component<Props, unknown, Selection> {
  getSnapshotBeforeUpdate(): Selection | null {
    const log = this.props.viewport.current;

    if (!log) return null;

    const root = log.getRootNode() as Document | ShadowRoot;
    const action = root.activeElement;

    if (
      !action?.matches('[data-rg-reply]') ||
      action.closest('[role="log"]') !== log
    )
      return null;

    const id =
      action.closest<HTMLElement>('[data-message-id]')?.dataset.messageId;

    return id === undefined ? null : { action, id };
  }

  componentDidUpdate(_props: Props, _state: unknown, selection?: Selection) {
    const log = this.props.viewport.current;

    if (!log || !selection) return;

    const { action, id } = selection;

    if (action.isConnected && !action.matches(':disabled')) return;

    const doc = log.ownerDocument;

    // Another control may already have claimed focus in this update.
    if (!action.matches(':focus') && doc.activeElement !== doc.body) return;
    if (!visible(log)) return;

    const next = rowIndex(log)
      .find(id)
      ?.querySelector<HTMLElement>('[data-rg-reply]:enabled');

    (next && visible(next) ? next : log).focus({ preventScroll: true });
  }

  render() {
    return null;
  }
}
