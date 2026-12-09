import type { Locator, Page } from '@playwright/test';

const ORDERS_URL =
  'https://www.amazon.in/gp/css/order-history?ref_=nav_orders_first';

export class ReturnsRefundsPage {
  readonly page: Page;
  readonly ordersHeading: Locator;
  readonly orderCards: Locator;
  readonly yearFilter: Locator;
  readonly yearFilterForm: Locator;
  readonly returnActionControl: Locator;
  readonly refundStatusAction: Locator;
  readonly returnPageHeading: Locator;
  readonly returnReasonDropdown: Locator;
  readonly returnCommentsField: Locator;
  readonly refundOptionControl: Locator;
  readonly replacementOptionControl: Locator;
  readonly returnSummaryHeading: Locator;
  readonly returnSubmitButton: Locator;
  readonly returnContinueButton: Locator;
  readonly returnConfirmationHeading: Locator;
  readonly validationMessage: Locator;
  readonly refundStatusHeading: Locator;
  readonly refundAmountHeading: Locator;
  readonly returnedOrderStatus: Locator;
  readonly returnHistoryLink: Locator;
  readonly returnReferenceText: Locator;
  readonly pageBody: Locator;
  readonly pickupAddressSection: Locator;

  constructor(page: Page) {
    this.page = page;
    this.ordersHeading = page.locator('h1').filter({
  hasText: 'Your Orders'
});
    this.orderCards = page.locator('.order-card');
    this.yearFilter = page.locator('#time-filter');
    this.yearFilterForm = page.locator('form.js-time-filter-form');
    this.returnActionControl = page.getByRole('link', {
      name: /return or replace items/i
    }).or(page.getByRole('button', {
      name: /return or replace items/i
    })).filter({ visible: true });
    this.refundStatusAction = page.getByRole('button', {
      name: /view return\/refund status/i
    }).or(page.getByRole('link', {
      name: /view return\/refund status/i
    })).filter({ visible: true });
    this.returnPageHeading = page.getByRole('heading', {
      name: /return|replace|reason/i
    }).filter({ visible: true }).first();
    this.returnReasonDropdown = page.getByRole('combobox', {
      name: /return reason|reason for return/i
    }).or(page.getByLabel(/return reason|reason for return/i))
      .filter({ visible: true })
      .first();
    this.returnCommentsField = page.getByRole('textbox', {
      name: /comments/i
    }).or(page.getByLabel(/comments/i))
      .or(page.getByPlaceholder(/comments/i))
      .filter({ visible: true })
      .first();
    this.refundOptionControl = page.getByRole('radio', {
      name: /refund/i
    }).or(page.getByRole('checkbox', {
      name: /refund/i
    })).filter({ visible: true }).first();
    this.replacementOptionControl = page.getByRole('radio', {
      name: /replacement|replace item/i
    }).or(page.getByRole('checkbox', {
      name: /replacement|replace item/i
    })).filter({ visible: true }).first();
    this.returnSummaryHeading = page.getByRole('heading', {
      name: /return summary|refund summary|review your return/i
    }).filter({ visible: true }).first();
    this.returnSubmitButton = page.getByRole('button', {
      name: /submit return|submit request|request return|confirm return/i
    }).filter({ visible: true }).first();
    this.returnContinueButton = page.getByRole('button', {
      name: /^continue$/i
    }).filter({ visible: true }).first();
    this.returnConfirmationHeading = page.getByRole('heading', {
      name: /return (?:request )?(?:submitted|received|confirmed)|request submitted|thank you/i
    }).filter({ visible: true }).first();
    this.validationMessage = page.getByRole('alert')
      .or(page.getByText(/select a return reason|return reason is required|required field/i))
      .filter({ visible: true })
      .first();
    this.refundStatusHeading = page.getByRole('heading', {
      name: /we(?:'|’)ve credited your refund|refund (?:initiated|issued|credited)|return complete/i
    }).filter({ visible: true }).first();
    this.refundAmountHeading = page.getByRole('heading', {
      name: /total refund/i
    }).filter({ visible: true }).first();
    this.returnedOrderStatus = page.getByText(
      /\b(?:Refunded|Return complete|Your return is complete)\b/i
    ).filter({ visible: true }).first();
    this.returnHistoryLink = page.getByRole('link', {
      name: /your refunds/i
    }).filter({ visible: true }).first();
    this.returnReferenceText = page.getByText(
      /(?:return|rma).{0,35}(?:reference|authorization|request|id|number)/i
    ).filter({ visible: true }).first();
    this.pageBody = page.locator('body');
    this.pickupAddressSection = page.getByText(
  /pickup address|address for pickup|pickup location/i
).first();
  }

 async openOrdersPage(): Promise<void> {
  await this.page.goto(
    'https://www.amazon.in/gp/css/order-history?ref_=nav_orders_first',
    {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    }
  );

  await this.ordersHeading.waitFor({
    state: 'visible',
    timeout: 30000
  });
}


  async getAvailableOrderYears(): Promise<string[]> {
    if (!(await this.yearFilter.isVisible())) {
      return [];
    }

    const values = await this.yearFilter.locator('option').evaluateAll(options =>
      options
        .map(option => option.getAttribute('value'))
        .filter((value): value is string =>
          value !== null && /^year-\d{4}$/.test(value)
        )
    );

    return values.map(value => value.slice('year-'.length));
  }

  async filterOrdersByYear(year: string): Promise<void> {
    const value = `year-${year}`;
    await this.yearFilter.selectOption(value);
    await this.yearFilterForm.evaluate(form => {
      (form as HTMLFormElement).requestSubmit();
    });
    await this.page.waitForURL(
      url => url.searchParams.get('timeFilter') === value
    );
    await this.ordersHeading.waitFor({ state: 'visible' });
  }

  async findReturnEligibleOrder(): Promise<Locator | null> {
    for (const year of await this.getAvailableOrderYears()) {
      await this.filterOrdersByYear(year);
      const eligibleOrders = this.orderCards.filter({
        has: this.returnActionControl
      });

      if (await eligibleOrders.count()) {
        return eligibleOrders.first();
      }
    }

    return null;
  }

  async findNonReturnableOrder(): Promise<Locator | null> {
    for (const year of await this.getAvailableOrderYears()) {
      await this.filterOrdersByYear(year);
      const nonReturnableOrders = this.orderCards.filter({
        hasNot: this.returnActionControl
      });

      if (await nonReturnableOrders.count()) {
        return nonReturnableOrders.first();
      }
    }

    return null;
  }

  async findReturnedOrder(): Promise<Locator | null> {
    for (const year of await this.getAvailableOrderYears()) {
      await this.filterOrdersByYear(year);
      const returnedOrders = this.orderCards.filter({
        hasText: /Refunded|Return complete|Your return is complete/i
      });

      if (await returnedOrders.count()) {
        return returnedOrders.first();
      }
    }

    return null;
  }

  async findOrderWithRefundStatus(): Promise<Locator | null> {
    for (const year of await this.getAvailableOrderYears()) {
      await this.filterOrdersByYear(year);
      const ordersWithStatus = this.orderCards.filter({
        has: this.refundStatusAction
      });

      if (await ordersWithStatus.count()) {
        return ordersWithStatus.first();
      }
    }

    return null;
  }

  getReturnActionControl(orderCard?: Locator): Locator {
    if (orderCard) {
      return orderCard.getByRole('link', {
        name: /return or replace items/i
      }).or(orderCard.getByRole('button', {
        name: /return or replace items/i
      })).filter({ visible: true }).first();
    }

    return this.returnActionControl.first();
  }

  getRefundStatusAction(orderCard?: Locator): Locator {
    if (orderCard) {
      return orderCard.getByRole('button', {
        name: /view return\/refund status/i
      }).or(orderCard.getByRole('link', {
        name: /view return\/refund status/i
      })).filter({ visible: true }).first();
    }

    return this.refundStatusAction.first();
  }

  async openReturnPage(): Promise<boolean> {
    const eligibleOrder = await this.findReturnEligibleOrder();
    if (!eligibleOrder) {
      return false;
    }

    const returnAction = this.getReturnActionControl(eligibleOrder);
    if (!(await returnAction.isVisible())) {
      return false;
    }

    await returnAction.click();
    await this.returnPageHeading.waitFor({ state: 'visible' });
    return true;
  }

  async isReturnOptionVisible(orderCard?: Locator): Promise<boolean> {
    return this.getReturnActionControl(orderCard).isVisible();
  }

  getReturnReasonDropdown(): Locator {
    return this.returnReasonDropdown;
  }

  async selectReturnReason(reason?: string): Promise<boolean> {
    if (!(await this.returnReasonDropdown.isVisible())) {
      return false;
    }

    const options = await this.returnReasonDropdown.locator('option')
      .evaluateAll(elements => elements.map(option => ({
        value: option.getAttribute('value') || '',
        label: (option.textContent || '').trim()
      })));
    const availableOptions = options.filter(option =>
      option.value !== '' &&
      !/select|choose.*reason/i.test(option.label)
    );
    const requestedOption = reason
      ? availableOptions.find(option =>
        option.label.toLowerCase() === reason.toLowerCase() ||
        option.value.toLowerCase() === reason.toLowerCase()
      )
      : availableOptions[0];

    if (!requestedOption) {
      return false;
    }

    await this.returnReasonDropdown.selectOption(requestedOption.value);
    return true;
  }

  async clearReturnReason(): Promise<boolean> {
    if (!(await this.returnReasonDropdown.isVisible())) {
      return false;
    }

    const emptyOption = await this.returnReasonDropdown.locator('option')
      .evaluateAll(options => options.some(option =>
        option.getAttribute('value') === ''
      ));

    if (!emptyOption) {
      return false;
    }

    await this.returnReasonDropdown.selectOption('');
    return true;
  }

  async getSelectedReturnReason(): Promise<string | null> {
    if (!(await this.returnReasonDropdown.isVisible())) {
      return null;
    }

    const value = await this.returnReasonDropdown.inputValue();
    const selected = await this.returnReasonDropdown.locator('option:checked')
      .textContent();
    const label = selected?.trim() || '';

    if (!value.trim() || /^(?:select|choose)\b/i.test(label)) {
      return null;
    }

    return label || value;
  }

  async enterReturnComments(comments: string): Promise<boolean> {
    if (!(await this.returnCommentsField.isVisible())) {
      return false;
    }

    await this.returnCommentsField.fill(comments);
    return true;
  }

  async getReturnCommentsMaxLength(): Promise<number | null> {
    if (!(await this.returnCommentsField.isVisible())) {
      return null;
    }

    return this.returnCommentsField.evaluate(element => {
      if (
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement
      ) {
        return element.maxLength;
      }

      return null;
    });
  }

  async selectRefundOption(): Promise<boolean> {
    if (!(await this.refundOptionControl.isVisible())) {
      return false;
    }

    const role = await this.refundOptionControl.getAttribute('type');
    if (role === 'radio' || role === 'checkbox') {
      await this.refundOptionControl.check();
    } else {
      await this.refundOptionControl.click();
    }
    return true;
  }

  async selectReplacementOption(): Promise<boolean> {
    if (!(await this.replacementOptionControl.isVisible())) {
      return false;
    }

    const type = await this.replacementOptionControl.getAttribute('type');
    if (type === 'radio' || type === 'checkbox') {
      await this.replacementOptionControl.check();
    } else {
      await this.replacementOptionControl.click();
    }
    return true;
  }

  async isRefundOptionSelected(): Promise<boolean> {
    if (!(await this.refundOptionControl.isVisible())) {
      return false;
    }

    const type = await this.refundOptionControl.getAttribute('type');
    if (type === 'radio' || type === 'checkbox') {
      return this.refundOptionControl.isChecked();
    }

    return (
      await this.refundOptionControl.getAttribute('aria-checked')
    ) === 'true';
  }

  async isReplacementOptionSelected(): Promise<boolean> {
    if (!(await this.replacementOptionControl.isVisible())) {
      return false;
    }

    const type = await this.replacementOptionControl.getAttribute('type');
    if (type === 'radio' || type === 'checkbox') {
      return this.replacementOptionControl.isChecked();
    }

    return (
      await this.replacementOptionControl.getAttribute('aria-checked')
    ) === 'true';
  }

  async submitReturnRequest(): Promise<boolean> {
    if (
      await this.returnReasonDropdown.isVisible() &&
      !(await this.getSelectedReturnReason())
    ) {
      return false;
    }

    if (await this.returnCommentsField.isVisible()) {
      const commentsRequired = await this.returnCommentsField.evaluate(element =>
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement
          ? element.required
          : false
      );
      if (
        commentsRequired &&
        !(await this.returnCommentsField.inputValue()).trim()
      ) {
        return false;
      }
    }

    if (
      !(await this.returnSubmitButton.isVisible()) ||
      !(await this.returnSubmitButton.isEnabled())
    ) {
      return false;
    }

    await this.returnSubmitButton.click();
    await this.returnConfirmationHeading.waitFor({ state: 'visible' });
    return true;
  }

  async triggerReturnReasonValidation(): Promise<boolean> {
    if (
      !(await this.returnReasonDropdown.isVisible()) ||
      !(await this.clearReturnReason()) ||
      !(await this.returnContinueButton.isVisible())
    ) {
      return false;
    }

    await this.returnContinueButton.click();
    return true;
  }

  async getValidationMessage(): Promise<string | null> {
    if (!(await this.validationMessage.isVisible())) {
      return null;
    }

    return (await this.validationMessage.innerText()).trim();
  }

  async isReturnSummaryDisplayed(): Promise<boolean> {
    return this.returnSummaryHeading.isVisible();
  }

  getReturnedOrderStatusLocator(orderCard: Locator): Locator {
    return orderCard.getByText(
      /\b(?:Refunded|Return complete|Your return is complete)\b/i
    ).filter({ visible: true }).first();
  }

  async isReturnConfirmationDisplayed(): Promise<boolean> {
    return this.returnConfirmationHeading.isVisible();
  }

  async getReturnReferenceId(): Promise<string | null> {
    const rmaId = new URL(this.page.url()).searchParams.get('rmaId');
    if (rmaId) {
      return rmaId;
    }

    if (!(await this.returnReferenceText.isVisible())) {
      return null;
    }

    const text = await this.returnReferenceText.innerText();
    const reference = text.match(
      /(?:return|rma).{0,35}(?:reference|authorization|request|id|number)\s*[:#-]?\s*([A-Z0-9-]{5,})/i
    )?.[1];
    return reference || null;
  }

  async openRefundStatus(): Promise<boolean> {
    const order = await this.findOrderWithRefundStatus();
    if (!order) {
      return false;
    }

    const statusAction = this.getRefundStatusAction(order);
    if (!(await statusAction.isVisible())) {
      return false;
    }

    await statusAction.click();
    await this.page.waitForURL(url =>
      /\/spr\/returns\/prep/i.test(url.pathname)
    );
    return true;
  }

  async getRefundStatus(): Promise<string | null> {
    if (await this.refundStatusHeading.isVisible()) {
      return (await this.refundStatusHeading.innerText()).trim();
    }

    if (await this.returnedOrderStatus.isVisible()) {
      return (await this.returnedOrderStatus.innerText()).trim();
    }

    return null;
  }

  async getRefundAmount(): Promise<number | null> {
    if (!(await this.refundAmountHeading.isVisible())) {
      return null;
    }

    const text = await this.refundAmountHeading.innerText();
    const amount = text.match(
      /(?:₹|INR|Rs\.?)\s*([\d,]+(?:\.\d{1,2})?)/i
    )?.[1];

    return amount ? Number(amount.replace(/,/g, '')) : null;
  }

  async getReturnedOrderStatus(orderCard?: Locator): Promise<string | null> {
    if (orderCard) {
      const status = orderCard.getByText(
        /\b(?:Refunded|Return complete|Your return is complete)\b/i
      ).filter({ visible: true }).first();
      return (await status.isVisible()) ? (await status.innerText()).trim() : null;
    }

    if (await this.returnedOrderStatus.isVisible()) {
      return (await this.returnedOrderStatus.innerText()).trim();
    }

    return null;
  }

  async isReturnButtonVisible(): Promise<boolean> {
    return this.returnActionControl.first().isVisible();
  }

  async openReturnHistory(): Promise<boolean> {
    if (!(await this.returnHistoryLink.isVisible())) {
      return false;
    }

    await this.returnHistoryLink.click();
    await this.page.waitForURL(url =>
      /\/pay\/history/i.test(url.pathname)
    );
    return true;
  }
  async isPickupAddressVisible(): Promise<boolean> {
  return this.pickupAddressSection.isVisible();
}
}
