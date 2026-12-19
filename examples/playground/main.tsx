import { lazy, StrictMode, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Demo } from './Demo';
import { Source } from './Source';
import { Icon } from './Icon';
import logo from './reglyph.svg';
import './playground.css';

const HttpDemo = lazy(() => import('./HttpDemo'));
const onLanding = import.meta.env.MODE === 'landing';
// The public site must never connect to a visitor's loopback interface.
const showHttp = !onLanding || location.origin === 'http://127.0.0.1:5188';

const views = [
  { id: 'support', label: 'Support', icon: 'headset' },
  { id: 'direct', label: 'Direct chat', icon: 'chat' },
  { id: 'compare', label: 'Compare', icon: 'split' },
  { id: 'http', label: 'HTTP', icon: 'network' },
] as const;

type View = (typeof views)[number]['id'];

export function Playground() {
  const [view, setView] = useState<View>(
    showHttp && new URLSearchParams(location.search).get('view') === 'http'
      ? 'http'
      : 'support',
  );
  const [started, setStarted] = useState(view === 'http');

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
          <Source
            key={view === 'http' ? 'http' : 'local'}
            http={view === 'http'}
          />
        </div>
      </header>
      <main className="wrap">
        <div className="page-heading">
          <h1>Playground</h1>
          <div className="views" role="group" aria-label="Preview mode">
            {views
              .filter(({ id }) => id !== 'http' || showHttp)
              .map(({ id, label, icon }) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={view === id}
                  onClick={() => {
                    if (id === 'http') setStarted(true);
                    setView(id);
                  }}
                >
                  <Icon name={icon} />
                  {label}
                </button>
              ))}
          </div>
        </div>
        <div className={view === 'compare' ? 'gallery compare' : 'gallery'}>
          <Demo support hidden={view === 'direct' || view === 'http'} />
          <Demo hidden={view === 'support' || view === 'http'} />
          {started && (
            <Suspense
              fallback={view === 'http' && <p role="status">Connecting…</p>}
            >
              <HttpDemo hidden={view !== 'http'} />
            </Suspense>
          )}
        </div>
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
