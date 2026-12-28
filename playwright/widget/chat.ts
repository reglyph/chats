import { expect, type Page } from '@playwright/test';

export function chat(page: Page) {
  const field = page.getByRole('textbox', { name: 'Message', exact: true });
  const log = page.getByRole('log', { name: 'Messages' });

  return {
    log,
    rows: log.locator('[data-message-id]'),
    field,
    retry: page.getByRole('button', { name: 'Retry', exact: true }),
    async send(text: string) {
      await field.fill(text);
      await field.press('Enter');
      await expect(field).toHaveValue('');
    },
  };
}
