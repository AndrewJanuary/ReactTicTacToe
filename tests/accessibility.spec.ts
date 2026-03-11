import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe(('Tic Tac Toe Game A11Y Checks'), () => {
    test('initial page state is compliant with WCAG 2.1 AA standards', async ({ page }) => {
           // await page.goto('http://localhost:3000');
           await page.goto('https://d1i2gi3rbd2tki.cloudfront.net/');

        const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

        expect(accessibilityScanResults.violations).toEqual([]);

    });
});