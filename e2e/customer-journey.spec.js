const { expect, test } = require('../frontend/node_modules/@playwright/test');

test.describe('CAA Logistics End-to-End Customer Portal', () => {
  test('customer signs in, books shipment, inspects timeline, pays and downloads invoice, replies to support, and updates profile', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Auth screen -> 1-click Demo Login
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await page.getByRole('button', { name: /Continue as Olivia Martin/i }).click();
    await expect(page.getByRole('heading', { name: 'Good morning, Olivia' })).toBeVisible();

    // 2. Book a new shipment from Overview / Shipments
    await page.getByRole('button', { name: 'Book shipment' }).click();
    await page.getByLabel('Recipient name').fill('Clara Kent');
    await page.getByLabel('Delivery street address').fill('400 Congress Ave');
    await page.getByLabel('City, State & ZIP').fill('Austin, TX 78701');
    await page.getByLabel('Total weight').fill('4.2 kg');
    await page.getByRole('button', { name: 'Confirm booking' }).click();

    await expect(page.getByRole('status')).toContainText('booked successfully');
    await expect(page.getByText('Clara Kent')).toBeVisible();

    // 3. Search shipments & open live timeline Details modal
    await page.getByRole('textbox', { name: 'Search shipments' }).fill('CAA-8241');
    await expect(page.getByText('Noah Williams')).toBeVisible();
    await expect(page.getByText('Sophia Chen')).not.toBeVisible();
    await page.getByRole('button', { name: 'Details' }).first().click();
    await expect(page.getByRole('heading', { name: /CAA-8241/ })).toBeVisible();
    await expect(page.getByText('Tracking timeline')).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();

    // 4. Invoices: download receipt & pay invoice
    await page.getByRole('button', { name: 'Invoices' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download INV-2026-1094' }).click();
    expect((await downloadPromise).suggestedFilename()).toBe('INV-2026-1094.txt');

    await page.getByRole('button', { name: 'Pay INV-2026-1094' }).click();
    await page.getByRole('button', { name: /Pay \$748\.50/ }).click();
    await expect(page.getByRole('status')).toContainText('Payment confirmed for INV-2026-1094');

    // 5. Support: create ticket, open conversation thread, and reply
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: /Support/i }).click();
    await page.getByRole('button', { name: '＋ New request' }).click();
    await page.getByLabel('Subject').fill('Delivery instructions update');
    await page.getByLabel('Message').fill('Please contact me about the delivery details for my order.');
    await page.getByRole('button', { name: 'Submit request' }).click();
    await expect(page.getByRole('status')).toContainText('submitted successfully');
    await expect(page.getByText('Delivery instructions update')).toBeVisible();

    await page.getByText('Delivery instructions update').click();
    await page.getByLabel('Add reply').fill('Side gate is unlocked until 6 PM.');
    await page.getByRole('button', { name: 'Send reply' }).click();
    await expect(page.getByText('Side gate is unlocked until 6 PM.')).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();

    // 6. Notifications bell & Account settings & Logout
    await page.getByRole('button', { name: 'Notifications' }).click();
    await expect(page.getByRole('region', { name: 'Notifications' })).toBeVisible();

    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Account', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Account & Preferences' })).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  });
});
