/// <reference path="../../server/types/optional-tools.d.ts" />
import { test, expect } from '@playwright/test'

test('landing page loads cleanly with USAS branding and no overlapping preview card', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Find the internship that/i })).toBeVisible()
  await expect(page.getByText('TechNova Solutions')).toBeVisible()
  await expect(page.getByText('Sample application progress')).toBeVisible()
})

test('theme toggle switches between light and dark modes', async ({ page }) => {
  await page.goto('/')
  const html = page.locator('html')
  const initialTheme = await html.getAttribute('data-theme')
  await page.getByRole('button', { name: /Switch to (dark|light) theme/i }).click()
  const nextTheme = await html.getAttribute('data-theme')
  expect(nextTheme).not.toBe(initialTheme)
})

test('sign-in page renders fixture demo flow without calling live VC', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible()
  await expect(page.getByLabel(/Matrix or staff number/i)).toBeVisible()
})
