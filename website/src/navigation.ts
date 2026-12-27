import { swapFunctions } from 'astro:transitions/client';

// WebKit can terminate the tab when Astro swaps in a component demo.
// Cancel preparation so Astro falls back to native document navigation.
if (
  navigator.userAgent.includes('AppleWebKit/') &&
  !navigator.userAgent.includes('Chrome/')
) {
  document.addEventListener('astro:before-preparation', (event) => {
    if (event.from.pathname !== event.to.pathname) event.preventDefault();
  });
}

// Code samples and wide tables need a tab stop only while they scroll.
// ResizeObserver also sees samples revealed by View code and tabs.
const scrollRegions = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    if (
      target.scrollWidth > target.clientWidth + 1 ||
      target.scrollHeight > target.clientHeight + 1
    ) {
      target.setAttribute('tabindex', '0');
    } else {
      target.removeAttribute('tabindex');
    }
  }
});
document.addEventListener('astro:page-load', () => {
  scrollRegions.disconnect();
  document
    .querySelectorAll(
      'main .expressive-code pre, main .sl-markdown-content table',
    )
    .forEach((el) => scrollRegions.observe(el));
});

function updateCurrentLink(nav: Element, incoming: Element) {
  const active = incoming.querySelector('a[aria-current]');
  const href = active?.getAttribute('href');
  nav.querySelector('a[aria-current]')?.removeAttribute('aria-current');
  if (!active || !href) return;

  const link = nav.querySelector<HTMLAnchorElement>(
    `a[href="${CSS.escape(href)}"]`,
  );
  if (link) link.ariaCurrent = active.ariaCurrent;
  return link;
}

// Keep Starlight's search, theme controls and scrollable menu mounted. The
// article and both versions of its table of contents share the main frame.
document.addEventListener('astro:before-swap', (event) => {
  const next = event.newDocument;
  next.documentElement.dataset.theme = document.documentElement.dataset.theme;
  const frame = document.querySelector('.main-frame');
  const nextFrame = next.querySelector('.main-frame');
  if (!frame || !nextFrame) return;

  event.swap = () => {
    const pane = document.getElementById('starlight__sidebar');
    if (pane?.popover) pane.hidePopover();
    document
      .querySelector<HTMLDialogElement>('site-search dialog[open]')
      ?.close();

    swapFunctions.deselectScripts(next);
    swapFunctions.swapRootAttributes(next);
    swapFunctions.swapHeadElements(next);
    document.querySelector('.astro-route-announcer')?.remove();

    const quickLinks = document.querySelector('.quick-links');
    const nextLinks = next.querySelector('.quick-links');
    if (quickLinks && nextLinks) updateCurrentLink(quickLinks, nextLinks);

    const sidebar = document.querySelector('nav.sidebar');
    const nextSidebar = next.querySelector('nav.sidebar');
    if (sidebar && nextSidebar) {
      const active = updateCurrentLink(sidebar, nextSidebar);
      if (active) {
        const group = active.closest('details');
        if (group) group.open = true;
        if (pane?.clientHeight) {
          active.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        }
      }
    } else if (nextSidebar) {
      frame.before(nextSidebar);
    } else {
      sidebar?.remove();
    }

    swapFunctions.swapBodyElement(nextFrame, frame);
  };
});
