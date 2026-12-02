import type { Locator, Page } from '@playwright/test';

export class OrderManagementPage {
  readonly page: Page;
  readonly yourOrdersHeading: Locator;
  readonly orderDetailsHeading: Locator;
  readonly orderCards: Locator;
  readonly searchResultsHeading: Locator;
  readonly searchResultOrderDetailsLink: Locator;
  readonly timeFilter: Locator;
  readonly timeFilterForm: Locator;
  readonly orderSearchInput: Locator;
  readonly orderSearchForm: Locator;
  readonly orderSearchSubmitButton: Locator;
  readonly noOrdersMessage: Locator;
  readonly invalidAddressMessage: Locator;
  readonly signInHeading: Locator;
  readonly signedOutAccountLabel: Locator;
  readonly cancelledStatusHeading: Locator;
  readonly deliveredStatusHeading: Locator;
  readonly paymentMethodText: Locator;
  readonly invoiceDialog: Locator;

  constructor(page: Page) {
    this.page = page;
    this.yourOrdersHeading = page.getByRole('heading', {
      name: 'Your Orders',
      exact: true
    });
    this.orderDetailsHeading = page.getByRole('heading', {
      name: 'Order Details',
      exact: true
    });
    this.orderCards = page.locator('.order-card');
    this.searchResultsHeading = page.getByRole('heading', {
      name: /^\d+ orders? matching/i
    });
    this.searchResultOrderDetailsLink = page.getByRole('link', {
      name: 'View order details',
      exact: true
    });
    this.timeFilter = page.locator('#time-filter');
    this.timeFilterForm = page.locator('form.js-time-filter-form');
    this.orderSearchInput = page.locator('#searchOrdersInput');
    this.orderSearchForm = page.locator('form').filter({
      has: this.orderSearchInput
    });
    this.orderSearchSubmitButton = this.orderSearchForm.locator(
      'input[type="submit"]'
    );
    this.noOrdersMessage = page.getByText(
      /no orders|no results|haven't placed an order|couldn't find/i
    ).first();
    this.invalidAddressMessage = page.getByRole('row', {
      name: /The Web address you entered is not a functioning page on our site/i
    });
    this.signInHeading = page.getByRole('heading', {
      name: 'Sign in or create account',
      exact: true
    });
    this.signedOutAccountLabel = page.locator(
      '#nav-link-accountList-nav-line-1'
    );
    this.cancelledStatusHeading = page.getByRole('heading', {
      name: /^Cancelled$/i
    });
    this.deliveredStatusHeading = page.getByRole('heading', {
      name: /^Delivered\b/i
    });
    this.paymentMethodText = page.getByText('Payment method', {
      exact: true
    }).first();
    this.invoiceDialog = page.getByRole('dialog');
  }

  async openYourOrders(): Promise<void> {
    await this.navigateToYourOrders();

    if (/\/ap\/signin/i.test(new URL(this.page.url()).pathname)) {
      throw new Error(
        'BLOCKED BY AMAZON AUTH: Your Orders redirected to sign-in. Refresh the existing Amazon auth state.'
      );
    }

    await this.yourOrdersHeading.waitFor({
      state: 'visible',
      timeout: 30000
    });
  }

  async openYourOrdersWithoutAuthentication(): Promise<void> {
    await this.page.goto('https://www.amazon.in', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    await this.page.evaluate(() => {
      window.localStorage.clear();
      window.sessionStorage.clear();
    });
    await this.page.context().clearCookies();

    try {
      await this.page.goto(
        'https://www.amazon.in/gp/css/order-history?ref_=nav_orders_first',
        {
          waitUntil: 'domcontentloaded',
          timeout: 60000
        }
      );
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('net::ERR_ABORTED')) {
        throw error;
      }

      await this.signedOutAccountLabel.waitFor({ state: 'visible' });
      const accountLabel = await this.signedOutAccountLabel.innerText();
      if (!/hello,\s*sign in/i.test(accountLabel)) {
        throw error;
      }
    }
  }

  private async navigateToYourOrders(): Promise<void> {
    await this.page.goto(
      'https://www.amazon.in/gp/css/order-history?ref_=nav_orders_first',
      {
        waitUntil: 'domcontentloaded',
        timeout: 60000
      }
    );
  }

  async filterOrdersByYear(
    year: string
  ): Promise<void> {
    await this.timeFilter.selectOption(`year-${year}`);
    await this.timeFilterForm.evaluate(form => {
      (form as HTMLFormElement).requestSubmit();
    });

    await this.page.waitForURL(
      url => url.searchParams.get('timeFilter') === `year-${year}`,
      { timeout: 30000 }
    );
    await this.yourOrdersHeading.waitFor({ state: 'visible' });
  }

  async getAvailableOrderYears(): Promise<string[]> {
    const filterValues = await this.timeFilter.locator('option').evaluateAll(
      options => options
        .map(option => option.getAttribute('value'))
        .filter((value): value is string =>
          value !== null && /^year-\d{4}$/.test(value)
        )
    );
    const years = filterValues.map(value => value.slice('year-'.length));

    if (years.length === 0) {
      throw new Error('Amazon did not expose any year filters on Your Orders.');
    }

    return years;
  }

  async searchOrders(query: string): Promise<void> {
    await this.orderSearchInput.fill(query);
    await this.orderSearchSubmitButton.click();
  }

  getOrderDetailsLink(orderCard: Locator): Locator {
    return orderCard.getByRole('link', {
      name: 'View order details',
      exact: true
    });
  }

  getInvoiceLink(orderCard: Locator): Locator {
    return orderCard.getByRole('link', {
      name: 'Invoice',
      exact: true
    });
  }

  getRefundStatusLink(orderCard: Locator): Locator {
    return orderCard.getByRole('button', {
      name: /View Return\/Refund Status/i
    });
  }

  getInvoiceDownloadLink(): Locator {
    return this.invoiceDialog.getByRole('link', {
      name: 'Invoice',
      exact: true
    });
  }

  getCancelledOrderCards(): Locator {
    return this.orderCards.filter({
      hasText: /cancelled|canceled/i
    });
  }

  getOrderActionControls(orderCard: Locator): Locator {
    return orderCard.locator(
      'a, button, input[type="button"], input[type="submit"]'
    );
  }

  getOrderActionControl(
    orderCard: Locator,
    actionPattern: RegExp
  ): Locator {
    return this.getOrderActionControls(orderCard)
      .filter({ hasText: actionPattern })
      .first();
  }

  async getOrderActionNames(orderCard: Locator): Promise<string[]> {
    return this.getOrderActionControls(orderCard).evaluateAll(elements =>
      elements.map(element => {
        const value = element instanceof HTMLInputElement
          ? element.value
          : '';
        return (
          element.getAttribute('aria-label') ||
          element.textContent ||
          value
        ).trim().replace(/\s+/g, ' ');
      }).filter(Boolean)
    );
  }

  async findOrderWithAction(actionPattern: RegExp): Promise<Locator | null> {
    const orderCount = await this.orderCards.count();

    for (let index = 0; index < orderCount; index++) {
      const orderCard = this.orderCards.nth(index);
      const actionNames = await this.getOrderActionNames(orderCard);

      if (actionNames.some(actionName => actionPattern.test(actionName))) {
        return orderCard;
      }
    }

    return null;
  }

  async getOrderNumber(orderCard: Locator): Promise<string> {
    const href = await this.getOrderDetailsLink(orderCard).getAttribute('href');

    if (!href) {
      throw new Error('The order details link does not have a URL.');
    }

    const orderUrl = new URL(href, this.page.url());
    const orderNumber = Array.from(orderUrl.searchParams.entries())
      .find(([name]) => /order.?id/i.test(name))?.[1];

    if (!orderNumber) {
      throw new Error('The order details URL does not contain an order number.');
    }

    return orderNumber;
  }

  async openOrderDetails(orderCard: Locator): Promise<void> {
    await this.getOrderDetailsLink(orderCard).click();
    await this.orderDetailsHeading.waitFor({ state: 'visible' });
  }

  async openOrderDetailsByOrderNumber(orderNumber: string): Promise<void> {
    const url = new URL(
      `/your-orders/order-details?orderID=${encodeURIComponent(orderNumber)}`,
      'https://www.amazon.in'
    );
    await this.page.goto(url.toString(), {
      waitUntil: 'domcontentloaded'
    });
  }

  async returnToYourOrders(): Promise<void> {
    await this.page.goBack({
      waitUntil: 'domcontentloaded'
    });
    await this.yourOrdersHeading.waitFor({ state: 'visible' });
  }
}
