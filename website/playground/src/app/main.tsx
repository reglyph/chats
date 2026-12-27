import {
  lazy,
  StrictMode,
  useEffect,
  useState,
  type PointerEvent,
} from 'react';
import { createRoot } from 'react-dom/client';
import { ChatProvider, type ChatSettings } from '@reglyph/chats';
import { Preferences } from '../features/preferences/Preferences';
import { Demo } from '../components/Demo/Demo';
import { Deferred } from '../components/Deferred/Deferred';
import { Source } from '../features/source-viewer/Source';
import { Icon } from '../components/Icon/Icon';
import logo from '../assets/reglyph.svg?url';
import '../features/editor/editor.css';

const loaders = {
  chats: () => import('../pages/Chats/Chats'),
  performance: () => import('../pages/Performance/Performance'),
  http: () => import('../pages/HttpDemo/HttpDemo'),
};
const panels = {
  chats: lazy(loaders.chats),
  performance: lazy(loaders.performance),
  http: lazy(loaders.http),
};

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
  return views.find(({ id }) => id === requested)?.id ?? 'support';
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
  const { view, visited, navigate } = usePlaygroundNavigation();
  const [settings, setSettings] = useState<ChatSettings>({});
  const [codeFirst, setCodeFirst] = useState(false);
  const compare = view === 'compare';

  function renderView({ id, label, icon }: (typeof views)[number]) {
    function preload() {
      prepare(id);
    }

    function handlePointer(event: PointerEvent<HTMLButtonElement>) {
      if (event.pointerType === 'mouse') preload();
    }

    function selectView() {
      navigate(id);
    }

    return (
      <button
        type="button"
        key={id}
        aria-pressed={view === id}
        onPointerEnter={handlePointer}
        onFocus={preload}
        onClick={selectView}
      >
        <Icon name={icon} />
        {label}
      </button>
    );
  }

  function renderConversation(id: 'support' | 'direct') {
    if (!visited.has(id)) return null;
    return (
      <Demo
        key={id}
        support={id === 'support'}
        onComparePanel={compare ? setCodeFirst : undefined}
        hidden={view !== id && !compare}
      />
    );
  }

  function renderPanel(id: keyof typeof panels) {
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
  }

  const viewButtons = views.map(renderView);
  const conversations = (['support', 'direct'] as const).map(
    renderConversation,
  );
  const examples = (['chats', 'performance', 'http'] as const).map(renderPanel);

  return (
    <>
      <header className="masthead">
        <div className="wrap">
          <a
            className="brand"
            href="https://reglyph.dev/"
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
            {viewButtons}
          </div>
        </div>
        <ChatProvider {...settings}>
          <div
            className={compare ? 'gallery compare' : 'gallery'}
            data-code-first={compare && codeFirst}
          >
            {conversations}
            {examples}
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
        {view !== 'http' && <span>Messages reset on reload</span>}
      </footer>
    </>
  );
}

function usePlaygroundNavigation() {
  const [{ view, visited }, setPage] = useState(() => visit(currentView()));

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

  return { view, visited, navigate };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Playground />
  </StrictMode>,
);
