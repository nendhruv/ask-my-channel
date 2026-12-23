import { expect, test, type Page } from '@playwright/test';

// A stand-in for AI Wallet. Only the model is simulated: it searches with the visitor's question, then
// cites the first two moments it reads. The MCP server, the tool loop and the link guard are the real ones.
async function installWallet(page: Page) {
  await page.addInitScript(() => {
    const link = { connected: true, providerName: 'Test model', model: 'test' };
    const textOf = (c: unknown): string => (typeof c === 'string' ? c : (c as { text?: string }[]).map((p) => p.text ?? '').join(''));
    (window as unknown as Record<string, unknown>).aiwallet = {
      isAIWallet: true,
      host: 'extension',
      onLink: () => () => {},
      request: async (method: string, params: any, onEvent?: (e: unknown) => void) => {
        if (method !== 'chat') return link;
        onEvent?.({ kind: 'start', providerName: 'Test model', model: 'test' });
        const last = params.messages.at(-1);
        if (last.role !== 'tool') {
          return { finishReason: 'toolCalls', model: 'test', message: { role: 'assistant', content: '', toolCalls: [{ id: `c${Date.now()}`, name: 'search_videos', arguments: { query: textOf(last.content).slice(0, 300) } }] } };
        }
        const urls = [...textOf(last.content).matchAll(/"timestamp":"([\d:]+)","url":"([^"]+)"/g)].slice(0, 2);
        const content = urls.length ? `He covers this at ${urls.map(([, t, u]) => `[${t}](${u})`).join(' and ')}.` : 'The videos do not cover that.';
        for (const word of content.split(/(?<= )/)) onEvent?.({ kind: 'text', delta: word });
        return { finishReason: 'stop', model: 'test', message: { role: 'assistant', content } };
      },
    };
  });
}

const watch = (page: Page) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    const { url } = m.location();
    // The SDK first offers a newer MCP revision (400) and an event stream (405), then goes on without them.
    const negotiation = url.endsWith('/api/mcp') && /status of (400|405)/.test(m.text());
    if (m.type() === 'error' && !negotiation && !url.includes('youtube')) problems.push(`${m.text()} ${url}`);
  });
  return problems;
};

test('answers with moments that play at the right second', async ({ page }, info) => {
  const problems = watch(page);
  await installWallet(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'What does an AI receptionist cost to run?' }).click();
  const cards = page.locator('.moments button');
  await expect(cards).toHaveCount(2);
  await expect(page.locator('.mark')).toHaveCount(2);
  await expect(cards.first()).toContainText('AI Receptionist');
  const still = cards.first().locator('img');
  await still.scrollIntoViewIfNeeded();
  await expect.poll(() => still.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.screenshot({ path: `test-results/answer-${info.project.name}.png`, fullPage: true });

  const time = await cards.first().locator('.time').innerText();
  const [m, s] = time.split(':').map(Number);
  await cards.first().click();
  await expect(page.locator('iframe.player')).toHaveAttribute('src', new RegExp(`start=${m * 60 + s}&`));
  await expect(page.locator('iframe.player')).toBeInViewport();
  expect(problems).toEqual([]);
});

test('a timestamp link in the answer plays on the page', async ({ page }) => {
  await installWallet(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'What is MCP, in plain words?' }).click();
  await page.locator('.ask a[href*="youtube.com/watch"]').first().click();
  await expect(page.locator('iframe.player')).toBeVisible();
  await expect(page).toHaveURL('/');
});

test('says so when the videos do not cover the question', async ({ page }) => {
  await installWallet(page);
  await page.goto('/');
  await page.getByPlaceholder('Ask the videos a question').fill('zebra xylophone');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('The videos do not cover that.')).toBeVisible();
  await expect(page.locator('.moments')).toHaveCount(0);
});

test('without a wallet, the page loads clean and fits the screen', async ({ page }, info) => {
  const problems = watch(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `test-results/visitor-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(problems).toEqual([]);
});
