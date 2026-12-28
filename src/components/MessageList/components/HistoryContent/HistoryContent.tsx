import * as React from 'react';
import { useChatSettings, useToday } from '../../../ChatProvider/index.js';
import type { Group } from '../../lib/groupMessages.js';
import type { timeline } from '../../lib/timeline.js';
import type { MessageListProps } from '../../types/common.js';
import type { Renderers } from '../../types/renderers.js';
import { HistoryPage } from '../../virtualization/components/HistoryPage/HistoryPage.js';
import { createPageObserver } from '../../virtualization/lib/pageObserver.js';
import { HistoryGroup } from '../HistoryGroup/HistoryGroup.js';

interface ContentProps extends Pick<
  MessageListProps,
  'formatDay' | 'dateSeparators' | 'messageAnimation'
> {
  history: ReturnType<typeof timeline>;
  options: Renderers;
  pinnedId?: string;
  pageChanged: () => void;
}

export const HistoryContent = React.memo(function HistoryContent(
  props: ContentProps,
) {
  const settings = useChatSettings();
  const { clock } = settings;
  const {
    history,
    options,
    pinnedId,
    pageChanged,
    formatDay,
    dateSeparators = settings.dateSeparators,
    messageAnimation = settings.messageAnimation,
  } = props;
  const { labels } = options;
  const observePage = React.useMemo(createPageObserver, []);
  const today = useToday(dateSeparators === 'relative' && !formatDay);
  const pinnedPage = React.useMemo(
    () =>
      pinnedId === undefined
        ? -1
        : history.pages?.findIndex((page) =>
            page.groups.some((group) =>
              group.rows.some((row) => row.id === pinnedId),
            ),
          ),
    [history.pages, pinnedId],
  );

  function dayLabel(iso: string) {
    if (formatDay) return formatDay(iso);
    if (dateSeparators === 'relative') {
      const difference = today - clock.day(iso);

      if (difference === 0) return labels.today;
      if (difference === 1) return labels.yesterday;
    }

    return clock.date(iso);
  }

  function renderGroup(group: Group) {
    return (
      <HistoryGroup
        key={group.key}
        group={group}
        options={options}
        day={
          group.startsDay && dateSeparators
            ? dayLabel(group.rows[0].createdAt)
            : null
        }
        animation={messageAnimation}
      />
    );
  }

  if (!history.pages) return <>{history.groups.map(renderGroup)}</>;

  return (
    <>
      {history.pages.map((page, index, pages) => (
        <HistoryPage
          key={page.key}
          observe={observePage}
          count={page.count}
          pinned={index >= pages.length - 2 || index === pinnedPage}
          onResize={pageChanged}
        >
          {() => page.groups.map(renderGroup)}
        </HistoryPage>
      ))}
    </>
  );
});
