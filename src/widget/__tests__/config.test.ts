import { describe, expect, it, vi } from 'vitest';
import {
  appearance,
  configuration,
  fromTag,
  sameAppearance,
} from '../config/index.js';
import { checkedAdapter } from '../../adapters/custom/checkedAdapter.js';
import { composerLabels, widgetLabels } from '../constants/labels.js';
import type { SupportAdapter, WidgetOptions } from '../types/common.js';

const base = { widgetId: 'store', api: '/support' };
const signal = new AbortController().signal;
const context = { dialogId: 'a', signal };
const createdAt = '2026-12-01T10:15:00.000Z';
const file = {
  id: 'a',
  name: 'hello.txt',
  size: 2,
  kind: 'file' as const,
  url: '/hello',
};
const row = {
  id: 'm',
  seq: 1,
  version: 1,
  body: 'Hello',
  createdAt,
  senderId: 'agent',
  attachment: file,
};
const adapter: SupportAdapter = {
  idempotentSend: false,
  async openSession() {
    return { viewerId: 'v', dialogId: 'a' };
  },
  async history() {
    return { items: [row], before: null, after: '1' };
  },
  async changes() {
    return {
      items: [
        {
          id: 's',
          seq: 2,
          version: 1,
          body: 'Joined',
          kind: 'system',
          createdAt,
        },
      ],
      after: '2',
    };
  },
  async send() {
    return row;
  },
};

describe('classic tag and manual configuration', () => {
  it('normalizes the tag and merges partial updates without mutating its identity', () => {
    const config = configuration(
      fromTag({
        ...base,
        widgetId: ' store ',
        locale: 'en-gb',
        labels: '{"open":"Help"}',
      }),
    );

    expect(config.widgetId).toBe('store');
    expect(config.source).toBe(location.origin + '/support');
    const changed = appearance(
      { theme: 'dark', labels: { send: 'Post' } },
      config.appearance,
    );

    expect(changed).toEqual({
      theme: 'dark',
      locale: 'en-GB',
      labels: { open: 'Help', send: 'Post' },
    });
    expect(sameAppearance(config.appearance, changed)).toBe(false);
    expect(
      sameAppearance(
        config.appearance,
        appearance({ labels: { open: 'Help' } }),
      ),
    ).toBe(true);
    expect(() => fromTag({ ...base, labels: 'not JSON' })).toThrow(
      'INVALID_LABELS',
    );
    expect(() => fromTag({ ...base, theme: 'pink' })).toThrow('INVALID_THEME');
    expect(() => appearance({ ...base } as object)).toThrow(
      'INVALID_APPEARANCE',
    );
    expect(configuration({ widgetId: 'a', adapter }).source).toBe(adapter);
  });

  it.each([
    [{ widgetId: '' }, 'WIDGET_ID'],
    [{ widgetId: 'bad id' }, 'WIDGET_ID'],
    [{ theme: 'auto' }, 'THEME'],
    [{ locale: 'broken_locale' }, 'LOCALE'],
    [{ api: 'javascript:alert(1)' }, 'API'],
    [{ api: 'https://user:pass@store.invalid' }, 'API'],
    [{ api: 'https://store.invalid/?token=test' }, 'API'],
    [{ api: 'http://store.invalid' }, 'API'],
    [{ api: undefined }, 'SOURCE'],
    [{ adapter }, 'SOURCE'],
    [{ api: undefined, adapter: { ...adapter, send: null } }, 'ADAPTER'],
    [{ api: undefined, adapter: { ...adapter, upload: true } }, 'ADAPTER'],
    [{ labels: { send: '<i>Send</i>' } }, 'LABELS'],
    [{ labels: { bad: 'Unknown' } }, 'LABELS'],
    [{ labels: { open: 1 } }, 'LABELS'],
    [{ labels: [] }, 'LABELS'],
    [{ css: 'body{}' }, 'APPEARANCE'],
  ] as const)('rejects invalid options %#', (patch, code) => {
    expect(() => configuration({ ...base, ...patch } as WidgetOptions)).toThrow(
      'INVALID_' + code,
    );
  });

  it('interpolates labels as text and uses the policy limit', () => {
    const labels = composerLabels({
      ...widgetLabels,
      replyingTo: 'To {author}',
    });

    expect(labels.replyingTo('$&')).toBe('To $&');
    expect(
      labels.fileLimits({
        accept: ['text/plain'],
        maxFiles: 2,
        maxBytes: 1024,
      }),
    ).toBe('Up to 2 files · 1 KiB each');
    expect(labels.fileLimits({ accept: ['text/plain'], maxBytes: 7 })).toBe(
      '1 file · 7 B',
    );
  });
});

it('checks JS results before display and keeps optional methods optional', async () => {
  const valid = checkedAdapter(adapter);

  expect(valid.upload).toBeUndefined();
  expect(await valid.openSession({ signal, widgetId: 'store' })).toMatchObject({
    dialogId: 'a',
    viewerId: 'v',
  });
  expect((await valid.history({ ...context, limit: 30 })).items).toEqual([row]);
  expect((await valid.changes({ ...context, after: '1' })).items[0].kind).toBe(
    'system',
  );
  expect(
    await valid.send({ ...context, text: 'Hello', clientId: 'c' }),
  ).toEqual(row);
  const invalid = checkedAdapter({
    ...adapter,
    history: vi.fn().mockResolvedValue({
      items: [{ ...row, body: {} }],
      before: null,
      after: '1',
    }),
    download: vi.fn().mockResolvedValue('invalid'),
    upload: vi.fn().mockResolvedValue(file),
  });

  await expect(
    invalid.history({ ...context, limit: 30 }),
  ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  await expect(
    invalid.download!({ ...context, attachmentId: 'a' }),
  ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  expect(await invalid.upload!(new File(['hi'], 'hello.txt'), context)).toEqual(
    file,
  );
});
