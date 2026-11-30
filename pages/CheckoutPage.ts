import type { Locator, Page } from '@playwright/test';

export class CheckoutPage {
  readonly page: Page;
  readonly proceedToCheckoutButton: Locator;
  readonly secureCheckoutLabel: Locator;
  readonly deliveryAddressesHeading: Locator;
  readonly addressOptions: Locator;
  readonly selectedAddressOptions: Locator;
  readonly selectedAddressOption: Locator;
  readonly unselectedVisibleAddressOptions: Locator;
  readonly showMoreAddressesButton: Locator;
  readonly addNewAddressLink: Locator;
  readonly deliverMultipleAddressesLink: Locator;
  readonly deliverToThisAddressButton: Locator;
  readonly paymentMethodHeading: Locator;
  readonly reviewItemsHeading: Locator;
  readonly orderTotalText: Locator;

  constructor(page: Page) {
    this.page = page;
    this.proceedToCheckoutButton = page.locator(
      'input[name="proceedToRetailCheckout"]'
    );
    this.secureCheckoutLabel = page.getByRole('button', {
      name: 'Learn more about secure checkout',
      exact: true
    });
    this.deliveryAddressesHeading = page.locator(
      '#delivery-addresses-section-header-id'
    );
    this.addressOptions = page.locator(
      'input[type="radio"][name="destinationSubmissionUrl"]'
    );
    this.selectedAddressOptions = page.locator(
      'input[type="radio"][name="destinationSubmissionUrl"]:checked'
    );
    this.selectedAddressOption = this.selectedAddressOptions.first();
    this.unselectedVisibleAddressOptions = page.locator(
      'input[type="radio"][name="destinationSubmissionUrl"]:not(:checked)'
    ).filter({ visible: true });
    this.showMoreAddressesButton = page.getByRole('button', {
      name: /^Show more addresses$/i
    });
    this.addNewAddressLink = page.getByRole('link', {
      name: /^Add a new delivery address$/i
    });
    this.deliverMultipleAddressesLink = page.getByRole('link', {
      name: /^Deliver to multiple addresses$/i
    });
    this.deliverToThisAddressButton = page.getByRole('button', {
      name: /^Deliver to this address$/i
    }).filter({ visible: true }).first();
    this.paymentMethodHeading = page.getByRole('heading', {
      name: 'Payment method',
      exact: true
    }).filter({ visible: true }).first();
    this.reviewItemsHeading = page.getByRole('heading', {
      name: 'Review items and shipping',
      exact: true
    }).filter({ visible: true }).first();
    this.orderTotalText = page.getByText(/Order Total/i)
      .filter({ visible: true })
      .first();
  }

  getVisibleAddressOptions(): Locator {
    return this.addressOptions.filter({ visible: true });
  }

  getAddressCard(addressOption: Locator): Locator {
    return addressOption.locator('xpath=../..');
  }

  getSelectedAddressCard(): Locator {
    return this.getAddressCard(this.selectedAddressOption);
  }

  getAddressName(addressOption: Locator = this.selectedAddressOption): Locator {
    return this.getAddressCard(addressOption).locator('.a-text-bold').first();
  }

  getAddressEditLink(addressOption: Locator = this.selectedAddressOption): Locator {
    return this.getAddressCard(addressOption).getByRole('link', {
      name: /^Edit address$/i
    });
  }

  getDeliveryInstructionsLink(
    addressOption: Locator = this.selectedAddressOption
  ): Locator {
    return this.getAddressCard(addressOption).getByRole('link', {
      name: /^Add delivery instructions$/i
    });
  }

  async proceedFromCart(): Promise<void> {
    await this.proceedToCheckoutButton.first().click();
    await this.secureCheckoutLabel.waitFor({ state: 'visible' });
    await this.deliveryAddressesHeading.waitFor({ state: 'visible' });
  }

  async selectDeliveryAddress(addressOption: Locator): Promise<void> {
    await addressOption.check();
  }

  async showMoreAddresses(): Promise<void> {
    await this.showMoreAddressesButton.click();
  }

  async getAddressNameText(
    addressOption: Locator = this.selectedAddressOption
  ): Promise<string> {
    return (await this.getAddressName(addressOption).innerText()).trim();
  }

  async getAddressDetailsText(
    addressOption: Locator = this.selectedAddressOption
  ): Promise<string> {
    return (await this.getAddressCard(addressOption).innerText()).trim();
  }
}
