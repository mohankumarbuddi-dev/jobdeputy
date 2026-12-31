import { expect, test } from '@playwright/test';
import {
  expectNoAccessibilityViolations,
  expectNoHorizontalScroll,
  transitionsDone,
} from './checks.ts';

test('the local bell shows a compact preview and View all opens the centered screen', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto('/?demo&notifications-demo');
  await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();

  const bell = page.locator('button[aria-label^="Notifications,"]');
  const preview = page.getByRole('dialog', { name: 'Recent notifications' });
  const panel = page.getByRole('dialog', { name: 'Notifications' });
  await expect(panel).toHaveCount(0);
  await bell.click();
  await expect(preview).toBeVisible();
  await expect(preview.getByText('Interview invitation from Lumen')).toBeVisible();
  await expect(preview.getByText('12 new jobs match your profile')).toBeVisible();
  await expect(preview.getByText('New recruitment drive')).toBeVisible();
  await expect(preview.getByText('Application submitted')).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await transitionsDone(page);
  await expectNoAccessibilityViolations(page);

  const bellBox = await bell.boundingBox();
  const previewBox = await preview.boundingBox();
  if (!bellBox || !previewBox) throw new Error('The bell or preview has no box.');
  expect(previewBox.y).toBeGreaterThanOrEqual(bellBox.y + bellBox.height);
  expect(previewBox.width).toBeLessThanOrEqual(360);
  const profileRight = await bell.evaluate(
    (element) => element.nextElementSibling?.getBoundingClientRect().right,
  );
  if (profileRight === undefined) throw new Error('The profile button has no box.');
  expect(Math.abs(previewBox.x + previewBox.width - profileRight)).toBeLessThanOrEqual(12);

  await preview.getByRole('button', { name: 'View all notifications' }).click();
  await expect(panel).toBeVisible();
  await expect(preview).toHaveCount(0);
  await expect(panel.getByText('Sample preview · No account data is loaded')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await transitionsDone(page);
  await expectNoAccessibilityViolations(page);

  const viewport = page.viewportSize();
  const box = await panel.boundingBox();
  if (!viewport || !box) throw new Error('The notification panel has no viewport or box.');
  expect(Math.abs(box.x - (viewport.width - box.width) / 2)).toBeLessThanOrEqual(2);
  expect(Math.abs(box.y - (viewport.height - box.height) / 2)).toBeLessThanOrEqual(2);

  await panel.getByRole('button', { name: 'Mark as read' }).first().click();
  await expect(bell).toHaveAttribute('aria-label', /urgent task open/);
  await panel.getByRole('button', { name: 'Complete sample To-do' }).click();
  await expect(bell).not.toHaveAttribute('aria-label', /urgent task open/);

  await panel.getByRole('tab', { name: 'Organization' }).click();
  await expect(panel.getByText('New recruitment drive')).toBeVisible();
  await expect(panel.getByText('Interview invitation from Lumen')).toHaveCount(0);
  await panel.getByRole('checkbox', { name: 'Organization member' }).uncheck();
  await expect(panel.getByRole('tab', { name: 'Organization' })).toHaveCount(0);
  await panel.getByRole('button', { name: 'Close notifications' }).click();
  await expect(bell).toBeFocused();

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await bell.click();
  await expect(preview).toHaveAttribute('data-mode', 'night');
  await preview.getByRole('button', { name: 'View all notifications' }).click();
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toHaveAttribute(
    'data-mode',
    'night',
  );
  await page.getByText('View all notifications', { exact: true }).waitFor({ state: 'detached' });
  await expectNoAccessibilityViolations(page);
});

test('filtered read actions keep keyboard focus and the preview close target is touch sized', async ({
  page,
}) => {
  await page.goto('/?demo&notifications-demo');
  await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();

  const bell = page.locator('button[aria-label^="Notifications,"]');
  await bell.click();
  const preview = page.getByRole('dialog', { name: 'Recent notifications' });
  const close = preview.getByRole('button', { name: 'Close notification preview' });
  const closeBox = await close.boundingBox();
  if (!closeBox) throw new Error('The preview close button has no box.');
  expect(closeBox.width).toBeGreaterThanOrEqual(44);
  expect(closeBox.height).toBeGreaterThanOrEqual(44);

  await preview.getByRole('button', { name: 'View all notifications' }).click();
  const panel = page.getByRole('dialog', { name: 'Notifications' });
  const unreadOnly = panel.getByRole('checkbox', { name: 'Unread only' });
  await unreadOnly.check();
  await panel.getByRole('button', { name: 'Mark as read' }).first().focus();
  await page.keyboard.press('Enter');
  await expect(unreadOnly).toBeFocused();
  await panel.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(unreadOnly).toBeFocused();
  await expect(panel.getByText('Nothing in this view')).toBeVisible();
});
