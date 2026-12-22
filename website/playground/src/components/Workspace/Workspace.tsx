import { lazy, useRef, useState, type ReactNode } from 'react';
import { Deferred } from '../Deferred/Deferred';
import { Icon } from '../Icon/Icon';
import { Toolbar, type AppearanceControls } from '../Toolbar/Toolbar';
import type {
  EditorContact,
  Example,
  FileName,
} from '../../features/editor/hooks/useExample';

const LiveEditor = lazy(() => import('../../features/editor/LiveEditor'));

interface WorkspaceProps extends AppearanceControls {
  title: string;
  hidden: boolean;
  onComparePanel?: (codeFirst: boolean) => void;
  contact?: EditorContact;
  className?: string;
  children: ReactNode;
  files: Example;
  apply: (file: FileName, source: string) => void;
}

export function Workspace({
  title,
  hidden,
  onComparePanel,
  contact,
  className = '',
  children,
  files,
  apply,
  ...controls
}: WorkspaceProps) {
  const root = useRef<HTMLElement>(null);
  const [split, setSplit] = useState(false);
  const compare = !!onComparePanel;

  function show(panel: '.preview' | '.inspector' | '.live-editor') {
    const target = root.current?.querySelector<HTMLElement>(panel);
    if (!target) return;
    target.focus({ preventScroll: true });
    const mobile = matchMedia('(max-width: 800px)').matches;
    const preview = root.current?.querySelector<HTMLElement>('.preview');
    const pairFits =
      compare &&
      !mobile &&
      preview &&
      target.getBoundingClientRect().bottom -
        preview.getBoundingClientRect().top +
        24 <=
        window.innerHeight;
    const anchor = pairFits ? preview : target;
    anchor.scrollIntoView({
      block: pairFits || (mobile && panel !== '.preview') ? 'start' : 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }

  function openPanel(code: boolean) {
    if (onComparePanel) onComparePanel(code);
    else setSplit(code);
    requestAnimationFrame(() => show(code ? '.live-editor' : '.inspector'));
  }

  return (
    <section
      className={`demo ${className}`}
      aria-label={title}
      hidden={hidden}
      ref={root}
    >
      <div className="preview" tabIndex={-1}>
        <div className="preview-bar">
          <span>{compare ? title : 'Live preview'}</span>
          <button
            type="button"
            className="jump customize"
            onClick={() => openPanel(false)}
          >
            <Icon name="sliders" /> Customize
          </button>
          <button
            type="button"
            className="jump"
            onClick={() => openPanel(true)}
          >
            <Icon name="code" /> Edit code
          </button>
          <button
            type="button"
            className="layout-toggle"
            onClick={() => openPanel(!split)}
          >
            <Icon name={split ? 'sliders' : 'split'} />
            {split ? 'Customize' : 'Edit code'}
          </button>
        </div>
        {children}
      </div>
      <Toolbar
        {...controls}
        context={compare ? title : undefined}
        onPreview={() => show('.preview')}
      />
      <div
        className={split ? 'live-editor split' : 'live-editor'}
        tabIndex={-1}
        aria-label={title + ' editor'}
        role="group"
      >
        <div className="editor-heading">
          <Icon name="code" />
          <strong>{title}</strong>
          <button
            type="button"
            aria-label="Back to preview"
            onClick={() => show('.preview')}
          >
            <Icon name="up" /> Preview
          </button>
        </div>
        <Deferred
          label="the editor"
          fallback={
            <div className="editor-loading" role="status">
              Loading editor…
            </div>
          }
        >
          <LiveEditor
            files={files}
            apply={apply}
            split={split}
            onSplit={() => openPanel(!split)}
            onPreview={() => show('.preview')}
            contact={contact}
          />
        </Deferred>
      </div>
    </section>
  );
}
