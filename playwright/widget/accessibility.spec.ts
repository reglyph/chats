import { expect, test, type Page } from '@playwright/test';
import axe from 'axe-core';
import { api, chat } from '../e2e/chat';

async function audit(page: Page) {
  const result = await page.evaluate(async () => {
    const engine = (window as Window & { axe?: typeof axe }).axe!;
    const { violations, passes } = await engine.run('[data-rg-widget]', {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    });
    return {
      violations: violations.map(({ id, nodes }) => ({
        id,
        failures: nodes.map(({ target, failureSummary }) => ({
          target,
          failureSummary,
        })),
      })),
      contrast: passes.find((rule) => rule.id === 'color-contrast')?.nodes
        .length,
    };
  });
  expect(result.violations).toEqual([]);
  expect(result.contrast).toBeGreaterThan(0);
}

for (const theme of ['light', 'dark'] as const) {
  test(
    theme + ' widget can recover and send above a simulated mobile keyboard',
    async ({ page, browserName, context }, info) => {
      const room = [theme, browserName, info.repeatEachIndex].join('-');
      const view = chat(page);
      const launcher = page.locator('[part=launcher]');
      const panel = page.getByRole('dialog', { name: 'Support chat' });
      await page.setViewportSize({ width: 320, height: 640 });
      if (browserName === 'chromium')
        await page.addInitScript({ content: axe.source });
      await page.route(api + '/support/session', (route) => route.abort(), {
        times: 1,
      });
      await page.goto('/plain-html/?room=' + room);
      await page.evaluate(
        ({ room, theme }) => window.ReglyphChats!.get(room)!.update({ theme }),
        { room, theme },
      );
      await launcher.press('Enter');
      await expect(panel).toBeFocused();
      await expect(panel.getByRole('alert')).toHaveText(
        'Could not connect to support.',
      );
      if (browserName === 'chromium') await audit(page);
      await view.retry.press('Enter');
      await expect(view.rows).toHaveCount(30);
      await expect(view.log).toHaveAttribute('aria-live', 'off');
      const live = panel.locator(
        '[aria-live="polite"][aria-relevant="additions"]',
      );
      await expect(live).toBeEmpty();
      await view.field.fill('Can I collect it today?');
      await expect(view.log).toHaveAttribute('tabindex', '-1');
      await view.field.press('Alt+ArrowUp');
      const lastReply = view.log.getByRole('button', { name: 'Reply' }).last();
      await expect(lastReply).toBeFocused();
      await expect(lastReply).toHaveAttribute('tabindex', '-1');
      await page.keyboard.press('Escape');
      await expect(view.field).toBeFocused();
      await expect(view.field).toHaveValue('Can I collect it today?');
      if (browserName === 'chromium') await audit(page);

      // Mobile keyboards can shrink just the visual viewport, leaving the
      // layout viewport and 100vh unchanged. Also account for browser panning.
      await page.evaluate(() => {
        const viewport = window.visualViewport!;
        Object.defineProperties(viewport, {
          height: { value: 320, configurable: true },
          offsetTop: { value: 20, configurable: true },
        });
        viewport.dispatchEvent(new Event('resize'));
      });
      const send = panel.getByRole('button', { name: 'Send', exact: true });
      for (const control of [view.field, send]) {
        await expect
          .poll(() =>
            control.evaluate((node) => {
              const { top, bottom, left, right, width, height } =
                node.getBoundingClientRect();
              return (
                top >= 20 &&
                bottom <= 340 &&
                left >= 0 &&
                right <= 320 &&
                width >= 44 &&
                height >= 44
              );
            }),
          )
          .toBe(true);
      }
      await expect(view.field).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(view.rows.last()).toContainText('Can I collect it today?');
      await expect(live).toBeEmpty();
      const agent = await context.newPage();
      await agent.goto('/?view=http&identity=agent&room=' + room);
      await expect(chat(agent).rows.last()).toContainText(
        'Can I collect it today?',
      );
      await chat(agent).send('Yes, before 7 pm.');
      await expect(live).toHaveText('Yes, before 7 pm.');
      await expect(live.locator('span')).toHaveCount(1);
      await expect(view.field).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(launcher).toBeFocused();
    },
  );
}
