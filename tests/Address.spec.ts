import { expect, test } from '@playwright/test';
import type { BrowserContext, Frame, Locator, Page } from '@playwright/test';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { AddressPage } from '../pages/AddressPage';
import type { AddressData, AddressIdentity } from '../pages/AddressPage';
import { addressTestData } from '../utils/addressTestData';
import { testData } from '../utils/temp';

const AUTH_STATE_FILE = path.resolve(
  process.cwd(),
  'playwright',
  '.auth',
  'amazon.json'
);
const AUTH_CHECKPOINT_PATH = /\/ap\/signin|\/ap\/cvf\//i;
const TRANSACTION_APPROVAL_PATH = /\/ap\/cvf\/transactionapproval/i;
const AMAZON_AUTH_COOKIES = new Set([
  'session-token',
  'at-acbin',
  'sess-at-acbin'
]);

test.use({
  storageState: AUTH_STATE_FILE
});

let createdAddresses: AddressData[] = [];
let originalDefaultAddress: AddressIdentity | null = null;
let addressSequence = 0;
const testRunId = randomUUID();
const addressesRejectedByAmazon = new Set<string>();

function createAddressData(
  overrides: Partial<AddressData> = {},
  uniqueForMutation = false
): AddressData {
  addressSequence += 1;
  const suffix = createHash('sha256')
    .update(uniqueForMutation
      ? `${testRunId}:${test.info().title}:${addressSequence}`
      : `${test.info().title}:${addressSequence}`
    )
    .digest('hex')
    .slice(0, 12)
    .replace(/[0-9a-f]/g, character =>
      String.fromCharCode(65 + Number.parseInt(character, 16))
    );
  const address: AddressData = {
    ...addressTestData,
    ...overrides
  };

  return {
    ...address,
    fullName: `${address.fullName} Test ${suffix}`,
    ...(uniqueForMutation
      ? { addressLine2: `${address.addressLine2 || 'Unit'} ${suffix}` }
      : {})
  };
}

function trackAddress(address: AddressData): void {
  if (createdAddresses.some(
    trackedAddress => trackedAddress.fullName === address.fullName
  )) {
    return;
  }

  createdAddresses.push(address);
}

async function addAndTrackAddress(
  addressPage: AddressPage,
  address: AddressData
): Promise<void> {
  const result = await addressPage.addAddress(address);
  if (result === 'CREATED') {
    trackAddress(address);
    return;
  }

  if (result === 'REUSED_EXISTING') {
    throw new Error(
      `Cannot run this address mutation because Amazon already has the address: ${address.fullName}`
    );
  }
  if (result === 'BLOCKED_BY_POPUP') {
    throw new Error('Address entry is blocked by an Amazon popup.');
  }
  if (result === 'ADDRESS_VALIDATION_REJECTED') {
    throw new Error(
      `Amazon rejected address "${address.fullName}" during address verification.`
    );
  }
}

async function signInWithCredentials(
  page: Page,
  context: BrowserContext
): Promise<void> {
  const phoneField = page.locator(
    'input[type="tel"], input[name="email"], input#ap_email'
  ).first();
  await expect(phoneField).toBeVisible({ timeout: 30000 });
  await phoneField.fill(testData.phoneNumber);
  await page.getByRole('button', { name: /continue/i }).click();

  const passwordField = page.locator(
    '#ap_password, input[name="password"]'
  ).first();
  await expect(passwordField).toBeVisible({ timeout: 30000 });
  await passwordField.fill(testData.password);

  let approvalNoticeShown = false;
  const announceTransactionApproval = (frame: Frame): void => {
    if (
      frame === page.mainFrame() &&
      TRANSACTION_APPROVAL_PATH.test(new URL(frame.url()).pathname) &&
      !approvalNoticeShown
    ) {
      approvalNoticeShown = true;
      console.info(
        'Amazon requires transaction approval. Approve the notification in the Amazon Shopping App; this test will wait for approval.'
      );
    }
  };

  page.on('framenavigated', announceTransactionApproval);
  try {
    await page.locator('#signInSubmit').click();
    if (TRANSACTION_APPROVAL_PATH.test(new URL(page.url()).pathname)) {
      announceTransactionApproval(page.mainFrame());
    }
    await page.waitForURL(
      url => !AUTH_CHECKPOINT_PATH.test(url.pathname),
      { timeout: 240000 }
    );
  } finally {
    page.off('framenavigated', announceTransactionApproval);
  }

  await page.goto(testData.baseUrl, {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  const accountLabel = page.locator('#nav-link-accountList-nav-line-1');
  await expect(accountLabel).toBeVisible({ timeout: 30000 });
  await expect(accountLabel).not.toContainText(/sign in/i);

  const cookies = await context.cookies('https://www.amazon.in');
  if (!cookies.some(cookie =>
    cookie.domain.endsWith('amazon.in') &&
    AMAZON_AUTH_COOKIES.has(cookie.name)
  )) {
    throw new Error(
      'Amazon did not establish an authenticated session after credential login.'
    );
  }
}

async function openAddressFormOrFail(addressPage: AddressPage): Promise<void> {
  if (!(await addressPage.openAddAddressForm())) {
    throw new Error('Address form is blocked by an Amazon popup.');
  }
}

function replaceTrackedAddress(
  oldAddress: AddressData,
  newAddress: AddressData
): void {
  createdAddresses = createdAddresses.map(address =>
    address === oldAddress ? newAddress : address
  );
}

async function submitAddressWithoutField(
  addressPage: AddressPage,
  address: AddressData,
  omittedField: keyof AddressData,
  field: Locator
): Promise<void> {
  await openAddressFormOrFail(addressPage);
  const formData = { ...address };
  delete formData[omittedField];
  await addressPage.fillAddress(formData);
  await addressPage.submitAddressForm();
  await addressPage.expectFieldRejected(field);
}

async function submitInvalidField(
  addressPage: AddressPage,
  addressOverrides: Partial<AddressData>,
  field: Locator
): Promise<void> {
  await openAddressFormOrFail(addressPage);
  await addressPage.fillAddress(createAddressData(addressOverrides));
  await addressPage.submitAddressForm();
  await addressPage.expectFieldRejected(field);
}

async function expectMaximumLength(
  addressPage: AddressPage,
  field: Locator,
  character: string
): Promise<void> {
  await openAddressFormOrFail(addressPage);
  const maximumLength = await addressPage.getMaximumLength(field);
  await field.pressSequentially(character.repeat(maximumLength + 1));
  await expect(field).toHaveValue(character.repeat(maximumLength));
}

async function createAndEditAddress(
  addressPage: AddressPage,
  address: AddressData,
  updatedAddress: AddressData
): Promise<void> {
  await addAndTrackAddress(addressPage, address);
  expect(await addressPage.editAddress(
    address.fullName,
    updatedAddress
  )).toBe(true);
  replaceTrackedAddress(address, updatedAddress);
}

async function createAndDeleteAddress(
  addressPage: AddressPage,
  address: AddressData
): Promise<void> {
  await addAndTrackAddress(addressPage, address);
  if (await addressPage.getDefaultAddressCount([address]) > 0) {
    throw new Error(
      `Cannot delete "${address.fullName}" because Amazon marked it as the default address.`
    );
  }

  const result = await addressPage.deleteAddress(address);
  if (result === 'DELETE_RESTRICTED') {
    addressesRejectedByAmazon.add(address.fullName);
    const message =
      `BLOCKED BY AMAZON: Amazon restricted deletion of ` +
      `"${address.fullName}". The address was not removed.`;
    test.info().annotations.push({
      type: 'blocked',
      description: message
    });
    throw new Error(message);
  }

  expect(result).toBe(true);
  await expect(addressPage.getAddressCardForData(address)).toHaveCount(0);
  createdAddresses = createdAddresses.filter(
    trackedAddress => trackedAddress.fullName !== address.fullName
  );
}

async function setAndVerifyDefaultAddress(
  addressPage: AddressPage,
  address: AddressData
): Promise<void> {
  expect(await addressPage.setDefaultAddress(address)).toBe(true);
  await addressPage.verifyDefaultAddress(address);
}

async function restoreTestAddresses(
  page: Page,
  defaultAddress: AddressIdentity | null
): Promise<string[]> {
  const cleanupFailures: string[] = [];
  if (createdAddresses.length === 0 && !defaultAddress) {
    return cleanupFailures;
  }

  const addressPage = new AddressPage(page);
  if (!(await addressPage.openAddressManagement())) {
    return [
      'Cannot restore test address state while an Amazon popup remains open.'
    ];
  }

  if (defaultAddress) {
    try {
      await addressPage.restoreDefaultAddress(defaultAddress);
    } catch (error) {
      cleanupFailures.push(
        `Could not restore the original default address: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  for (const address of createdAddresses) {
    if (addressesRejectedByAmazon.has(address.fullName)) {
      cleanupFailures.push(
        `Did not retry deletion of "${address.fullName}" after Amazon returned DELETE_RESTRICTED.`
      );
      continue;
    }

    try {
      if (!(await addressPage.closeBlockingPopupIfPresent())) {
        cleanupFailures.push(
          `A popup prevented deleting "${address.fullName}".`
        );
        continue;
      }

      const addressCard = addressPage.getAddressCardForData(address);
      if (!(await addressCard.count())) {
        continue;
      }

      const deleted = await addressPage.deleteAddress(address);
      if (deleted === 'DELETE_RESTRICTED') {
        addressesRejectedByAmazon.add(address.fullName);
        cleanupFailures.push(
          `Amazon restricts deleting "${address.fullName}".`
        );
      } else if (deleted === 'BLOCKED_BY_POPUP') {
        cleanupFailures.push(
          `A popup prevented deleting "${address.fullName}".`
        );
      } else if (!deleted) {
        cleanupFailures.push(
          `Could not delete "${address.fullName}".`
        );
      } else if (await addressCard.count()) {
        cleanupFailures.push(
          `Deletion reported success, but "${address.fullName}" remains listed.`
        );
      }
    } catch (error) {
      cleanupFailures.push(
        `Could not clean up "${address.fullName}": ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  return cleanupFailures;
}

test.describe('Amazon Address Module', () => {
  test.beforeEach(async ({ page }) => {
    createdAddresses = [];
    addressSequence = 0;
    addressesRejectedByAmazon.clear();

    const addressPage = new AddressPage(page);
    if (!(await addressPage.openAddressManagement())) {
      throw new Error('Amazon Address Management is blocked by a popup.');
    }
    originalDefaultAddress =
      await addressPage.getDefaultAddressIdentity();
  });

  test.afterEach(async ({ page }) => {
    let cleanupFailures: string[] = [];
    try {
      cleanupFailures = await restoreTestAddresses(
        page,
        originalDefaultAddress
      );
    } catch (error) {
      cleanupFailures.push(
        `Address cleanup could not complete: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    } finally {
      createdAddresses = [];
      originalDefaultAddress = null;
      addressesRejectedByAmazon.clear();
    }

    if (cleanupFailures.length > 0) {
      const report = cleanupFailures.join('\n');
      console.error(`[Address tests] Cleanup incomplete:\n${report}`);
      await test.info().attach('address-cleanup-report', {
        body: report,
        contentType: 'text/plain'
      });
    }
  });

  test('TC_ADDR_001 - Verify user can open Address Management page', async ({ page }) => {
    const addressPage = new AddressPage(page);
    await expect(page).toHaveURL(/\/a\/addresses/i);
    await expect(addressPage.addAddressButton).toBeVisible();
  });

  test('TC_ADDR_002 - Verify user can add a new address with valid details', async ({ page }) => {
    const addressPage = new AddressPage(page);
    const address = createAddressData({}, true);

    await addAndTrackAddress(addressPage, address);
  });

  test('TC_ADDR_003 - Verify newly added address appears in address list', async ({ page }) => {
    const addressPage = new AddressPage(page);
    const address = createAddressData({}, true);

    await addAndTrackAddress(addressPage, address);

    await expect(addressPage.getAddressCardForData(address))
      .toContainText(address.addressLine1);
  });

  test('TC_ADDR_004 - Verify user can add multiple addresses', async ({ page }) => {
    test.setTimeout(60000);
    const addressPage = new AddressPage(page);
    const firstAddress = createAddressData({}, true);
    const secondAddress = createAddressData({}, true);

    for (const address of [firstAddress, secondAddress]) {
      await addAndTrackAddress(addressPage, address);
    }
  });

  test('TC_ADDR_005 - Verify user can edit an existing address', async ({ page }) => {
    const addressPage = new AddressPage(page);
    const address = createAddressData({}, true);
    const updatedAddress = createAddressData({}, true);

    await createAndEditAddress(addressPage, address, updatedAddress);
  });

  test('TC_ADDR_006 - Verify edited address displays updated information', async ({ page }) => {
    const addressPage = new AddressPage(page);
    const address = createAddressData({}, true);
    const updatedAddress = createAddressData({}, true);

    await createAndEditAddress(addressPage, address, updatedAddress);
    await expect(addressPage.getAddressCardForData(updatedAddress))
      .toContainText(updatedAddress.addressLine1);
    const escapedCity = updatedAddress.city.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&'
    );
    await expect(addressPage.getAddressCardForData(updatedAddress))
      .toContainText(new RegExp(escapedCity, 'i'));
  });

  test('TC_ADDR_007 - Verify user can delete an address', async ({ page }) => {
    await createAndDeleteAddress(
      new AddressPage(page),
      createAddressData({}, true)
    );
  });

  test('TC_ADDR_008 - Verify deleted address no longer appears in address list', async ({ page }) => {
    await createAndDeleteAddress(
      new AddressPage(page),
      createAddressData({}, true)
    );
  });

  test('TC_ADDR_009 - Verify user can set an address as default', async ({ page }) => {
    const addressPage = new AddressPage(page);
    const address = createAddressData({}, true);

    await addAndTrackAddress(addressPage, address);
    await setAndVerifyDefaultAddress(addressPage, address);
  });

  test('TC_ADDR_010 - Verify only one address can be marked as default', async ({ page }) => {
    test.setTimeout(60000);
    const addressPage = new AddressPage(page);
    const firstAddress = createAddressData({}, true);
    const secondAddress = createAddressData({}, true);

    await addAndTrackAddress(addressPage, firstAddress);
    await addAndTrackAddress(addressPage, secondAddress);
    await setAndVerifyDefaultAddress(addressPage, firstAddress);
    await setAndVerifyDefaultAddress(addressPage, secondAddress);

    expect(await addressPage.getDefaultAddressCount([
      firstAddress,
      secondAddress
    ])).toBe(1);
  });

  test('TC_ADDR_011 - Verify Full Name field is mandatory', async ({ page }) => {
    const addressPage = new AddressPage(page);

    await submitAddressWithoutField(
      addressPage,
      createAddressData(),
      'fullName',
      addressPage.fullNameField
    );
  });

  test('TC_ADDR_012 - Verify Mobile Number field is mandatory', async ({ page }) => {
    const addressPage = new AddressPage(page);

    await submitAddressWithoutField(
      addressPage,
      createAddressData(),
      'mobileNumber',
      addressPage.mobileNumberField
    );
  });

  test('TC_ADDR_013 - Verify Pincode field is mandatory', async ({ page }) => {
    const addressPage = new AddressPage(page);

    await submitAddressWithoutField(
      addressPage,
      createAddressData(),
      'pincode',
      addressPage.pincodeField
    );
  });

  test('TC_ADDR_014 - Verify Address Line field is mandatory', async ({ page }) => {
    const addressPage = new AddressPage(page);

    await submitAddressWithoutField(
      addressPage,
      createAddressData(),
      'addressLine1',
      addressPage.addressLine1Field
    );
  });

  test('TC_ADDR_015 - Verify invalid mobile number is rejected', async ({ page }) => {
    const addressPage = new AddressPage(page);
    await submitInvalidField(
      addressPage,
      { mobileNumber: '12345' },
      addressPage.mobileNumberField
    );
  });

  test('TC_ADDR_016 - Verify invalid pincode is rejected', async ({ page }) => {
    const addressPage = new AddressPage(page);
    await submitInvalidField(
      addressPage,
      { pincode: '12AB' },
      addressPage.pincodeField
    );
  });

  test('TC_ADDR_017 - Verify maximum character limit for Full Name', async ({ page }) => {
    const addressPage = new AddressPage(page);
    await expectMaximumLength(
      addressPage,
      addressPage.fullNameField,
      'N'
    );
  });

  test('TC_ADDR_018 - Verify maximum character limit for Address Line', async ({ page }) => {
    const addressPage = new AddressPage(page);
    await expectMaximumLength(
      addressPage,
      addressPage.addressLine1Field,
      'A'
    );
  });

  test('TC_ADDR_019 - Verify special characters handling in address fields', async ({ page }) => {
    const addressPage = new AddressPage(page);
    const address = createAddressData({
      addressLine1: 'MG Road, Apt #4-B'
    }, true);

    await addAndTrackAddress(addressPage, address);

    await expect(addressPage.getAddressCardForData(address))
      .toContainText(address.addressLine1);
  });

  test('TC_ADDR_020 - Verify address persists after logout and login', async ({ page, context }) => {
    test.setTimeout(480000);
    const addressPage = new AddressPage(page);
    const address = createAddressData({}, true);

    await addAndTrackAddress(addressPage, address);
    await page.locator('#nav-link-accountList').hover();
    const signOutLink = page.getByRole('link', { name: /sign out/i });
    await expect(signOutLink).toBeVisible({ timeout: 10000 });
    await signOutLink.click();
    await page.goto('https://www.amazon.in/a/addresses', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    await expect(page).toHaveURL(/\/ap\/signin/i, {
      timeout: 20000
    });

    await signInWithCredentials(page, context);
    await context.storageState({ path: AUTH_STATE_FILE });
    if (!(await addressPage.openAddressManagement())) {
      throw new Error('Address Management is blocked by an Amazon popup.');
    }
    expect(await addressPage.verifyAddressListed(address.fullName)).toBe(true);
  });
});
