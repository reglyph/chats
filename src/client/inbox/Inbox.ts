import type {
  AdapterError,
  DialogSummary,
  InboxAdapter,
} from '../types/index.js';

interface Snapshot {
  items: DialogSummary[];
  loading: boolean;
  error?: AdapterError;
}

function unchanged(items: DialogSummary[], previous: DialogSummary[]) {
  return (
    items.length === previous.length &&
    items.every((item, index) => {
      const old = previous[index];

      return (
        item.id === old.id &&
        item.title === old.title &&
        item.avatarUrl === old.avatarUrl &&
        item.preview === old.preview &&
        item.updatedAt === old.updatedAt &&
        item.status === old.status &&
        item.unreadCount === old.unreadCount
      );
    })
  );
}

function failure(cause: unknown): AdapterError {
  if (
    cause &&
    typeof cause === 'object' &&
    'scope' in cause &&
    'code' in cause &&
    'retryable' in cause
  )
    return cause as AdapterError;

  return { scope: 'operation', code: 'REQUEST_FAILED', retryable: true };
}

/** Shares the chat session. The host schedules polls only while visible. */
export class Inbox {
  private snapshot: Snapshot = { items: [], loading: true };
  private listeners = new Set<() => void>();
  private request?: AbortController;
  private revoked = new Set<string>();

  constructor(private adapter: Pick<InboxAdapter, 'dialogs'>) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);

    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  private publish(snapshot: Snapshot) {
    this.snapshot = snapshot;
    this.listeners.forEach((listener) => listener());
  }

  cancel() {
    this.request?.abort();
    this.request = undefined;
  }

  /** A delayed summary cannot restore access after a dialog was revoked. */
  revoke(id: string) {
    this.revoked.add(id);
    const items = this.snapshot.items.filter((item) => item.id !== id);

    if (items.length !== this.snapshot.items.length)
      this.publish({ ...this.snapshot, items });
  }

  dispose() {
    this.cancel();
    this.revoked.clear();
    this.publish({ items: [], loading: true });
  }

  async poll() {
    if (this.request || this.snapshot.loading || this.snapshot.error) return;

    await this.refresh();
  }

  /** A read receipt or new event invalidates any older list in flight. */
  async refresh() {
    if (this.snapshot.error?.scope === 'session') return;

    this.cancel();
    const request = (this.request = new AbortController());
    const previous = this.snapshot;
    let items: DialogSummary[];
    let error: AdapterError | undefined;

    try {
      items = await this.adapter.dialogs({ signal: request.signal });
    } catch (cause) {
      if (request.signal.aborted) return;

      error = failure(cause);
      items = error.scope === 'operation' ? previous.items : [];
    }

    if (request.signal.aborted) return;

    this.request = undefined;
    items = items.filter((item) => !this.revoked.has(item.id));

    if (
      !previous.loading &&
      !previous.error &&
      !error &&
      unchanged(items, previous.items)
    )
      return;

    this.publish({ items, loading: false, error });
  }
}
