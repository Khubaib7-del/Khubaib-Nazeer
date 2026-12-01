import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('content, navigation, accessible structure and a stable layout', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.url().includes('127.0.0.1:3100') && response.status() >= 400) errors.push(response.url())
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Designed with curiosity/i)
  await expect(page.locator('#work article')).toHaveCount(10)
  await expect(page.locator('#work h3').first()).toHaveText('Oxyn UI')
  await expect(page.locator('#certificates li')).toHaveCount(5)
  await expect(page.locator('#capabilities li')).toHaveCount(25)
  await expect(page.locator('main')).not.toContainText('TODO(khubaib)')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
  for (const name of ['Work', 'Capabilities', 'Certificates', 'Contact']) {
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name })).toBeVisible()
  }
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    window.scrollTo(0, 0)
  })
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.filter(entry => ['serious', 'critical'].includes(entry.impact ?? ''))).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(img => { img.loading = 'eager'; return img.decode() }))
  })
  expect(errors).toEqual([])
  await page.screenshot({ path: `docs/cinematic/screenshots/pr-01/${testInfo.project.name}.png` })
  await page.screenshot({ fullPage: true, path: `docs/cinematic/screenshots/pr-01/${testInfo.project.name}-full.png` })
})
