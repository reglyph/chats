import { Component, Suspense, type ReactNode } from 'react';

interface DeferredProps {
  label: string;
  hidden?: boolean;
  fallback: ReactNode;
  children: ReactNode;
}

function reloadPage() {
  location.reload();
}

// Keep a failed chunk local to its panel so the rest of the playground,
// including any unsent drafts, stays usable.
export class Deferred extends Component<DeferredProps> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      if (this.props.hidden) return null;
      return (
        <div className="load-error" role="alert">
          Couldn’t load {this.props.label}. Save your edits before reloading.
          <button type="button" onClick={reloadPage}>
            Reload page
          </button>
        </div>
      );
    }
    return (
      <Suspense fallback={this.props.fallback}>{this.props.children}</Suspense>
    );
  }
}
