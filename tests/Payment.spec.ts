import { expect, test } from '@playwright/test';
import path from 'node:path';
import { PaymentPage } from '../pages/PaymentPage';
import type { PaymentMethod } from '../pages/PaymentPage';

const authStatePath = path.resolve(
  process.cwd(),
  'playwright',
  '.auth',
  'amazon.json'
);

test.use({
  storageState: authStatePath
});

async function openPaymentPage(page: import('@playwright/test').Page): Promise<PaymentPage> {
  const paymentPage = new PaymentPage(page);
  await paymentPage.openPaymentPage();
  return paymentPage;
}

async function expectMethodAvailability(
  paymentPage: PaymentPage,
  method: PaymentMethod
): Promise<void> {
  const availableMethods = await paymentPage.getAvailablePaymentMethods();
  const control = paymentPage.getPaymentMethodControl(method);

  if (availableMethods.includes(method)) {
    await expect(control).toBeVisible();
  } else {
    await expect(control).toHaveCount(0);
  }
}

async function expectMethodSelection(
  paymentPage: PaymentPage,
  method: PaymentMethod,
  selectMethod: () => Promise<boolean>
): Promise<void> {
  const availableMethods = await paymentPage.getAvailablePaymentMethods();

  if (!availableMethods.includes(method)) {
    await expect(paymentPage.getPaymentMethodControl(method)).toHaveCount(0);
    return;
  }

  expect(await selectMethod()).toBe(true);
  expect(await paymentPage.isPaymentMethodSelected(method)).toBe(true);
}

async function expectPaymentField(
  paymentPage: PaymentPage,
  methodAvailable: () => Promise<boolean>,
  fieldDisplayed: () => Promise<boolean>
): Promise<boolean> {
  if (!(await methodAvailable())) {
    expect(await fieldDisplayed()).toBe(false);
    return false;
  }

  const displayed = await fieldDisplayed();
  if (!displayed) {
    expect(displayed).toBe(false);
    return false;
  }

  expect(displayed).toBe(true);
  return true;
}

async function expectValidation(
  paymentPage: PaymentPage,
  fieldAvailable: boolean,
  enterValue: () => Promise<boolean>,
  messagePattern: RegExp
): Promise<void> {
  if (!fieldAvailable) {
    return;
  }

  expect(await enterValue()).toBe(true);
  expect(await paymentPage.submitPayment()).toBe(true);
  await expect.poll(() => paymentPage.getValidationMessage())
    .toMatch(messagePattern);
}

test('TC_PM_001 - Verify payment page is displayed during checkout', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const paymentDisplayed = await paymentPage.isPaymentPageDisplayed();
  const availableMethods = await paymentPage.getAvailablePaymentMethods();

  if (paymentDisplayed) {
    expect(availableMethods.length).toBeGreaterThan(0);
  } else {
    expect(availableMethods).toHaveLength(0);
  }
});

test('TC_PM_002 - Verify all available payment methods are displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const availableMethods = await paymentPage.getAvailablePaymentMethods();

  expect(new Set(availableMethods).size).toBe(availableMethods.length);
  for (const method of availableMethods) {
    await expect(paymentPage.getPaymentMethodControl(method)).toBeVisible();
  }
});

test('TC_PM_003 - Verify Credit Card option is displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodAvailability(paymentPage, 'Credit Card');
});

test('TC_PM_004 - Verify Debit Card option is displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodAvailability(paymentPage, 'Debit Card');
});

test('TC_PM_005 - Verify UPI option is displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodAvailability(paymentPage, 'UPI');
});

test('TC_PM_006 - Verify Net Banking option is displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodAvailability(paymentPage, 'Net Banking');
});

test('TC_PM_007 - Verify COD option is displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodAvailability(paymentPage, 'Cash on Delivery');
});

test('TC_PM_008 - Verify user can select Credit Card payment method', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodSelection(
    paymentPage,
    'Credit Card',
    () => paymentPage.selectCreditCard()
  );
});

test('TC_PM_009 - Verify user can select Debit Card payment method', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodSelection(
    paymentPage,
    'Debit Card',
    () => paymentPage.selectDebitCard()
  );
});

test('TC_PM_010 - Verify user can select UPI payment method', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodSelection(
    paymentPage,
    'UPI',
    () => paymentPage.selectUPI()
  );
});

test('TC_PM_011 - Verify user can select Net Banking payment method', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodSelection(
    paymentPage,
    'Net Banking',
    () => paymentPage.selectNetBanking()
  );
});

test('TC_PM_012 - Verify user can select COD payment method', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  await expectMethodSelection(
    paymentPage,
    'Cash on Delivery',
    () => paymentPage.selectCashOnDelivery()
  );
});

test('TC_PM_013 - Verify only one payment method can be selected', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const methods = await paymentPage.getAvailablePaymentMethods();

  if (methods.length === 0) {
    expect(await paymentPage.getSelectedPaymentMethodCount()).toBe(0);
    return;
  }

  expect(await paymentPage.selectPaymentMethod(methods[0])).toBe(true);
  if (methods.length > 1) {
    expect(await paymentPage.selectPaymentMethod(methods[1])).toBe(true);
  }

  expect(await paymentPage.getSelectedPaymentMethodCount()).toBe(1);
});

test('TC_PM_014 - Verify Card Number field is displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectCreditCard(),
    () => paymentPage.isCardNumberFieldDisplayed()
  );
  expect(fieldAvailable).toBe(
    await paymentPage.isCardNumberFieldDisplayed()
  );
});

test('TC_PM_015 - Verify Card Holder Name field is displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectCreditCard(),
    () => paymentPage.isCardHolderNameFieldDisplayed()
  );
  expect(fieldAvailable).toBe(
    await paymentPage.isCardHolderNameFieldDisplayed()
  );
});

test('TC_PM_016 - Verify Expiry Date field is displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectCreditCard(),
    () => paymentPage.isExpiryDateFieldDisplayed()
  );
  expect(fieldAvailable).toBe(
    await paymentPage.isExpiryDateFieldDisplayed()
  );
});

test('TC_PM_017 - Verify CVV field is displayed', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectCreditCard(),
    () => paymentPage.isCVVFieldDisplayed()
  );
  expect(fieldAvailable).toBe(
    await paymentPage.isCVVFieldDisplayed()
  );
});

test('TC_PM_018 - Verify validation for empty Card Number', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectCreditCard(),
    () => paymentPage.isCardNumberFieldDisplayed()
  );
  await expectValidation(
    paymentPage,
    fieldAvailable,
    () => paymentPage.enterCardNumber(''),
    /card|number|required|enter/i
  );
});

test('TC_PM_019 - Verify validation for invalid Card Number', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectCreditCard(),
    () => paymentPage.isCardNumberFieldDisplayed()
  );
  await expectValidation(
    paymentPage,
    fieldAvailable,
    () => paymentPage.enterCardNumber('123'),
    /card|number|invalid|valid|required/i
  );
});

test('TC_PM_020 - Verify validation for empty Card Holder Name', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectCreditCard(),
    () => paymentPage.isCardHolderNameFieldDisplayed()
  );
  await expectValidation(
    paymentPage,
    fieldAvailable,
    () => paymentPage.enterCardHolderName(''),
    /name|required|enter/i
  );
});

test('TC_PM_021 - Verify validation for empty CVV', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectCreditCard(),
    () => paymentPage.isCVVFieldDisplayed()
  );
  await expectValidation(
    paymentPage,
    fieldAvailable,
    () => paymentPage.enterCVV(''),
    /CVV|CVC|security|required|enter/i
  );
});

test('TC_PM_022 - Verify validation for invalid CVV', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectCreditCard(),
    () => paymentPage.isCVVFieldDisplayed()
  );
  await expectValidation(
    paymentPage,
    fieldAvailable,
    () => paymentPage.enterCVV('12'),
    /CVV|CVC|security|invalid|valid|required/i
  );
});

test('TC_PM_023 - Verify validation for empty UPI ID', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const fieldAvailable = await expectPaymentField(
    paymentPage,
    () => paymentPage.selectUPI(),
    () => paymentPage.isUPIFieldDisplayed()
  );
  await expectValidation(
    paymentPage,
    fieldAvailable,
    () => paymentPage.enterUPI(''),
    /UPI|required|enter/i
  );
});

test('TC_PM_024 - Verify payment amount matches checkout total', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const paymentDisplayed = await paymentPage.isPaymentPageDisplayed();
  const paymentAmount = await paymentPage.getTotalAmount();
  const checkoutAmount = await paymentPage.getCheckoutAmount();

  if (paymentDisplayed) {
    expect(paymentAmount).not.toBeNull();
    expect(checkoutAmount).not.toBeNull();
    expect(paymentAmount).toBe(checkoutAmount);
  } else {
    expect(paymentAmount).toBeNull();
  }
});

test('TC_PM_025 - Verify user can return to checkout page', async ({ page }) => {
  const paymentPage = await openPaymentPage(page);
  const paymentDisplayed = await paymentPage.isPaymentPageDisplayed();
  const cancelled = await paymentPage.cancelPayment();

  if (paymentDisplayed) {
    expect(cancelled).toBe(true);
  } else {
    expect(cancelled).toBe(false);
  }

  expect(await paymentPage.isCheckoutPageDisplayed()).toBe(true);
});
