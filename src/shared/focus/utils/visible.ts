export function visible(target: HTMLElement) {
  if (!target.isConnected || target.closest('[hidden], [inert]')) return false;
  if (target.checkVisibility)
    return target.checkVisibility({ visibilityProperty: true });

  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    const style = getComputedStyle(node);

    if (style.display === 'none' || style.visibility === 'hidden') return false;
  }

  return true;
}
