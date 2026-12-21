import { lazy, StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ChatProvider, type ChatSettings } from '@reglyph/chats';
import { Preferences } from './Preferences';
import { Demo } from './Demo';
import { Deferred } from './Deferred';
import { Source } from './Source';
import { Icon } from './Icon';
import logo from './reglyph.svg';
import './editor/editor.css';

const loaders = {
  chats: () => import('./Chats'),
  performance: () => import('./Performance'),
  http: () => import('./HttpDemo'),
};
const panels = {
  chats: lazy(loaders.chats),
  performance: lazy(loaders.performance),
  http: lazy(loaders.http),
};
const onLanding = import.meta.env.MODE === 'landing';
// The public site must never connect to a visitor's loopback interface.
const showHttp = !onLanding || location.origin === 'http://127.0.0.1:5188';

const views = [
  { id: 'support', label: 'Support', icon: 'headset' },
  { id: 'direct', label: 'Direct chat', icon: 'chat' },
  { id: 'chats', label: 'Chats', icon: 'inbox' },
  { id: 'compare', label: 'Compare', icon: 'split' },
  { id: 'performance', label: 'Performance', icon: 'performance' },
  { id: 'http', label: 'HTTP', icon: 'network' },
] as const;

type View = (typeof views)[number]['id'];

const sources: Partial<Record<View, string>> = {
  chats: 'Chats.tsx',
  performance: 'Performance.tsx',
  http: 'HttpDemo.tsx',
};

function currentView(): View {
  const requested = new URLSearchParams(location.search).get('view');
  return (
    views.find(({ id }) => id === requested && (id !== 'http' || showHttp))
      ?.id ?? 'support'
  );
}

function visit(view: View, visited = new Set<View>()) {
  const next = new Set(visited).add(view);
  if (view === 'compare') next.add('support').add('direct');
  return { view, visited: next };
}

function prepare(view: View) {
  if (view === 'chats' || view === 'performance') {
    // A speculative request must never prevent navigation.
    void loaders[view]().catch(() => {});
  }
}

export function Playground() {
  const [{ view, visited }, setPage] = useState(() => visit(currentView()));
  const [settings, setSettings] = useState<ChatSettings>({});
  const [codeFirst, setCodeFirst] = useState(false);

  useEffect(() => {
    function restore() {
      const next = currentView();
      setPage((page) => visit(next, page.visited));
    }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  function navigate(next: View) {
    if (view === next) return;
    const url = new URL(location.href);
    if (next === 'support') url.searchParams.delete('view');
    else url.searchParams.set('view', next);
    history.pushState(null, '', url);
    setPage(visit(next, visited));
  }

  return (
    <>
      <header className="masthead">
        <div className="wrap">
          <a
            className="brand"
            href={onLanding ? '/' : 'https://reglyph.tech/'}
            target={onLanding ? undefined : '_blank'}
            rel={onLanding ? undefined : 'noreferrer'}
          >
            <img src={logo} alt="Reglyph" width="154" height="49" />
          </a>
          <span className="package">/ chats</span>
          {showHttp && (
            <nav className="connected-examples">
              <a
                href="?view=http&identity=agent"
                target="_blank"
                rel="noreferrer"
              >
                Agent inbox <Icon name="external" size={14} />
              </a>
              <a
                href="?view=http&identity=visitor&widget=1"
                target="_blank"
                rel="noreferrer"
              >
                Support widget <Icon name="external" size={14} />
              </a>
            </nav>
          )}
          <a
            className="github"
            href="https://github.com/reglyph/chats"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
          >
            <Icon name="github" size={18} />
            <span>GitHub</span>
            <Icon name="external" size={14} />
          </a>
          <Source key={view} initial={sources[view] ?? 'Conversation.tsx'} />
        </div>
      </header>
      <main className="wrap">
        <div className="page-heading">
          <div className="playground-title">
            <h1>Playground</h1>
            <Preferences value={settings} onChange={setSettings} />
          </div>
          <div className="views" role="group" aria-label="Preview mode">
            {views
              .filter(({ id }) => id !== 'http' || showHttp)
              .map(({ id, label, icon }) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={view === id}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') prepare(id);
                  }}
                  onFocus={() => prepare(id)}
                  onClick={() => navigate(id)}
                >
                  <Icon name={icon} />
                  {label}
                </button>
              ))}
          </div>
        </div>
        <ChatProvider {...settings}>
          <div
            className={view === 'compare' ? 'gallery compare' : 'gallery'}
            data-code-first={view === 'compare' && codeFirst}
          >
            {(['support', 'direct'] as const).map(
              (id) =>
                visited.has(id) && (
                  <Demo
                    key={id}
                    support={id === 'support'}
                    onComparePanel={
                      view === 'compare' ? setCodeFirst : undefined
                    }
                    hidden={view !== id && view !== 'compare'}
                  />
                ),
            )}
            {(['chats', 'performance', 'http'] as const).map((id) => {
              if (!visited.has(id)) return null;
              const Panel = panels[id];
              return (
                <Deferred
                  key={id}
                  label="this example"
                  hidden={view !== id}
                  fallback={
                    view === id && (
                      <div className={`demo loading ${id}-demo`} role="status">
                        <div className="canvas">Loading preview…</div>
                        <div className="inspector" aria-hidden="true" />
                        {id === 'chats' && <div className="live-editor" />}
                      </div>
                    )
                  }
                >
                  <Panel hidden={view !== id} />
                </Deferred>
              );
            })}
          </div>
        </ChatProvider>
      </main>
      <footer className="wrap shortcuts">
        <span>
          <kbd>Enter</kbd> Send
        </span>
        <span>
          <kbd>Shift</kbd> + <kbd>Enter</kbd> New line
        </span>
        <span>
          {view === 'http'
            ? 'History resets on server restart'
            : 'Messages reset on reload'}
        </span>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Playground />
  </StrictMode>,
);
