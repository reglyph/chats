import { pageSize, type Group } from '../../lib/groupMessages.js';

// Keep page boundaries stable when older rows are prepended. Only the first
// and last page may be partially filled.
export function paginate(groups: Group[], firstPageSize: number) {
  const pages: { key: string; groups: Group[]; count: number }[] = [];

  for (const group of groups) {
    let page = pages[pages.length - 1];

    if (
      !page ||
      page.count === (pages.length === 1 ? firstPageSize : pageSize)
    ) {
      page = { key: group.key, groups: [], count: 0 };
      pages.push(page);
    }

    page.groups.push(group);
    page.count += group.rows.length;
  }

  return pages;
}
