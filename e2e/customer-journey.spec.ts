import { expect, test } from '@playwright/test'

test('customer views shipments, downloads an invoice, and submits a support request', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Good morning, Olivia' })).toBeVisible()

  await page.getByRole('button', { name: 'Shipments' }).click()
  await page.getByRole('textbox', { name: 'Search shipments' }).fill('CAA-8241')
  await expect(page.getByText('Noah Williams')).toBeVisible()
  await expect(page.getByText('Sophia Chen')).not.toBeVisible()

  await page.getByRole('button', { name: 'Invoices' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download INV-2026-1094' }).click()
  expect((await download).suggestedFilename()).toBe('INV-2026-1094.txt')

  await page.getByRole('button', { name: 'Support' }).click()
  await page.getByRole('button', { name: '＋ New request' }).click()
  await page.getByLabel('Subject').fill('Delivery instructions')
  await page.getByLabel('Message').fill('Please contact me about the delivery details for my order.')
  await page.getByRole('button', { name: 'Submit request' }).click()
  await expect(page.getByRole('status')).toContainText('submitted successfully')
  await expect(page.getByText('Delivery instructions')).toBeVisible()
})
