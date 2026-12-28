import styles from '../styles/widget.scss?inline';

export function createHost(widgetId: string, nonce: string) {
  const host = document.createElement('div');

  host.dataset.rgWidget = widgetId;
  Object.assign(host.style, {
    all: 'initial',
    minInlineSize: '0',
    pointerEvents: 'none',
  });
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');

  if (nonce) style.nonce = nonce;

  style.textContent = styles;
  const container = document.createElement('div');

  shadow.append(style, container);

  return { host, container };
}
