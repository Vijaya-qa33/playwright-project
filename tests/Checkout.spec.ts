import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';

async function openCheckoutAddressPage(page: Page) {
  const cartPage = new CartPage(page);
  await cartPage.openCart();
  await expect(cartPage.cartItems.first()).toBeVisible();

  const checkoutPage = new CheckoutPage(page);
  await checkoutPage.proceedFromCart();
  return checkoutPage;
}

test.describe('Amazon - Checkout Module', () => {
  test('TC_CHECKOUT_001 - Verify secure checkout opens from the cart', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.secureCheckoutLabel).toBeVisible();
  });

  test('TC_CHECKOUT_002 - Verify the delivery address section is displayed', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.deliveryAddressesHeading).toBeVisible();
  });

  test('TC_CHECKOUT_003 - Verify saved delivery addresses are listed', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    expect(await checkoutPage.addressOptions.count()).toBeGreaterThan(0);
  });

  test('TC_CHECKOUT_004 - Verify at least one delivery address is visible', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    expect(await checkoutPage.getVisibleAddressOptions().count()).toBeGreaterThan(0);
  });

  test('TC_CHECKOUT_005 - Verify exactly one delivery address is selected', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.selectedAddressOptions).toHaveCount(1);
  });

  test('TC_CHECKOUT_006 - Verify the selected delivery address is visible and checked', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.selectedAddressOption).toBeVisible();
    await expect(checkoutPage.selectedAddressOption).toBeChecked();
  });

  test('TC_CHECKOUT_007 - Verify the selected address has a recipient name', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    expect(await checkoutPage.getAddressNameText()).not.toBe('');
  });

  test('TC_CHECKOUT_008 - Verify the selected address includes its country', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    expect(await checkoutPage.getAddressDetailsText()).toMatch(/India/i);
  });

  test('TC_CHECKOUT_009 - Verify the selected address displays a phone number', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    expect(await checkoutPage.getAddressDetailsText()).toMatch(
      /Phone number:[\s\S]*\d{10}/i
    );
  });

  test('TC_CHECKOUT_010 - Verify the selected address can be edited', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.getAddressEditLink()).toBeVisible();
  });

  test('TC_CHECKOUT_011 - Verify delivery instructions can be added to the selected address', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.getDeliveryInstructionsLink()).toBeVisible();
  });

  test('TC_CHECKOUT_012 - Verify another saved address is available for selection', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    expect(await checkoutPage.unselectedVisibleAddressOptions.count()).toBeGreaterThan(0);
  });

  test('TC_CHECKOUT_013 - Verify the currently selected address remains selected when selected again', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await checkoutPage.selectDeliveryAddress(checkoutPage.selectedAddressOption);
    await expect(checkoutPage.selectedAddressOption).toBeChecked();
  });

  test('TC_CHECKOUT_014 - Verify the address list heading includes its address count', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.deliveryAddressesHeading).toContainText(/\(\d+\)/);
  });

  test('TC_CHECKOUT_015 - Verify the option to add a delivery address is available', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.addNewAddressLink).toBeVisible();
  });

  test('TC_CHECKOUT_016 - Verify the option to deliver to multiple addresses is available', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.deliverMultipleAddressesLink).toBeVisible();
  });

  test('TC_CHECKOUT_017 - Verify the address list can be expanded', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.showMoreAddressesButton).toBeVisible();
  });

  test('TC_CHECKOUT_018 - Verify expanding the address list displays more saved addresses', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    const visibleAddressOptions = checkoutPage.getVisibleAddressOptions();
    const addressCountBefore = await visibleAddressOptions.count();

    await checkoutPage.showMoreAddresses();

    await expect.poll(() => visibleAddressOptions.count()).toBeGreaterThan(
      addressCountBefore
    );
  });

  test('TC_CHECKOUT_019 - Verify the selected address can be used to continue checkout', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.deliverToThisAddressButton).toBeVisible();
    await expect(checkoutPage.deliverToThisAddressButton).toBeEnabled();
  });

  test('TC_CHECKOUT_020 - Verify the next checkout stages and order total are displayed', async ({ page }) => {
    const checkoutPage = await openCheckoutAddressPage(page);
    await expect(checkoutPage.paymentMethodHeading).toBeVisible();
    await expect(checkoutPage.reviewItemsHeading).toBeVisible();
    await expect(checkoutPage.orderTotalText).toBeVisible();
  });
});
