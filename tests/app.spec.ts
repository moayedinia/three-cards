// The page on a phone sized screen with a played wallet, so every state runs without an AI account.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const ANSWER = ['The Last Ferry', 'Salt', 'Low Tide'].map((title) =>
  `Title: ${title}\nHook: Ines wants to leave the island before the storm.\nTwist: The ferry sank years ago.`).join('\n\n');

type Play = 'approve' | 'decline' | 'fail once' | 'slow' | 'prose';

async function playWallet(page: Page, play: Play, connected = false) {
  await page.addInitScript(({ how, answer, start }) => {
    const link = { connected: true, providerName: 'Claude', model: 'claude-haiku-5-5' };
    let failed = false;
    let linked = start;
    Object.assign(window, { asked: [] as string[], aiwallet: {
      isAIWallet: true, host: 'extension', onLink: () => () => {},
      async request(method: string, params: any, onEvent: any, signal?: AbortSignal) {
        if (method === 'status') return linked ? link : { connected: false };
        if (method === 'connect') {
          if (how === 'decline') throw Object.assign(new Error('Declined'), { status: 403, reason: 'declined' });
          linked = true;
          return link;
        }
        if (method !== 'chat') return {};
        const question = params.messages.at(-1).content as string;
        (window as any).asked.push(question);
        if (how === 'fail once' && !failed) {
          failed = true;
          throw Object.assign(new Error('Busy'), { status: 429, code: 'account_limit' });
        }
        onEvent?.({ kind: 'start', providerName: 'Claude', model: link.model });
        const text = how === 'prose' ? 'I would rather talk about boats.'
          : question.startsWith('Write') ? 'The horn sounded twice.' : answer;
        for (const piece of text.match(/[\s\S]{1,40}/g)!) {
          await new Promise((next) => setTimeout(next, how === 'slow' ? 250 : 5));
          if (signal?.aborted) throw signal.reason;
          onEvent?.({ kind: 'text', delta: piece });
        }
        return { message: { role: 'assistant', content: text }, finishReason: 'stop', model: link.model };
      },
    } });
  }, { how: play, answer: ANSWER, start: connected });
}

const idea = (page: Page) => page.getByLabel('Your idea');
const dealButton = (page: Page) => page.getByRole('button', { name: 'Deal three cards' });
const shot = (page: Page, name: string) => process.env.SHOTS
  ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }) : undefined;

async function dealOne(page: Page) {
  await page.goto('/');
  await idea(page).fill('A lighthouse keeper gets a letter from herself');
  await dealButton(page).click();
}

test('no wallet: the visitor is told how to connect and keeps the idea after a reload', async ({ page }) => {
  await dealOne(page);
  await expect(page.getByText('Your idea is saved and goes out once you connect.')).toBeVisible();
  await shot(page, 'no-wallet');
  await page.getByRole('button', { name: 'Connect your AI' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.reload();
  await expect(idea(page)).toHaveValue('A lighthouse keeper gets a letter from herself');
});

test('an idea sent before connecting goes out once, and a card opens into a scene', async ({ page }) => {
  await playWallet(page, 'approve');
  await dealOne(page);
  await page.getByRole('button', { name: 'Connect your AI' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /connect/i }).first().click();
  await expect(page.locator('.card')).toHaveCount(3);
  await expect(page.getByText('Written by your Claude account')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Write the opening' })).toHaveCount(3);
  await shot(page, 'cards');
  await page.getByRole('button', { name: 'Write the opening' }).nth(1).click();
  await expect(page.locator('.scene')).toContainText('The horn sounded twice.');
  await expect(page.locator('.scene h2')).toHaveText('Salt');
  expect(await page.evaluate(() => (window as any).asked.length)).toBe(2);
});

test('declined: the page says nothing was sent and keeps the idea', async ({ page }) => {
  await playWallet(page, 'decline');
  await dealOne(page);
  await page.getByRole('button', { name: 'Connect your AI' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /connect/i }).first().click();
  await expect(page.getByText('You said no, so nothing was sent')).toBeAttached();
  await expect(idea(page)).toHaveValue(/lighthouse/);
  expect(await page.evaluate(() => (window as any).asked)).toEqual([]);
  await shot(page, 'declined');
});

test('loading: the page says it is working, and Stop keeps what was written', async ({ page }) => {
  await playWallet(page, 'slow', true);
  await dealOne(page);
  await expect(page.getByText('Dealing your cards…')).toBeVisible();
  await expect(page.locator('.card').first()).toContainText('The Last Ferry');
  await shot(page, 'loading');
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByText('Stopped. What was written stays here.')).toBeVisible();
  await expect(page.locator('.card').first()).toContainText('The Last Ferry');
});

test('error: the page says why, and Try again deals the cards', async ({ page }) => {
  await playWallet(page, 'fail once', true);
  await dealOne(page);
  await expect(page.getByRole('alert')).toBeVisible();
  await shot(page, 'error');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.card')).toHaveCount(3);
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('an answer that holds no cards is explained', async ({ page }) => {
  await playWallet(page, 'prose', true);
  await dealOne(page);
  await expect(page.getByRole('alert')).toContainText('cannot read');
});

test('fits a 320 pixel phone with buttons big enough to tap', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await playWallet(page, 'approve', true);
  await dealOne(page);
  await expect(page.getByRole('button', { name: 'Write the opening' })).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  for (const button of await page.locator('main button').all()) {
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});
