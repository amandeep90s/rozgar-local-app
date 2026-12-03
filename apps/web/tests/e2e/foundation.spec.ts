import { expect, test } from '@playwright/test';

test('shows the running API status on the home page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('RozgarLocal');
  await expect(page.getByRole('heading', { name: /connecting local people/i })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('API status: Available');
});

test('home offers job discovery in a full-width responsive layout', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Find work near you' })).toBeVisible();
    const search = page.getByRole('form', { name: 'Find work near you' });
    await expect(search.getByLabel('Job title or keyword')).toBeEnabled();
    await expect(search.getByLabel('State', { exact: true })).toBeEnabled();
    await expect(search.getByRole('button', { name: 'Search jobs' })).toBeEnabled();
    await expect(page.getByRole('heading', { name: 'Connect with local talent' })).toBeVisible();
    const main = await page.locator('main').boundingBox();
    const documentWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(main?.width).toBe(documentWidth);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
});

test('home search submits keyword and selected location to job search', async ({ page }) => {
  await page.route('**/jobs?*', async (route) => {
    await route.fulfill({ contentType: 'text/html', body: '<title>Search received</title>' });
  });
  await page.goto('/');
  const search = page.getByRole('form', { name: 'Find work near you' });
  await search.getByLabel('Job title or keyword').fill('driver & helper');
  await search.getByLabel('State', { exact: true }).click();
  await page.getByRole('option', { name: 'Punjab', exact: true }).click();
  await search.getByLabel('City', { exact: true }).click();
  await page.getByRole('option', { name: 'Ludhiana', exact: true }).click();
  await search.getByRole('button', { name: 'Search jobs' }).click();
  await expect(page).toHaveTitle('Search received');

  const url = new URL(page.url());
  expect(url.pathname).toBe('/jobs');
  expect(url.searchParams.get('keyword')).toBe('driver & helper');
  expect(url.searchParams.get('stateName')).toBe('Punjab');
  expect(url.searchParams.get('cityName')).toBe('Ludhiana');
});

test('changing the home search state clears the selected city', async ({ page }) => {
  await page.route('**/jobs?*', async (route) => {
    await route.fulfill({ contentType: 'text/html', body: '<title>Search received</title>' });
  });
  await page.goto('/');
  const search = page.getByRole('form', { name: 'Find work near you' });
  await search.getByLabel('State', { exact: true }).click();
  await page.getByRole('option', { name: 'Punjab', exact: true }).click();
  await search.getByLabel('City', { exact: true }).click();
  await page.getByRole('option', { name: 'Ludhiana', exact: true }).click();
  await search.getByLabel('State', { exact: true }).click();
  await page.getByRole('option', { name: 'Haryana', exact: true }).click();
  await search.getByRole('button', { name: 'Search jobs' }).click();
  await expect(page).toHaveTitle('Search received');

  const params = new URL(page.url()).searchParams;
  expect(params.get('stateName')).toBe('Haryana');
  expect(params.get('cityName')).toBe('');
});

test('the shared footer follows content and reaches the viewport bottom', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 2200 },
    { width: 390, height: 640 },
  ]) {
    await page.setViewportSize(viewport);
    for (const path of ['/', '/login', '/register', '/forgot-password', '/reset-password']) {
      await page.goto(path);
      const footer = page.getByRole('contentinfo');
      await expect(footer).toHaveCount(1);
      await expect(footer.getByRole('link', { name: 'How it works' })).toHaveAttribute(
        'href',
        '/#how-it-works',
      );
      const layout = await footer.evaluate((element) => {
        const footerBox = element.getBoundingClientRect();
        const mainBox = document.querySelector('main')?.getBoundingClientRect();
        if (!mainBox) throw new Error('Main content is missing');
        return {
          footerTop: footerBox.top + window.scrollY,
          footerBottom: footerBox.bottom + window.scrollY,
          mainBottom: mainBox.bottom + window.scrollY,
          pageBottom: Math.max(document.documentElement.scrollHeight, window.innerHeight),
          position: getComputedStyle(element).position,
        };
      });
      expect(layout.position).not.toBe('fixed');
      expect(layout.footerTop).toBeGreaterThanOrEqual(layout.mainBottom - 1);
      expect(Math.abs(layout.footerBottom - layout.pageBottom)).toBeLessThan(2);
    }
  }
});

test('switches languages, preserves the URL, and remembers the selection', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.getByRole('button', { name: 'Language' }).click();
  await expect(page.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await page.getByRole('menuitemradio', { name: 'ਪੰਜਾਬੀ' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pa');
  await expect(
    page.getByRole('heading', { name: 'ਸਥਾਨਕ ਲੋਕਾਂ ਨੂੰ ਰੁਜ਼ਗਾਰ ਦੇ ਮੌਕਿਆਂ ਨਾਲ ਜੋੜਨਾ' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ਆਪਣੇ ਨੇੜੇ ਕੰਮ ਲੱਭੋ' })).toBeVisible();
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'ਸਥਾਨਕ ਲੋਕਾਂ ਨੂੰ ਰੁਜ਼ਗਾਰ ਦੇ ਮੌਕਿਆਂ ਨਾਲ ਜੋੜਨਾ।',
  );
  await expect(page.getByRole('button', { name: 'ਥੀਮ ਬਦਲੋ' })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pa');
  await page.getByRole('button', { name: 'ਭਾਸ਼ਾ' }).click();
  await expect(page.getByRole('menuitemradio', { name: 'ਪੰਜਾਬੀ' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await page.getByRole('menuitemradio', { name: 'हिन्दी' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(
    page.getByRole('heading', { name: 'स्थानीय लोगों को रोज़गार के अवसरों से जोड़ना' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'अपने पास काम खोजें' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'थीम बदलें' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('API स्थिति: उपलब्ध');

  await page.getByRole('button', { name: 'भाषा' }).click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('terms and privacy show product-specific sections and pending review in all supported languages', async ({
  page,
  context,
}) => {
  for (const locale of [
    {
      code: 'en',
      terms: 'Job seekers and employers',
      privacy: 'Profile and contact visibility',
      draft: 'Draft policy',
      review: 'Legal review',
      termsDetail: 'Withdrawal is final',
      privacyDetail: 'Uploaded seeker photos are public Cloudinary images',
    },
    {
      code: 'hi',
      terms: 'नौकरी खोजने वाले और नियोक्ता',
      privacy: 'प्रोफ़ाइल और संपर्क दृश्यता',
      draft: 'नीति का मसौदा',
      review: 'कानूनी समीक्षा',
      termsDetail: 'वापसी अंतिम है',
      privacyDetail: 'अपलोड की गई फ़ोटो Cloudinary पर सार्वजनिक होती है',
    },
    {
      code: 'pa',
      terms: 'ਨੌਕਰੀ ਲੱਭਣ ਵਾਲੇ ਅਤੇ ਰੁਜ਼ਗਾਰਦਾਤਾ',
      privacy: 'ਪ੍ਰੋਫਾਈਲ ਅਤੇ ਸੰਪਰਕ ਦੀ ਦਿੱਖ',
      draft: 'ਨੀਤੀ ਦਾ ਮਸੌਦਾ',
      review: 'ਕਾਨੂੰਨੀ ਸਮੀਖਿਆ',
      termsDetail: 'ਵਾਪਸੀ ਅੰਤਿਮ ਹੈ',
      privacyDetail: 'ਅੱਪਲੋਡ ਕੀਤੀਆਂ ਫੋਟੋਆਂ Cloudinary ਉੱਤੇ ਜਨਤਕ ਹਨ',
    },
  ]) {
    await context.addCookies([
      { name: 'rozgarlocal_locale', value: locale.code, url: 'http://127.0.0.1:3000' },
    ]);
    for (const [path, heading] of [
      ['/terms', locale.terms],
      ['/privacy', locale.privacy],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: new RegExp(heading) })).toBeVisible();
      await expect(page.getByText(locale.draft, { exact: false })).toHaveCount(0);
      await expect(page.getByRole('note')).toContainText(locale.review);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    }
    await page.goto('/terms');
    await expect(page.getByText(locale.termsDetail, { exact: false })).toBeVisible();
    await page.goto('/privacy');
    await expect(page.getByText(locale.privacyDetail, { exact: false })).toBeVisible();
  }
});

test('falls back to English for an unsupported cookie', async ({ page, context }) => {
  await context.addCookies([
    { name: 'rozgarlocal_locale', value: 'unsupported', url: 'http://127.0.0.1:3000' },
  ]);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('button', { name: 'Language' }).click();
  await expect(page.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
});

test('reports a failed language change and keeps the current locale', async ({ page }) => {
  await page.goto('/');
  await page.route('**/*', async (route) => {
    if (route.request().method() === 'POST') {
      await route.abort();
    } else {
      await route.continue();
    }
  });
  await page.getByRole('button', { name: 'Language' }).click();
  await page.getByRole('menuitemradio', { name: 'हिन्दी' }).click();
  await expect(page.getByRole('alert')).toHaveText('Could not change language. Please try again.');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('allows changing the language with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Language' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitemradio', { name: 'हिन्दी' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('changes the language using a language button', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'हिन्दी' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(
      page.getByRole('heading', { name: 'स्थानीय लोगों को रोज़गार के अवसरों से जोड़ना' }),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  });
});
