import type { Locator, Page } from '@playwright/test';

export type PaymentMethod =
  | 'Credit Card'
  | 'Debit Card'
  | 'UPI'
  | 'Net Banking'
  | 'Cash on Delivery'
  | 'EMI'
  | 'Wallets';

const CART_URL = 'https://www.amazon.in/gp/cart/view.html';

const PAYMENT_METHODS: PaymentMethod[] = [
  'Credit Card',
  'Debit Card',
  'UPI',
  'Net Banking',
  'Cash on Delivery',
  'EMI',
  'Wallets'
];

const PAYMENT_METHOD_PATTERNS: Record<PaymentMethod, RegExp> = {
  'Credit Card': /\bcredit(?:\s+and\s+debit)?\s+cards?\b|\bcredit card\b/i,
  'Debit Card': /\bdebit(?:\s+and\s+credit)?\s+cards?\b|\bdebit card\b/i,
  UPI: /\bUPI(?:\s+ID)?\b/i,
  'Net Banking': /\bnet\s+banking\b/i,
  'Cash on Delivery': /\b(?:cash|pay)\s+on\s+delivery\b|\bPOD\b/i,
  EMI: /\bEMI\b|\bmonthly instal?ments?\b/i,
  Wallets: /\bwallets?\b/i
};

export class PaymentPage {
  readonly page: Page;
  readonly checkoutButton: Locator;
  readonly deliveryAddressHeading: Locator;
  readonly deliverToThisAddressButton: Locator;
  readonly paymentPanel: Locator;
  readonly paymentMethodHeading: Locator;
  readonly purchaseLimitMessage: Locator;
  readonly checkoutTotalText: Locator;
  readonly orderConfirmationHeading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.checkoutButton = page.getByRole('button', {
      name: /^Proceed to (?:checkout|Buy\b)/i
    }).filter({ visible: true }).first();
    this.deliveryAddressHeading = page.getByRole('heading', {
      name: /^Select a delivery address$/i
    }).filter({ visible: true }).first();
    this.deliverToThisAddressButton = page.getByRole('button', {
      name: /^Deliver to this address$/i
    }).filter({ visible: true }).first();
    this.paymentPanel = page.locator('#checkout-payment-option-panel');
    this.paymentMethodHeading = this.paymentPanel.getByRole('heading', {
      name: /^Payment method$/i
    }).filter({ visible: true }).first();
    this.purchaseLimitMessage = page.getByText(
      /reached the purchase limit|maximum allowable/i
    ).filter({ visible: true }).first();
    this.checkoutTotalText = page.getByText(/Order Total/i)
      .filter({ visible: true })
      .first();
    this.orderConfirmationHeading = page.getByRole('heading', {
      name: /order placed|order confirmed|order received/i
    }).filter({ visible: true }).first();
  }

  async openPaymentPage(): Promise<void> {
    await this.page.goto(CART_URL, {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    if (!(await this.checkoutButton.isVisible())) {
      return;
    }

    await this.checkoutButton.click();

    if (await this.deliveryAddressHeading.isVisible()) {
      if (await this.deliverToThisAddressButton.isVisible()) {
        await this.deliverToThisAddressButton.click();
      }
    }
  }

  async isPaymentPageDisplayed(): Promise<boolean> {
    if (
      !(await this.paymentPanel.isVisible()) ||
      !(await this.paymentMethodHeading.isVisible()) ||
      await this.purchaseLimitMessage.isVisible()
    ) {
      return false;
    }

    return (await this.getAvailablePaymentMethods()).length > 0 ||
      await this.isCardNumberFieldDisplayed() ||
      await this.isUPIFieldDisplayed();
  }

  async getAvailablePaymentMethods(): Promise<PaymentMethod[]> {
    const availableMethods: PaymentMethod[] = [];

    for (const method of PAYMENT_METHODS) {
      if (await this.getPaymentMethodControl(method).isVisible()) {
        availableMethods.push(method);
      }
    }

    return availableMethods;
  }

  getPaymentMethodControl(method: PaymentMethod): Locator {
    const pattern = PAYMENT_METHOD_PATTERNS[method];

    return this.paymentPanel.getByRole('radio', { name: pattern })
      .or(this.paymentPanel.getByRole('checkbox', { name: pattern }))
      .or(this.paymentPanel.getByRole('button', { name: pattern }))
      .or(this.paymentPanel.getByRole('link', { name: pattern }))
      .or(this.paymentPanel.getByLabel(pattern))
      .or(this.paymentPanel.getByText(pattern))
      .filter({ visible: true })
      .first();
  }

  async selectPaymentMethod(method: PaymentMethod): Promise<boolean> {
    const pattern = PAYMENT_METHOD_PATTERNS[method];
    const radio = this.paymentPanel.getByRole('radio', { name: pattern })
      .filter({ visible: true })
      .first();
    const checkbox = this.paymentPanel.getByRole('checkbox', { name: pattern })
      .filter({ visible: true })
      .first();

    if (await radio.isVisible()) {
      await radio.check();
      return true;
    }

    if (await checkbox.isVisible()) {
      await checkbox.check();
      return true;
    }

    const control = this.getPaymentMethodControl(method);
    if (!(await control.isVisible())) {
      return false;
    }

    await control.click();
    return true;
  }

  async isPaymentMethodSelected(method: PaymentMethod): Promise<boolean> {
    const pattern = PAYMENT_METHOD_PATTERNS[method];
    const radio = this.paymentPanel.getByRole('radio', { name: pattern })
      .filter({ visible: true })
      .first();
    const checkbox = this.paymentPanel.getByRole('checkbox', { name: pattern })
      .filter({ visible: true })
      .first();

    if (await radio.isVisible()) {
      return radio.isChecked();
    }

    if (await checkbox.isVisible()) {
      return checkbox.isChecked();
    }

    const control = this.getPaymentMethodControl(method);
    if (!(await control.isVisible())) {
      return false;
    }

    const ariaChecked = await control.getAttribute('aria-checked');
    const ariaPressed = await control.getAttribute('aria-pressed');
    return ariaChecked === 'true' || ariaPressed === 'true';
  }

  async getSelectedPaymentMethodCount(): Promise<number> {
    let selectedCount = 0;

    for (const method of PAYMENT_METHODS) {
      if (await this.isPaymentMethodSelected(method)) {
        selectedCount += 1;
      }
    }

    return selectedCount;
  }

  async selectCreditCard(): Promise<boolean> {
    return this.selectPaymentMethod('Credit Card');
  }

  async selectDebitCard(): Promise<boolean> {
    return this.selectPaymentMethod('Debit Card');
  }

  async selectUPI(): Promise<boolean> {
    return this.selectPaymentMethod('UPI');
  }

  async selectNetBanking(): Promise<boolean> {
    return this.selectPaymentMethod('Net Banking');
  }

  async selectCashOnDelivery(): Promise<boolean> {
    return this.selectPaymentMethod('Cash on Delivery');
  }

  getCardNumberField(): Locator {
    return this.getPaymentField(/card number|credit card number/i);
  }

  getCardHolderNameField(): Locator {
    return this.getPaymentField(/cardholder|card holder|name on card/i);
  }

  getExpiryDateField(): Locator {
    return this.getPaymentField(/expiry|expiration|valid through|MM\s*\/?\s*YY/i);
  }

  getCVVField(): Locator {
    return this.getPaymentField(/CVV|CVC|security code/i);
  }

  getUPIField(): Locator {
    return this.getPaymentField(/UPI(?:\s+ID)?/i);
  }

  async isCardNumberFieldDisplayed(): Promise<boolean> {
    return this.getCardNumberField().isVisible();
  }

  async isCardHolderNameFieldDisplayed(): Promise<boolean> {
    return this.getCardHolderNameField().isVisible();
  }

  async isExpiryDateFieldDisplayed(): Promise<boolean> {
    return this.getExpiryDateField().isVisible();
  }

  async isCVVFieldDisplayed(): Promise<boolean> {
    return this.getCVVField().isVisible();
  }

  async isUPIFieldDisplayed(): Promise<boolean> {
    return this.getUPIField().isVisible();
  }

  async enterCardNumber(cardNumber: string): Promise<boolean> {
    return this.fillPaymentField(this.getCardNumberField(), cardNumber);
  }

  async enterCardHolderName(name: string): Promise<boolean> {
    return this.fillPaymentField(this.getCardHolderNameField(), name);
  }

  async enterExpiryDate(expiryDate: string): Promise<boolean> {
    return this.fillPaymentField(this.getExpiryDateField(), expiryDate);
  }

  async enterCVV(cvv: string): Promise<boolean> {
    return this.fillPaymentField(this.getCVVField(), cvv);
  }

  async enterUPI(upiId: string): Promise<boolean> {
    return this.fillPaymentField(this.getUPIField(), upiId);
  }

  async submitPayment(): Promise<boolean> {
    const continueButton = this.paymentPanel.getByRole('button', {
      name: /^(?:continue|continue to review(?: order)?|use this payment method)$/i
    }).filter({ visible: true }).first();

    if (!(await continueButton.isVisible())) {
      return false;
    }

    await continueButton.click();
    return true;
  }

  async cancelPayment(): Promise<boolean> {
    if (!(await this.isPaymentPageDisplayed())) {
      return false;
    }

    const cancelControl = this.paymentPanel.getByRole('button', {
      name: /^(?:cancel|back to checkout|return to checkout)$/i
    }).or(this.paymentPanel.getByRole('link', {
      name: /^(?:cancel|back to checkout|return to checkout)$/i
    })).filter({ visible: true }).first();

    if (!(await cancelControl.isVisible())) {
      return false;
    }

    await cancelControl.click();
    return true;
  }

  async getValidationMessage(): Promise<string | null> {
    const alert = this.paymentPanel.getByRole('alert')
      .filter({ visible: true })
      .first();

    if (await alert.isVisible()) {
      return (await alert.innerText()).trim();
    }

    const validationText = this.paymentPanel.getByText(
      /required|invalid|enter a valid|please enter|select a payment/i
    ).filter({ visible: true }).first();

    if (await validationText.isVisible()) {
      return (await validationText.innerText()).trim();
    }

    return null;
  }

  async getTotalAmount(): Promise<number | null> {
    const total = this.paymentPanel.getByText(/Order Total/i)
      .filter({ visible: true })
      .first();
    return this.readAmountNearLabel(total);
  }

  async getCheckoutAmount(): Promise<number | null> {
    return this.readAmountNearLabel(this.checkoutTotalText);
  }

  async isOrderConfirmationDisplayed(): Promise<boolean> {
    return this.orderConfirmationHeading.isVisible();
  }

  async isCheckoutPageDisplayed(): Promise<boolean> {
    if (new URL(this.page.url()).pathname.includes('/checkout/')) {
      return true;
    }

    return this.page.getByRole('link', {
      name: 'Back to cart',
      exact: true
    }).isVisible();
  }

  private getPaymentField(pattern: RegExp): Locator {
    return this.paymentPanel.getByLabel(pattern)
      .or(this.paymentPanel.getByPlaceholder(pattern))
      .or(this.paymentPanel.getByRole('textbox', { name: pattern }))
      .filter({ visible: true })
      .first();
  }

  private async fillPaymentField(
    field: Locator,
    value: string
  ): Promise<boolean> {
    if (!(await field.isVisible())) {
      return false;
    }

    await field.fill(value);
    return true;
  }

  private async readAmountNearLabel(label: Locator): Promise<number | null> {
    if (!(await label.isVisible())) {
      return null;
    }

    const text = await label.evaluate(element => {
      let current: HTMLElement | null = element as HTMLElement;

      for (let depth = 0; current && depth < 4; depth += 1) {
        const content = (current.innerText || '').replace(/\s+/g, ' ');
        if (/Order Total/i.test(content) && /₹|INR|Rs\.?/i.test(content)) {
          return content;
        }
        current = current.parentElement;
      }

      return (element.textContent || '').replace(/\s+/g, ' ');
    });
    const amount = text.match(
      /Order Total[\s\S]{0,100}?(?:₹|INR|Rs\.?)\s*([\d,]+(?:\.\d{1,2})?)/i
    )?.[1];

    return amount ? Number(amount.replace(/,/g, '')) : null;
  }
}
