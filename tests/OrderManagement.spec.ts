import { test, expect } from '@playwright/test';
import type { Locator } from '@playwright/test';
import path from 'node:path';
import { OrderManagementPage } from '../pages/OrderManagementPage';

const authStatePath = path.resolve(
  process.cwd(),
  'playwright',
  '.auth',
  'amazon.json'
);
const noOrdersAuthStatePath = process.env.AMAZON_NO_ORDERS_STORAGE_STATE;
const secondAccountAuthStatePath =
  process.env.AMAZON_SECOND_ACCOUNT_STORAGE_STATE;

test.use({
  storageState: authStatePath
});

test('TC_OM_001 - Verify user can navigate to Your Orders page', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await expect(orderManagementPage.yourOrdersHeading).toBeVisible();
});

test('TC_OM_002 - Verify all previous orders are displayed', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2025');
  await expect(orderManagementPage.orderCards.first()).toBeVisible();
  expect(await orderManagementPage.orderCards.count()).toBeGreaterThan(0);
});

test('TC_OM_003 - Verify user can view individual order details', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2026');
  await orderManagementPage.openOrderDetails(
    orderManagementPage.orderCards.first()
  );
  await expect(orderManagementPage.orderDetailsHeading).toBeVisible();
});

test('TC_OM_004 - Verify order status is displayed correctly', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2026');
  await orderManagementPage.openOrderDetails(
    orderManagementPage.orderCards.first()
  );
  await expect(orderManagementPage.deliveredStatusHeading).toBeVisible();
});

test('TC_OM_005 - Verify user can track an order', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();

  let trackableOrder: Locator | null = null;
  for (const year of ['2026', '2025', '2024'] as const) {
    await orderManagementPage.filterOrdersByYear(year);
    trackableOrder = await orderManagementPage.findOrderWithAction(/track package/i);
    if (trackableOrder) {
      break;
    }
  }

  if (!trackableOrder) {
    test.skip(
      true,
      'BLOCKED: No trackable order exists in the authorized account history for 2024–2026.'
    );
    return;
  }

  await expect(
    orderManagementPage.getOrderActionControl(
      trackableOrder,
      /track package/i
    )
  ).toBeVisible();
});

test('TC_OM_006 - Verify user can filter orders by time period', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2025');
  await expect(orderManagementPage.timeFilter).toHaveValue('year-2025');
  await expect(orderManagementPage.orderCards.first()).toBeVisible();
});

test('TC_OM_007 - Verify user can search for a specific order', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2026');
  const orderNumber = await orderManagementPage.getOrderNumber(
    orderManagementPage.orderCards.first()
  );
  await orderManagementPage.searchOrders(orderNumber);
  await expect(page).toHaveURL(/\/your-orders\/search\//);
  await expect(orderManagementPage.searchResultsHeading).toContainText(orderNumber);
  await expect(orderManagementPage.searchResultOrderDetailsLink).toHaveAttribute(
    'href',
    new RegExp(`orderID=${orderNumber}`)
  );
});

test('TC_OM_008 - Verify user can view cancelled orders', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2025');
  const cancelledOrder = orderManagementPage.getCancelledOrderCards().first();
  await expect(cancelledOrder).toBeVisible();
  await orderManagementPage.openOrderDetails(cancelledOrder);
  await expect(orderManagementPage.cancelledStatusHeading).toBeVisible();
});

test('TC_OM_009 - Verify user can cancel an eligible order', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  let eligibleOrder: Locator | null = null;
  for (const year of ['2026', '2025', '2024'] as const) {
    await orderManagementPage.filterOrdersByYear(year);
    eligibleOrder = await orderManagementPage.findOrderWithAction(/cancel items/i);
    if (eligibleOrder) {
      break;
    }
  }

  if (!eligibleOrder) {
    test.skip(
      true,
      'BLOCKED: No cancellation-eligible order exists in the authorized account history for 2024–2026.'
    );
    return;
  }

  await expect(
    orderManagementPage.getOrderActionControl(eligibleOrder, /cancel items/i)
  ).toBeVisible();
});

test('TC_OM_010 - Verify user can initiate a return for an eligible order', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  let eligibleOrder: Locator | null = null;
  for (const year of ['2026', '2025', '2024'] as const) {
    await orderManagementPage.filterOrdersByYear(year);
    eligibleOrder = await orderManagementPage.findOrderWithAction(
      /return or replace items/i
    );
    if (eligibleOrder) {
      break;
    }
  }

  if (!eligibleOrder) {
    test.skip(
      true,
      'BLOCKED: No return-eligible order exists in the authorized account history for 2024–2026.'
    );
    return;
  }

  await expect(
    orderManagementPage.getOrderActionControl(
      eligibleOrder,
      /return or replace items/i
    )
  ).toBeVisible();
});

test('TC_OM_011 - Verify user can view refund status', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2025');
  const refundOrder = await orderManagementPage.findOrderWithAction(
    /View Return\/Refund Status/i
  );

  expect(refundOrder, 'No order with a refund-status control was found.').not.toBeNull();
  if (!refundOrder) {
    throw new Error('BLOCKED BY ACCOUNT DATA: No refund status is available.');
  }

  await expect(
    orderManagementPage.getRefundStatusLink(refundOrder)
  ).toBeVisible();
});

test('TC_OM_012 - Verify user can download an order invoice', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2026');
  const invoiceLink = orderManagementPage.getInvoiceLink(
    orderManagementPage.orderCards.first()
  );
  await expect(invoiceLink).toBeVisible();
  await expect(invoiceLink).toHaveAttribute('href', /invoice/i);
  await invoiceLink.click();
  const invoiceDownloadLink = orderManagementPage.getInvoiceDownloadLink();
  await expect(invoiceDownloadLink).toHaveAttribute(
    'href',
    /\/documents\/download\/.*invoice\.pdf/i
  );
  const invoiceResponsePromise = page.waitForResponse(response =>
    response.url().includes('/documents/download/') &&
    response.status() < 400
  );
  await invoiceDownloadLink.click();
  const invoiceResponse = await invoiceResponsePromise;
  expect(invoiceResponse.url()).toMatch(/invoice\.pdf/i);
});

test('TC_OM_013 - Verify user can view payment information', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2026');
  await orderManagementPage.openOrderDetails(
    orderManagementPage.orderCards.first()
  );
  await expect(orderManagementPage.paymentMethodText).toBeVisible();
});

test('TC_OM_014 - Verify user can navigate back to Your Orders page', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2026');
  await orderManagementPage.openOrderDetails(
    orderManagementPage.orderCards.first()
  );
  await orderManagementPage.returnToYourOrders();
  await expect(orderManagementPage.yourOrdersHeading).toBeVisible();
});

test('TC_OM_015 - Verify order history for a user with no orders', async ({ browser }) => {
  if (!noOrdersAuthStatePath) {
    test.skip(
      true,
      'BLOCKED: Set AMAZON_NO_ORDERS_STORAGE_STATE to a separate authorized account state with no orders.'
    );
    return;
  }

  const noOrdersContext = await browser.newContext({
    storageState: path.resolve(noOrdersAuthStatePath)
  });

  try {
    const noOrdersPage = await noOrdersContext.newPage();
    const orderManagementPage = new OrderManagementPage(noOrdersPage);
    await orderManagementPage.openYourOrders();
    await expect(orderManagementPage.orderCards).toHaveCount(0);
    await expect(orderManagementPage.noOrdersMessage).toBeVisible();
  } finally {
    await noOrdersContext.close();
  }
});

test('TC_OM_016 - Verify search with an invalid order ID', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.searchOrders('000-0000000-0000000');
  await expect(page).toHaveURL(/\/your-orders\/search\//);
  await expect(orderManagementPage.orderCards).toHaveCount(0);
  await expect(orderManagementPage.noOrdersMessage).toBeVisible();
});

test('TC_OM_017 - Verify search with a non-existing product name', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.searchOrders('no-such-order-product-zzq-7391');
  await expect(page).toHaveURL(/\/your-orders\/search\//);
  await expect(orderManagementPage.orderCards).toHaveCount(0);
  await expect(orderManagementPage.noOrdersMessage).toBeVisible();
});

test('TC_OM_018 - Verify user cannot access another user\'s order details', async ({ browser, page }) => {
  if (!secondAccountAuthStatePath) {
    test.skip(
      true,
      'BLOCKED: Set AMAZON_SECOND_ACCOUNT_STORAGE_STATE to a second account explicitly authorized for automation.'
    );
    return;
  }

  const secondAccountContext = await browser.newContext({
    storageState: path.resolve(secondAccountAuthStatePath)
  });

  try {
    const secondAccountPage = await secondAccountContext.newPage();
    const secondAccountOrderPage = new OrderManagementPage(secondAccountPage);
    await secondAccountOrderPage.openYourOrders();

    let orderCard: Locator | null = null;
    for (const year of ['2026', '2025', '2024'] as const) {
      await secondAccountOrderPage.filterOrdersByYear(year);
      if (await secondAccountOrderPage.orderCards.count() > 0) {
        orderCard = secondAccountOrderPage.orderCards.first();
        break;
      }
    }

    if (!orderCard) {
      test.skip(
        true,
        'BLOCKED: The authorized second account has no orders to use for the access-control check.'
      );
      return;
    }

    const orderNumber = await secondAccountOrderPage.getOrderNumber(orderCard);
    const currentAccountOrderPage = new OrderManagementPage(page);
    await currentAccountOrderPage.openOrderDetailsByOrderNumber(orderNumber);
    await expect(currentAccountOrderPage.orderDetailsHeading).toBeHidden();
  } finally {
    await secondAccountContext.close();
  }
});

test('TC_OM_019 - Verify cancellation option for an ineligible order', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2025');
  const cancelledOrder = orderManagementPage.getCancelledOrderCards().first();
  await expect(cancelledOrder).toBeVisible();
  const actionNames = await orderManagementPage.getOrderActionNames(cancelledOrder);
  expect(actionNames.some(actionName => /cancel items/i.test(actionName))).toBe(false);
});

test('TC_OM_020 - Verify return request for an ineligible order', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.filterOrdersByYear('2024');
  await expect(orderManagementPage.orderCards.first()).toBeVisible();
  const actionNames = await orderManagementPage.getOrderActionNames(
    orderManagementPage.orderCards.first()
  );
  expect(actionNames.some(actionName => /return or replace items/i.test(actionName))).toBe(false);
});

test('TC_OM_021 - Verify order search with empty input', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.searchOrders('');
  await expect(page).toHaveURL(/\/your-orders\/search\//);
  await expect(orderManagementPage.noOrdersMessage).toBeVisible();
});

test('TC_OM_022 - Verify order search with spaces only', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.searchOrders('   ');
  await expect(page).toHaveURL(/\/your-orders\/search\//);
  await expect(orderManagementPage.orderCards).toHaveCount(0);
  await expect(orderManagementPage.noOrdersMessage).toBeVisible();
});

test('TC_OM_023 - Verify order search with special characters', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.searchOrders('!@#$%^&*()');
  await expect(page).toHaveURL(/\/your-orders\/search\//);
  await expect(orderManagementPage.orderCards).toHaveCount(0);
  await expect(orderManagementPage.noOrdersMessage).toBeVisible();
});

test('TC_OM_024 - Verify order search with extremely long input', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await orderManagementPage.openYourOrders();
  await orderManagementPage.searchOrders('no-such-order-'.repeat(150));
  await expect(page).toHaveURL(/\/your-orders\/search\//);
  await expect(orderManagementPage.orderCards).toHaveCount(0);
  await expect(orderManagementPage.invalidAddressMessage).toBeVisible();
});

test('TC_OM_025 - Verify order management page behavior after session expiry', async ({ page }) => {
  const orderManagementPage = new OrderManagementPage(page);
  await page.context().clearCookies();
  await orderManagementPage.openYourOrdersWithoutAuthentication();
  await expect(
    orderManagementPage.signInHeading.or(
      orderManagementPage.signedOutAccountLabel.filter({
        hasText: /hello,\s*sign in/i
      })
    )
  ).toBeVisible();
});
