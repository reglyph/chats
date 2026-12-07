import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Demo } from './Demo';
import { Source } from './Source';
import { Icon } from './Icon';
import logo from './reglyph.svg';
import './playground.css';

const views = [
  { id: 'support', label: 'Support', icon: 'headset' },
  { id: 'direct', label: 'Direct chat', icon: 'chat' },
  { id: 'compare', label: 'Compare', icon: 'split' },
] as const;

type View = (typeof views)[number]['id'];

export function Playground() {
  const [view, setView] = useState<View>('support');

  return (
    <>
      <header className="masthead">
        <div className="wrap">
          <a
            className="brand"
            href="https://reglyph.tech/"
            target="_blank"
            rel="noreferrer"
          >
            <img src={logo} alt="Reglyph" width="154" height="49" />
          </a>
          <span className="package">/ chats</span>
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
          <Source />
        </div>
      </header>
      <main className="wrap">
        <div className="page-heading">
          <h1>Playground</h1>
          <div className="views" role="group" aria-label="Preview mode">
            {views.map(({ id, label, icon }) => (
              <button
                type="button"
                key={id}
                aria-pressed={view === id}
                onClick={() => setView(id)}
              >
                <Icon name={icon} />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className={view === 'compare' ? 'gallery compare' : 'gallery'}>
          <Demo support hidden={view === 'direct'} />
          <Demo hidden={view === 'support'} />
        </div>
      </main>
      <footer className="wrap shortcuts">
        <span>
          <kbd>Enter</kbd> Send
        </span>
        <span>
          <kbd>Shift</kbd> + <kbd>Enter</kbd> New line
        </span>
        <span>Messages reset on reload</span>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Playground />
  </StrictMode>,
);
