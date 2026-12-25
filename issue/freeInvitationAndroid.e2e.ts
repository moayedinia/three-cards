// The invitation after the free answers, in Chrome on Android, for each answer to Chrome's prompt about other apps:
// before the prompt it says to tap Allow, and after Block it says how to allow the site, as the connection step does.

import { devices, expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { asVisitorBrowser, playFreeAnswers, SITE_KEY } from './playedGateway.ts';

test.use({ ...devices['Pixel 7'] });

async function playLoopbackAccess(page: Page, state: string): Promise<void> {
  await page.addInitScript((initial) => {
    const status = Object.assign(new EventTarget(), { state: initial });
    const query = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = (descriptor) => (descriptor.name as string) === 'loopback-network'
      ? Promise.resolve(status as unknown as PermissionStatus) : query(descriptor);
  }, state);
}

async function openInvitation(page: Page, access: string) {
  await playFreeAnswers(page.context(), { left: 0 });
  await asVisitorBrowser(page);
  await playLoopbackAccess(page, access);
  await page.goto(`/?module=inline&siteKey=${SITE_KEY}`);
  await page.getByRole('textbox', { name: 'Ask a question' }).fill('A calm book');
  await page.getByRole('button', { name: 'Send' }).click();
  const invitation = page.locator('.aic-invite');
  await expect(invitation).toBeVisible();
  console.log(`[${access}]`, JSON.stringify(await invitation.innerText()));
  if (process.env.SHOT) {
    await page.waitForTimeout(600);
    await invitation.screenshot({ path: `${process.env.SHOT}-${access}.png`, animations: 'disabled' });
  }
  return invitation;
}

test('after Block, the invitation says how to allow the site', async ({ page }) => {
  const invitation = await openInvitation(page, 'denied');
  await expect(invitation).toContainText('Site controls, then Permissions, and allow Apps on device');
});

test('before the prompt, the invitation says to tap Allow', async ({ page }) => {
  const invitation = await openInvitation(page, 'prompt');
  await expect(invitation.getByRole('button', { name: 'Use TensorPass' })).toBeVisible();
  await expect(invitation).toContainText('tap Allow');
});
