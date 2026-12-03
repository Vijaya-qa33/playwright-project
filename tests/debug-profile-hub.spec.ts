import { test } from '@playwright/test';
import path from 'node:path';

const authStatePath = path.resolve(
  process.cwd(),
  'playwright',
  '.auth',
  'amazon.json'
);

test.use({
  storageState: authStatePath
});

test('Debug Amazon Profile Hub storage state', async ({ page, context }) => {
  await page.goto('https://www.amazon.in', {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });

  console.log('Initial URL:', page.url());
  console.log('Initial page title:', await page.title());

  await page.goto(
    'https://www.amazon.in/slc/hub?disablePicker=1&shoppingAs=1',
    {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    }
  );
  await page.waitForTimeout(5000);

  const finalUrl = page.url();
  const pageTitle = await page.title();
  const pageContent = await page.locator('body').innerText();
  const containsSignIn = /sign\s*in/i.test(pageContent);

  console.log('Final URL:', finalUrl);
  console.log('Final page title:', pageTitle);
  console.log('Page content contains "Sign In":', containsSignIn);

  const amazonCookies = await context.cookies('https://www.amazon.in');
  console.log(
    'Amazon cookies (values redacted):',
    JSON.stringify(
      amazonCookies.map(cookie => ({
        name: cookie.name,
        domain: cookie.domain,
        path: cookie.path,
        expires: cookie.expires,
        httpOnly: cookie.httpOnly,
        secure: cookie.secure,
        sameSite: cookie.sameSite
      })),
      null,
      2
    )
  );

  if (new URL(finalUrl).pathname.includes('/ap/signin')) {
    console.log('StorageState session is not authorized for Profile Hub');
  }
});
