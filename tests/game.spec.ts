import { test, expect } from '@playwright/test';

test.describe(('Tic Tac Toe Game'), () => {
    test('initial page state', async ({ page }) => {
        // await page.goto('http://localhost:3000');
        await page.goto('https://d1i2gi3rbd2tki.cloudfront.net/');

        await expect(page.getByText('Next player: X - Player X')).toBeVisible();
        await expect(page.getByText('Go to game start')).toBeVisible();
        await expect(page.getByText('Edit Player Names')).toBeVisible();

        // Returns a locator object for all buttons (squares) rather than a the actual DOM elements
        const squares = page.getByTestId('square');
        await expect(squares).toHaveCount(9);

        // Locators don't have a forEach method, so we use a for loop
        for (let i = 0; i < 9; i++) {
            await expect(squares.nth(i)).toHaveText('');
        }

        // Alternative - Get all elements at once, convert to concrete array and iterate
        const allSquares =  await page.getByTestId('square').all();
        for (const square of allSquares) {
            await expect(square).toHaveText('');
        }

    });
});