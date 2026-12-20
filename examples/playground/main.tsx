import { lazy, StrictMode, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ChatProvider, type ChatSettings } from '@reglyph/chats';
import { Preferences } from './Preferences';
import { Demo } from './Demo';
import { Source } from './Source';
import { Icon } from './Icon';
import logo from './reglyph.svg';
import './playground.css';

const HttpDemo = lazy(() => import('./HttpDemo'));
const Chats = lazy(() => import('./Chats'));
const Performance = lazy(() => import('./Performance'));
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

export function Playground() {
  const [view, setView] = useState<View>(() => {
    const initial = new URLSearchParams(location.search).get('view');
    return (
      views.find(({ id }) => id === initial && (id !== 'http' || showHttp))
        ?.id ?? 'support'
    );
  });
  const [settings, setSettings] = useState<ChatSettings>({});
  const [visitedChats, setVisitedChats] = useState(view === 'chats');
  const [visitedPerformance, setVisitedPerformance] = useState(
    view === 'performance',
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
                  onClick={() => {
                    if (id === 'http') setStarted(true);
                    if (id === 'chats') setVisitedChats(true);
                    if (id === 'performance') setVisitedPerformance(true);
                    setView(id);
                  }}
                >
                  <Icon name={icon} />
                  {label}
                </button>
              ))}
          </div>
        </div>
        <ChatProvider {...settings}>
          <div className={view === 'compare' ? 'gallery compare' : 'gallery'}>
            <Demo support hidden={view !== 'support' && view !== 'compare'} />
            <Demo hidden={view !== 'direct' && view !== 'compare'} />
            {visitedChats && (
              <Suspense
                fallback={
                  view === 'chats' && <p role="status">Opening chats…</p>
                }
              >
                <Chats hidden={view !== 'chats'} />
              </Suspense>
            )}
            {visitedPerformance && (
              <Suspense
                fallback={
                  view === 'performance' && (
                    <p role="status">Preparing messages…</p>
                  )
                }
              >
                <Performance hidden={view !== 'performance'} />
              </Suspense>
            )}
            {started && (
              <Suspense
                fallback={view === 'http' && <p role="status">Connecting…</p>}
              >
                <HttpDemo hidden={view !== 'http'} />
              </Suspense>
            )}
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
