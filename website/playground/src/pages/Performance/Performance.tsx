import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { flushSync } from 'react-dom';
import {
  Avatar,
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatMessage,
  type SendPayload,
  type MessageAnchor,
} from '@reglyph/chats';
import { localMessage } from '../../data/localMessage';
import { Icon } from '../../components/Icon/Icon';
import './performance.css';

const limit = 3000;
const sizes = [100, 500, 1000, limit];
const formatCount = new Intl.NumberFormat('en-US');
const lines = [
  'Are we still meeting at the studio?',
  'Yes, I’ll be there in ten minutes.',
  'I left the prints on the table by the window. Could you check the colors in daylight?',
  'Sure. I’ll bring the paper samples too.',
  'Great, thank you!',
  'Do we have the smaller size in stock?',
  'There are two boxes left. I ordered another one this morning and it should arrive on Friday.',
  'That should be enough for the workshop.',
];

// Keep the data and timestamps identical when switching render modes.
function generate(count: number, end: number): ChatMessage[] {
  return Array.from({ length: count }, (_, index) => ({
    id: 'sample-' + (index + 1),
    type: index % 2 ? 'outgoing' : 'incoming',
    createdAt: new Date(end - (count - index) * 60000).toISOString(),
    text: '#' + (index + 1) + ' · ' + lines[index % lines.length],
  }));
}

function Generator({
  size,
  onGenerate,
}: {
  size: number;
  onGenerate: (size: number) => void;
}) {
  const [value, setValue] = useState(String(size));
  function changeCount(event: ChangeEvent<HTMLInputElement>) {
    setValue(event.currentTarget.value);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const count = Number(value);
    if (Number.isInteger(count) && count >= 1 && count <= limit)
      onGenerate(count);
  }

  function renderPreset(count: number) {
    function selectPreset() {
      setValue(String(count));
      onGenerate(count);
    }

    const label = formatCount.format(count);
    return (
      <button
        type="button"
        key={count}
        aria-pressed={count === size}
        onClick={selectPreset}
      >
        {label}
      </button>
    );
  }

  const presets = sizes.map(renderPreset);

  return (
    <form className="perf-generator" onSubmit={submit}>
      <label className="caption" htmlFor="sample-count">
        Generate messages <span>1 – 3,000</span>
      </label>
      <div className="perf-entry">
        <input
          id="sample-count"
          type="number"
          inputMode="numeric"
          min={1}
          max={limit}
          step={1}
          required
          value={value}
          onChange={changeCount}
        />
        <button type="submit">Generate</button>
      </div>
      <div role="group" aria-label="Message presets" className="perf-presets">
        {presets}
      </div>
    </form>
  );
}

interface Preview {
  virtualize: boolean;
  anchor?: MessageAnchor;
}

export default function Performance({ hidden }: { hidden: boolean }) {
  const {
    size,
    messages,
    preview,
    virtualize,
    mounted,
    timings,
    bindList,
    saveAnchor,
    toggleVirtualization,
    load,
    send,
    measure,
  } = usePerformancePreview(hidden);
  const total = formatCount.format(messages.length);
  const visible = formatCount.format(mounted);
  const subtitle = messages.length === 1 ? '1 message' : total + ' messages';
  const timeOff = timings ? timings.off.toFixed(1) + ' ms' : '—';
  const timeOn = timings ? timings.on.toFixed(1) + ' ms' : '—';

  return (
    <section
      className="demo perf-demo"
      aria-label="Performance"
      hidden={hidden}
    >
      <div className="canvas">
        <ChatContainer
          className="panel"
          theme="dark"
          accent="blue"
          aria-label="Sample conversation"
        >
          <ChatHeader
            heading="Alex Morgan"
            avatar={<Avatar decorative name="Alex Morgan" />}
            subtitle={subtitle}
          />
          {/* Remount from the saved anchor when replacing virtual spacers.
              WebKit can reset the existing scroller as its rows are swapped. */}
          {!hidden && preview && (
            <MessageList
              key={`${size}-${virtualize}`}
              ref={bindList}
              messages={messages}
              virtualize={virtualize}
              onAnchorChange={saveAnchor}
              initialAnchor={preview.anchor}
            />
          )}
          <ChatInput onSend={send} />
        </ChatContainer>
      </div>
      <div className="inspector">
        <div className="inspector-head">
          <h2>
            <Icon name="performance" size={19} />
            Performance
          </h2>
        </div>
        <div className="controls">
          <Generator size={size} onGenerate={load} />
          <div className="switches">
            <label>
              Virtualization
              <input
                type="checkbox"
                role="switch"
                checked={virtualize}
                onChange={toggleVirtualization}
              />
            </label>
            <div className="perf-rows">
              <div className="caption">
                Rows in DOM
                <span aria-live="off">
                  <strong>{visible}</strong> / {total}
                </span>
              </div>
              <progress
                aria-label="Rows in DOM"
                value={mounted}
                max={messages.length}
              />
            </div>
          </div>
          <div className="perf-benchmark">
            <div className="caption">List mount time</div>
            <dl aria-live="polite">
              <div>
                <dt>Off</dt>
                <dd>{timeOff}</dd>
              </div>
              <div>
                <dt>On</dt>
                <dd>{timeOn}</dd>
              </div>
            </dl>
            <button type="button" onClick={measure}>
              Measure both modes
            </button>
            <p>
              One sample per mode, including layout.
              {import.meta.env.DEV && ' Development build.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function usePerformancePreview(hidden: boolean) {
  const [end] = useState(Date.now);
  const [sample, setSample] = useState(() => generate(limit, end));
  const [sent, setSent] = useState<ChatMessage[]>([]);
  const messages = useMemo(
    () => (sent.length ? [...sample, ...sent] : sample),
    [sample, sent],
  );
  const [preview, setPreview] = useState<Preview | null>({ virtualize: true });
  const list = useRef<HTMLDivElement | null>(null);
  const anchor = useRef<MessageAnchor>();
  const saveAnchor = useCallback((value?: MessageAnchor) => {
    anchor.current = value;
  }, []);
  const bindList = useCallback((node: HTMLDivElement | null) => {
    list.current = node;
    if (node) return;
    // Hidden tabs release their rows. Save once on detach so scrolling
    // never rerenders the controls or the generator.
    const saved = anchor.current;
    setPreview((current) =>
      current && current.anchor !== saved
        ? { ...current, anchor: saved }
        : current,
    );
  }, []);
  const [mounted, setMounted] = useState(0);
  const [timings, setTimings] = useState<{ off: number; on: number }>();
  const virtualize = preview?.virtualize ?? false;

  useEffect(() => {
    const log = list.current;
    if (!log) return;
    // Keep counting out of the measured mount and off the scroll path.
    const update = () =>
      setMounted(log.querySelectorAll('[data-message-id]').length);
    const frame = requestAnimationFrame(update);
    const observer = virtualize ? new MutationObserver(update) : undefined;
    observer?.observe(log, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [messages, preview, hidden, virtualize]);

  function load(count: number) {
    setTimings(undefined);
    setSample(generate(count, end));
    setPreview({ virtualize });
    anchor.current = undefined;
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }

  function send(payload: SendPayload) {
    const message = localMessage(payload, messages, 'Contact');
    setSent((current) => [...current, message]);
    setTimings(undefined);
  }

  function measure() {
    const saved = anchor.current;
    function mount(enabled: boolean) {
      // Exclude the previous list's teardown. Force layout before stopping
      // the timer, using the same rows, viewport and anchor for both runs.
      flushSync(() => setPreview(null));
      const start = performance.now();
      flushSync(() => setPreview({ virtualize: enabled, anchor: saved }));
      void list.current!.scrollHeight;
      return performance.now() - start;
    }
    const other = mount(!virtualize);
    const current = mount(virtualize);
    setTimings(
      virtualize ? { off: other, on: current } : { off: current, on: other },
    );
  }

  function toggleVirtualization(event: ChangeEvent<HTMLInputElement>) {
    setPreview({
      virtualize: event.currentTarget.checked,
      anchor: anchor.current,
    });
  }

  return {
    size: sample.length,
    messages,
    preview,
    virtualize,
    mounted,
    timings,
    bindList,
    saveAnchor,
    toggleVirtualization,
    load,
    send,
    measure,
  };
}
