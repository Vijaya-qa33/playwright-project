import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export interface AddressData {
  fullName: string;
  mobileNumber: string;
  pincode: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
}

export interface AddressIdentity {
  fullName: string;
  addressLine1: string;
  cityStatePostal: string;
}

export type AddAddressResult =
  | 'CREATED'
  | 'REUSED_EXISTING'
  | 'BLOCKED_BY_POPUP'
  | 'ADDRESS_VALIDATION_REJECTED';
export type DeleteAddressResult =
  | true
  | false
  | 'DELETE_RESTRICTED'
  | 'BLOCKED_BY_POPUP';

const ADDRESSES_URL = 'https://www.amazon.in/a/addresses?ref_=ya_d_c_addr';
const AUTH_COOKIE_NAMES = new Set([
  'session-token',
  'at-acbin',
  'sess-at-acbin'
]);
const DEFAULT_ADDRESS_MARKER = /^default:$/i;
const DEFAULT_ADDRESS_IMAGE_NAME = /^Amazon default shipping address$/i;

export function isValidAddressFullName(fullName: string): boolean {
  return /^[\p{L}]+(?:[ '\u2019-][\p{L}]+)*$/u.test(fullName);
}

export class AddressPage {
  readonly page: Page;
  private readonly createdTestAddresses = new Map<string, AddressData>();
  readonly addAddressButton: Locator;
  readonly fullNameField: Locator;
  readonly mobileNumberField: Locator;
  readonly pincodeField: Locator;
  readonly addressLine1Field: Locator;
  readonly addressLine2Field: Locator;
  readonly landmarkField: Locator;
  readonly cityField: Locator;
  readonly stateField: Locator;
  readonly submitAddressButton: Locator;
  readonly validationErrors: Locator;

  constructor(page: Page) {
    this.page = page;

    this.addAddressButton = page.locator(
      '#ya-myab-address-add-link, ' +
      'a[href*="/a/addresses/add"], ' +
      'button:has-text("Add address"), ' +
      'a:has-text("Add address")'
    ).filter({ visible: true }).first();

    this.fullNameField = page.locator(
      '#address-ui-widgets-enterAddressFullName'
    );
    this.mobileNumberField = page.locator(
      '#address-ui-widgets-enterAddressPhoneNumber'
    );
    this.pincodeField = page.locator(
      '#address-ui-widgets-enterAddressPostalCode'
    );
    this.addressLine1Field = page.locator(
      '#address-ui-widgets-enterAddressLine1'
    );
    this.addressLine2Field = page.locator(
      '#address-ui-widgets-enterAddressLine2'
    );
    this.landmarkField = page.locator(
      '#address-ui-widgets-landmark'
    );
    this.cityField = page.locator(
      '#address-ui-widgets-enterAddressCity'
    );
    this.stateField = page.locator(
      '#address-ui-widgets-enterAddressStateOrRegion-dropdown-nativeId'
    );
    this.submitAddressButton = page.getByRole('button', {
      name: /^(?:add address|update address)$/i
    }).filter({ visible: true }).last();
    this.validationErrors = page.locator(
      '#address-ui-widgets-form .a-alert-error, ' +
      '#address-ui-widgets-form .a-alert-inline-error, ' +
      '#address-ui-widgets-form .a-form-error, ' +
      '#address-ui-widgets-form [aria-invalid="true"]'
    ).filter({ visible: true });
  }

  async openAddressManagement(): Promise<boolean> {
    const currentUrl = new URL(this.page.url());
    const addressManagementUrl = new URL(ADDRESSES_URL);
    if (
      currentUrl.origin !== addressManagementUrl.origin ||
      currentUrl.pathname !== addressManagementUrl.pathname
    ) {
      await this.page.goto(ADDRESSES_URL, {
        waitUntil: 'domcontentloaded',
        timeout: 60000
      });
    }

    if (/\/ap\/signin/i.test(this.page.url())) {
      throw new Error(
        'Amazon redirected Address Management to sign-in. Run the auth-setup project to refresh the saved session.'
      );
    }

    await this.assertAuthenticated();
    if (!(await this.closeBlockingPopupIfPresent())) {
      console.warn(
        '[AddressPage] Address Management is blocked by an Amazon popup.'
      );
      return false;
    }

    await expect(this.addAddressButton).toBeVisible({
      timeout: 20000
    });
    return true;
  }

  async openAddAddressForm(): Promise<boolean> {
    if (!(await this.openAddressManagement())) {
      return false;
    }

    return this.openAddAddressFormFromManagement();
  }

  private async openAddAddressFormFromManagement(): Promise<boolean> {
    await this.addAddressButton.click();
    if (!(await this.closeBlockingPopupIfPresent())) {
      return false;
    }

    await expect(this.fullNameField).toBeVisible({
      timeout: 20000
    });
    return true;
  }

  async fillAddress(data: Partial<AddressData>): Promise<void> {
    const textFields: Array<[keyof AddressData, Locator]> = [
      ['fullName', this.fullNameField],
      ['mobileNumber', this.mobileNumberField],
      ['pincode', this.pincodeField],
      ['addressLine1', this.addressLine1Field],
      ['addressLine2', this.addressLine2Field],
      ['landmark', this.landmarkField],
      ['city', this.cityField]
    ];

    for (const [key, field] of textFields) {
      const value = data[key];
      if (value !== undefined) {
        await field.fill(value);
      }
    }

    if (data.state !== undefined) {
      await expect(this.stateField).toBeVisible();
      const stateValue = await this.stateField.evaluate(
        (element, requestedState) => {
          if (!(element instanceof HTMLSelectElement)) {
            throw new Error('Amazon State field is not a native select');
          }

          const normalizedState = requestedState.trim().toLocaleLowerCase();
          return Array.from(element.options).find(option =>
            option.label.trim().toLocaleLowerCase() === normalizedState
          )?.value || null;
        },
        data.state
      );

      if (!stateValue) {
        throw new Error(
          `Amazon did not provide a State option matching "${data.state}"`
        );
      }

      await this.stateField.selectOption(stateValue);
    }
  }

  async submitAddressForm(): Promise<void> {
    await expect(this.submitAddressButton).toBeVisible();
    await expect(this.submitAddressButton).toBeEnabled();
    await this.submitAddressButton.click();
  }

  async addAddress(data: AddressData): Promise<AddAddressResult> {
    if (!isValidAddressFullName(data.fullName)) {
      throw new Error(
        'Address full name must contain only letters and spaces.'
      );
    }

    if (!(await this.openAddressManagement())) {
      return 'BLOCKED_BY_POPUP';
    }

    const existingCard = this.getAddressCardForData(data);
    if (await existingCard.count() > 0) {
      console.info(
        `[AddressPage] Reusing existing address: ${data.fullName}`
      );
      return 'REUSED_EXISTING';
    }

    if (!(await this.openAddAddressFormFromManagement())) {
      return 'BLOCKED_BY_POPUP';
    }

    await this.fillAddress(data);

    const addressCard = this.getAddressCardForData(data);
    const previousAlertId = new URL(this.page.url())
      .searchParams.get('alertId');
    await this.submitAddressForm();
    await expect.poll(
      async () => {
        if (await addressCard.count() > 0) {
          return true;
        }

        const alertId = new URL(this.page.url())
          .searchParams.get('alertId');
        return (
          (alertId === 'yaab-enterAddressDuplicate' &&
            previousAlertId !== alertId) ||
          (await this.validationErrors.count()) > 0
        );
      },
      {
        timeout: 20000,
        message: 'Expected the new address card, a duplicate response, or validation'
      }
    ).toBe(true);

    const currentUrl = new URL(this.page.url());
    console.log('URL:', this.page.url());

    if (
      currentUrl.searchParams.get('alertId') ===
      'yaab-enterAddressDuplicate'
    ) {
      return 'REUSED_EXISTING';
    }

    if (await addressCard.count() === 0) {
      const pageText = await this.page.locator('body').innerText();
      const validationMessages = (await this.validationErrors.allTextContents())
        .map(message => message.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      const relevantPageMessages = pageText
        .split(/\r?\n/)
        .map(message => message.trim())
        .filter(message =>
          /unable to verify|could not verify|couldn't verify|invalid|valid city|valid pin(?:code| code)|required|mandatory|please enter|cannot be blank/i
            .test(message)
        );
      const errors = [...new Set([
        ...validationMessages,
        ...relevantPageMessages
      ])];
      const validationDetected = errors.length > 0;

      console.log('Validation Errors:', errors);

      const screenshotPath =
        `test-results/address-save-failure-${Date.now()}.png`;
      await this.page.screenshot({
        path: screenshotPath,
        fullPage: true
      });

      const issueTypes = [
        /city/i.test(pageText) ? 'city validation' : null,
        /pin(?:code| code)/i.test(pageText) ? 'pincode validation' : null,
        /unable to verify|could not verify|street address/i.test(pageText)
          ? 'address verification'
          : null,
        /required|mandatory|please enter|cannot be blank/i.test(pageText)
          ? 'required field validation'
          : null
      ].filter((issue): issue is string => issue !== null);
      const issueSummary = issueTypes.length > 0
        ? issueTypes.join(', ')
        : 'no recognized validation category';
      const errorSummary = errors.length > 0
        ? errors.join(' | ')
        : 'No visible validation messages were found.';

      if (validationDetected) {
        console.warn(
          `Amazon rejected address "${data.fullName}". ` +
          `Validation: ${errorSummary}`
        );
        return 'ADDRESS_VALIDATION_REJECTED';
      }

      throw new Error(
        'Amazon did not create the expected address card. ' +
        `Current URL: ${this.page.url()}. ` +
        `Detected: ${issueSummary}. Validation: ${errorSummary}. ` +
        `Screenshot: ${screenshotPath}`
      );
    }

    if (!(await this.verifyAddressListed(data.fullName))) {
      return 'BLOCKED_BY_POPUP';
    }

    this.createdTestAddresses.set(this.addressKey(data), data);
    return 'CREATED';
  }

  getAddressCard(
    fullName: string,
    addressLine1?: string,
    addressLine2?: string
  ): Locator {
    return this.getAddressCards(
      fullName,
      addressLine1,
      addressLine2
    ).last();
  }

  private getAddressCards(
    fullName: string,
    addressLine1?: string,
    addressLine2?: string
  ): Locator {
    const name = this.page.getByText(fullName, {
      exact: true
    }).filter({ visible: true }).first();

    let cards = this.page.locator('.address-column')
      .filter({ has: name })
      .filter({ visible: true });

    if (addressLine1) {
      cards = cards.filter({ hasText: addressLine1 });
    }
    if (addressLine2) {
      cards = cards.filter({ hasText: addressLine2 });
    }

    return cards;
  }

  getAddressCardForData(data: AddressData): Locator {
    const escapedCity = data.city.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&'
    );
    return this.getAddressCards(
      data.fullName,
      data.addressLine1,
      data.addressLine2
    ).filter({ hasText: new RegExp(escapedCity, 'i') }).filter({
      hasText: data.pincode
    }).last();
  }

  async verifyAddressListed(fullName: string): Promise<boolean> {
    if (!(await this.closeBlockingPopupIfPresent())) {
      console.warn(
        `[AddressPage] Skipping address verification because a blocking popup remains open: ${fullName}`
      );
      return false;
    }

    const url = new URL(this.page.url());
    if (
      url.searchParams.get('alertId') === 'yaab-enterAddressDuplicate'
    ) {
      console.warn(
        `Amazon reported a duplicate address for "${fullName}"; treating it as already existing.`
      );
      return true;
    }

    await expect(this.page.getByRole('heading', {
      name: fullName,
      exact: true
    })).toBeVisible({
      timeout: 30000
    });
    return true;
  }

  async editAddress(
    currentFullName: string,
    updatedAddress: AddressData
  ): Promise<boolean> {
    if (!(await this.closeBlockingPopupIfPresent())) {
      console.warn(
        `[AddressPage] Skipping address edit because a blocking popup remains open: ${currentFullName}`
      );
      return false;
    }

    const trackedAddress = Array.from(this.createdTestAddresses.entries())
      .find(([, address]) => address.fullName === currentFullName);
    const card = this.getAddressCard(currentFullName);
    await expect(card).toBeVisible();

    const editButton = card.getByRole('link', {
      name: /^Edit this address$/i
    });

    await expect(editButton).toBeVisible();
    await editButton.click();
    await expect(this.fullNameField).toBeVisible({
      timeout: 20000
    });
    await this.fillAddress(updatedAddress);
    await this.submitAddressForm();
    if (!(await this.verifyAddressListed(updatedAddress.fullName))) {
      return false;
    }

    if (trackedAddress) {
      this.createdTestAddresses.delete(trackedAddress[0]);
      this.createdTestAddresses.set(
        this.addressKey(updatedAddress),
        updatedAddress
      );
    }
    return true;
  }

  async deleteAddress(
    address: string | AddressData
  ): Promise<DeleteAddressResult> {
    const fullName = typeof address === 'string'
      ? address
      : address.fullName;
    if (!(await this.closeBlockingPopupIfPresent())) {
      return 'BLOCKED_BY_POPUP';
    }

    const card = typeof address === 'string'
      ? this.getAddressCard(fullName)
      : this.getAddressCardForData(address);
    if (await card.count() === 0) {
      console.info(`[AddressPage] Address is already absent: ${fullName}`);
      return true;
    }
    if (!(await card.isVisible())) {
      console.warn(
        `[AddressPage] Address card for "${fullName}" is still in the DOM but not visible; refusing to treat it as deleted.`
      );
      return false;
    }

    await card.hover();

    const deleteByRole = card.getByRole('link', {
      name: /delete|remove/i,
      includeHidden: true
    }).or(card.getByRole('button', {
      name: /delete|remove/i,
      includeHidden: true
    }));
    const deleteAction = deleteByRole.filter({ visible: true }).first();

    if (!(await deleteAction.isVisible())) {
      console.warn(
        `[AddressPage] No visible delete action was found for "${fullName}".`
      );
      return false;
    }
    console.info(`[AddressPage] Delete button found: ${fullName}`);
    await deleteAction.click();

    const failedHeading = this.page.getByRole('heading', {
      name: 'Removal failed',
      exact: true
    }).filter({ visible: true }).first();
    const confirmationHeading = this.page.getByRole('heading', {
      name: 'Confirm Deletion',
      exact: true
    });
    const confirmationDialog = this.page.getByRole('dialog').filter({
      has: confirmationHeading
    }).or(this.page.getByRole('alertdialog').filter({
      has: confirmationHeading
    })).first();
    const restrictedMessage = this.page.getByText(
      /This address is used as your residential address for digital purchases/i
    ).filter({ visible: true }).first();
    const confirmButton = confirmationDialog.getByRole('button', {
      name: /^(?:yes|submit|remove|delete|confirm)$/i
    }).first();

    type DeleteOutcome = 'restricted' | 'failed' | 'confirmation' | 'deleted';
    const waitForOutcome = async (
      watchConfirmation: boolean
    ): Promise<DeleteOutcome> => {
      let outcome: DeleteOutcome | 'pending' = 'pending';
      await expect.poll(async () => {
        if (await restrictedMessage.isVisible()) {
          outcome = 'restricted';
        } else if (await failedHeading.isVisible()) {
          outcome = 'failed';
        } else if (
          watchConfirmation &&
          await confirmButton.isVisible()
        ) {
          outcome = 'confirmation';
        } else if (await card.count() === 0) {
          outcome = 'deleted';
        }

        return outcome;
      }, {
        timeout: 10000,
        message: `No deletion result appeared for "${fullName}"`
      }).not.toBe('pending');
      if (outcome === 'pending') {
        throw new Error(
          `No deletion result appeared for "${fullName}"`
        );
      }
      return outcome;
    };

    let outcome = await waitForOutcome(true);
    if (outcome === 'confirmation') {
      await confirmButton.click();
      outcome = await waitForOutcome(false);
    }

    if (outcome === 'restricted') {
      await this.closeBlockingPopupIfPresent();
      return 'DELETE_RESTRICTED';
    }

    if (outcome === 'failed') {
      await this.closeBlockingPopupIfPresent();
      return false;
    }

    if (outcome !== 'deleted' || await card.count() > 0) {
      return false;
    }

    for (const [key, trackedAddress] of this.createdTestAddresses) {
      if (trackedAddress.fullName === fullName) {
        this.createdTestAddresses.delete(key);
        break;
      }
    }
    return true;
  }

  async setDefaultAddress(address: AddressData): Promise<boolean> {
    const addressKey = this.addressKey(address);
    if (!this.createdTestAddresses.has(addressKey)) {
      console.warn(
        `[AddressPage] Refusing to set an address that was not created by this test: ${address.fullName}`
      );
      return false;
    }

    if (!(await this.closeBlockingPopupIfPresent())) {
      console.warn(
        `[AddressPage] Skipping default-address change because a blocking popup remains open: ${address.fullName}`
      );
      return false;
    }

    const card = this.getAddressCard(
      address.fullName,
      address.addressLine1,
      address.addressLine2
    );
    await expect(card).toBeVisible();

    if (await this.isAddressDefault(card)) {
      return true;
    }

    const setDefaultButton = card.getByRole('link', {
      name: /^Set this address as default$/i
    });

    await expect(setDefaultButton).toBeVisible();
    await setDefaultButton.click();
    await expect.poll(
      () => this.isAddressDefault(this.getAddressCard(
        address.fullName,
        address.addressLine1,
        address.addressLine2
      )),
      { timeout: 20000 }
    ).toBe(true);
    return true;
  }

  async getDefaultAddressIdentity(): Promise<AddressIdentity | null> {
    const defaultImage = this.page.getByRole('img', {
      name: DEFAULT_ADDRESS_IMAGE_NAME
    }).filter({ visible: true }).first();
    const card = this.page.locator('.address-column')
      .filter({ has: defaultImage })
      .first();

    if (!(await card.count())) {
      if (!(await defaultImage.count())) {
        return null;
      }

      throw new Error(
        'Could not identify the address card marked as the default address.'
      );
    }

    const tile = card.locator(
      '[id^="ya-myab-display-address-block-"].normal-desktop-address-tile'
    ).first();
    const lines = (await tile.locator('li').allTextContents())
      .map(line => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const fullName = (await tile.locator('h5').first().textContent())?.trim();
    const addressLine1 = lines[1];
    const cityStatePostal = lines.find(line => /\b\d{6}\b/.test(line));

    if (!fullName || !addressLine1 || !cityStatePostal) {
      throw new Error(
        'Could not read the name and location from the default address card.'
      );
    }

    return { fullName, addressLine1, cityStatePostal };
  }

  async restoreDefaultAddress(identity: AddressIdentity): Promise<void> {
    if (!(await this.closeBlockingPopupIfPresent())) {
      throw new Error('Cannot restore the default address while a popup is open.');
    }

    const card = this.getAddressCards(
      identity.fullName,
      identity.addressLine1
    ).filter({ hasText: identity.cityStatePostal }).first();
    await expect(card).toBeVisible();
    if (await this.isAddressDefault(card)) {
      return;
    }

    const setDefaultButton = card.getByRole('link', {
      name: /^Set this address as default$/i
    });
    await expect(setDefaultButton).toBeVisible();
    await setDefaultButton.click();
    await expect.poll(
      () => this.isAddressDefault(card),
      { timeout: 20000 }
    ).toBe(true);
  }

  async closeBlockingPopupIfPresent(): Promise<boolean> {
    const errorIndicator = this.page.getByRole('heading', {
      name: /error|failed/i
    }).or(this.page.getByText(/Removal failed/i)).or(this.page.locator(
      '[role="alert"], .a-alert-error, .a-alert-inline-error'
    )).filter({ visible: true });
    const blockingPopup = this.page.locator(
      '[role="alertdialog"], [role="dialog"], [aria-modal="true"], ' +
      '.a-modal, .a-modal-scroller, .a-popover-modal, .a-popover, ' +
      '.a-popover-wrapper'
    ).filter({ visible: true }).filter({
      has: errorIndicator
    }).last();

    if (!(await blockingPopup.isVisible())) {
      return true;
    }

    const waitUntilClosed = async (): Promise<boolean> => {
      try {
        await blockingPopup.waitFor({ state: 'hidden', timeout: 5000 });
        return true;
      } catch (error) {
        if (error instanceof Error && error.name === 'TimeoutError') {
          return false;
        }
        throw error;
      }
    };

    const tryCloseWith = async (
      locator: Locator,
      method: string
    ): Promise<boolean> => {
      const closeControl = locator.filter({ visible: true }).first();
      if (!(await closeControl.isVisible())) {
        return false;
      }

      try {
        await closeControl.click({ timeout: 5000 });
      } catch (error) {
        if (
          error instanceof Error &&
          (error.name === 'TimeoutError' ||
            /detached|not visible|intercepts pointer/i.test(error.message))
        ) {
          console.warn(
            `[AddressPage] Could not close blocking popup using ${method}: ${error.message}`
          );
          return false;
        }
        throw error;
      }

      return waitUntilClosed();
    };

    const dialogCloseButtons = blockingPopup.locator(
      'button.a-button-close, a.a-button-close, .a-button-close, ' +
      '.a-popover-close, [data-action="a-popover-close"], ' +
      '[data-action="a-modal-close"], ' +
      'button[aria-label*="close" i], a[aria-label*="close" i], ' +
      '[role="button"][aria-label*="close" i], .a-icon-close'
    );
    if (
      await tryCloseWith(
        dialogCloseButtons,
        'dialog X button'
      )
    ) {
      return true;
    }

    const dismissButtons = blockingPopup.getByRole('button', {
      name: /^(?:ok|got it|close|dismiss|cancel)$/i
    });
    if (await tryCloseWith(dismissButtons, 'dialog dismiss button')) {
      return true;
    }

    await this.page.keyboard.press('Escape');
    if (await waitUntilClosed()) {
      return true;
    }

    const closeLinks = blockingPopup.getByRole('link', {
      name: /^(?:close|dismiss|cancel)$/i
    });
    if (await tryCloseWith(closeLinks, 'dialog close link')) {
      return true;
    }

    console.warn(
      '[AddressPage] Blocking error popup remains open after trying all close methods.'
    );
    return false;
  }

  async getDefaultAddressCount(
    testAddresses: AddressData[]
  ): Promise<number> {
    let defaultCount = 0;
    const countedAddresses = new Set<string>();

    for (const address of testAddresses) {
      const key = this.addressKey(address);
      if (
        !this.createdTestAddresses.has(key) ||
        countedAddresses.has(key)
      ) {
        continue;
      }

      countedAddresses.add(key);
      const card = this.getAddressCard(
        address.fullName,
        address.addressLine1,
        address.addressLine2
      );
      if (await this.isAddressDefault(card)) {
        defaultCount += 1;
      }
    }

    return defaultCount;
  }

  async verifyDefaultAddress(address: AddressData): Promise<void> {
    if (!this.createdTestAddresses.has(this.addressKey(address))) {
      throw new Error(
        `Cannot verify a default address that was not created by this test: ${address.fullName}`
      );
    }

    const card = this.getAddressCard(
      address.fullName,
      address.addressLine1,
      address.addressLine2
    );
    await expect(card).toBeVisible();
    await expect(
      card.getByRole('img', { name: DEFAULT_ADDRESS_IMAGE_NAME })
    ).toBeVisible();
  }

  async expectFieldRejected(field: Locator): Promise<void> {
    await expect.poll(async () => {
      const nativeInvalid = await field.evaluate(element => {
        if (
          element instanceof HTMLInputElement ||
          element instanceof HTMLSelectElement ||
          element instanceof HTMLTextAreaElement
        ) {
          return !element.validity.valid;
        }

        return false;
      });

      return (
        nativeInvalid ||
        (await field.getAttribute('aria-invalid')) === 'true' ||
        (await this.validationErrors.count()) > 0
      );
    }, {
      timeout: 5000,
      message: 'Expected Amazon to reject the invalid address field'
    }).toBe(true);
  }

  async getMaximumLength(field: Locator): Promise<number> {
    const attribute = await field.getAttribute('maxlength');
    const maximumLength = Number(attribute);

    if (!attribute || !Number.isInteger(maximumLength) || maximumLength < 1) {
      throw new Error(
        `The address field does not expose a valid maxlength: ${attribute}`
      );
    }

    return maximumLength;
  }

  private async isAddressDefault(card: Locator): Promise<boolean> {
    return (
      (await card.getByText(DEFAULT_ADDRESS_MARKER, {
        exact: true
      }).filter({ visible: true }).count()) > 0 ||
      (await card.getByRole('img', {
        name: DEFAULT_ADDRESS_IMAGE_NAME
      }).filter({ visible: true }).count()) > 0
    );
  }

  private addressKey(address: AddressData): string {
    return [
      address.fullName,
      address.mobileNumber,
      address.pincode,
      address.addressLine1,
      address.addressLine2 ?? '',
      address.landmark ?? '',
      address.city,
      address.state
    ].join('|').toLocaleLowerCase();
  }

  private async assertAuthenticated(): Promise<void> {
    const cookies = await this.page.context().cookies(
      'https://www.amazon.in'
    );
    const hasSessionCookie = cookies.some(cookie =>
      AUTH_COOKIE_NAMES.has(cookie.name)
    );

    if (!hasSessionCookie) {
      throw new Error(
        'Amazon authentication cookies were not loaded. Run the auth-setup project to refresh the saved storage state.'
      );
    }

    const accountLabel = this.page.locator(
      '#nav-link-accountList-nav-line-1'
    );

    await expect(accountLabel).toBeVisible({
      timeout: 15000
    });
    await expect(accountLabel).not.toContainText(/sign in/i);
  }
}
