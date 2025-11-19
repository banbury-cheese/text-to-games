import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {
  test('should display the landing page', async ({ page }) => {
    await page.goto('/');

    // Check for main heading
    await expect(
      page.getByRole('heading', { name: /Transform Your Notes Into/i })
    ).toBeVisible();

    // Check for CTA buttons
    await expect(page.getByRole('button', { name: /Get Started/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Sign In/i })).toBeVisible();
  });

  test('should display game cards', async ({ page }) => {
    await page.goto('/');

    // Check for game cards
    await expect(page.getByText('Flashcards')).toBeVisible();
    await expect(page.getByText('Matching')).toBeVisible();
    await expect(page.getByText('Quiz')).toBeVisible();
  });

  test('should navigate to signup', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /Get Started/i }).click();

    await expect(page).toHaveURL('/signup');
  });

  test('should navigate to login', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /Sign In/i }).click();

    await expect(page).toHaveURL('/login');
  });
});
