import type {
  SupportAdapter,
  WidgetHandle,
  WidgetOptions,
} from '@reglyph/chats';

// Type-only imports must work without evaluating the standalone script.
export function mountSupport(adapter: SupportAdapter): WidgetHandle {
  const options: WidgetOptions = { widgetId: 'store', adapter };
  const registry = window.ReglyphChats;

  if (!registry) throw new Error('Load widget.js first');

  const handle = registry.get(options.widgetId) ?? registry.mount(options);

  handle.update({ labels: { send: 'Submit' } });

  return handle;
}
