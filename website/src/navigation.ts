import { swapFunctions } from 'astro:transitions/client';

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
