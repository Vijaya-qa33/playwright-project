import type { Locator, Page } from '@playwright/test';

const AMAZON_HOME_URL = 'https://www.amazon.in';
const GENERIC_SEARCH_QUERY = 'a';

export interface ReviewsSummary {
  averageRating: string | null;
  reviewCount: number | null;
  reviewCountText: string | null;
}

export interface DisplayedReview {
  title: string;
  rating: string;
  body: string;
}

export class ReviewsRatingsPage {
  private static discoveredProductId: string | null = null;

  readonly page: Page;
  readonly searchBox: Locator;
  readonly searchButton: Locator;
  readonly searchCategory: Locator;
  readonly searchResults: Locator;
  readonly productLinks: Locator;
  readonly productTitle: Locator;
  readonly reviewsHeading: Locator;
  readonly reviewCards: Locator;
  readonly averageRatingText: Locator;
  readonly totalReviewCountText: Locator;
  readonly writeReviewLink: Locator;
  readonly reviewRestrictionHeading: Locator;
  readonly reviewRestrictionText: Locator;
  readonly reviewTitleField: Locator;
  readonly addOwnReviewTitleButton: Locator;
  readonly reviewCommentField: Locator;
  readonly starRatingGroup: Locator;
  readonly starRatingOptions: Locator;
  readonly clearRatingButton: Locator;
  readonly reviewSubmitButton: Locator;
  readonly reviewConfirmationText: Locator;
  readonly reviewValidationText: Locator;
  readonly productImage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchBox = page.getByRole('searchbox', {
      name: /search Amazon\.in/i
    });
    this.searchButton = page.getByRole('button', {
      name: /^Go$/i
    });
    this.searchCategory = page.getByRole('combobox', {
      name: /select the department you want to search in/i
    });
    this.searchResults = page.locator(
      '[data-component-type="s-search-result"]'
    );
    this.productLinks = this.searchResults.locator('a[href*="/dp/"]');
    this.productTitle = page.locator('#productTitle');
    this.productImage = page.locator(
  '#landingImage, img[data-a-image-name="landingImage"]'
).first();
    this.reviewsHeading = page.getByRole('heading', {
      name: 'Customer reviews',
      exact: true
    });
    this.reviewCards = page.locator('[data-hook="review"]');
    this.averageRatingText = page.locator(
      '[data-hook="average-star-rating"]'
    ).filter({ visible: true }).first();
    this.totalReviewCountText = page.locator(
      '[data-hook="total-review-count"]'
    ).filter({ visible: true }).first();
    this.writeReviewLink = page.getByRole('link', {
      name: /write a product review/i
    }).filter({ visible: true }).first();
    this.reviewRestrictionHeading = page.getByRole('heading', {
      name: /sign in(?: or create account)?/i
    }).filter({ visible: true }).first();
    this.reviewRestrictionText = page.getByText(
      /only customers who purchased|verified purchase required|sign in to write|not eligible to review|review submission is restricted/i
    ).filter({ visible: true }).first();
    this.reviewTitleField = page.getByRole('textbox', {
      name: /review title|headline|title your review/i
    }).or(page.getByLabel(/review title|headline/i))
      .or(page.getByPlaceholder(/review title|headline/i))
      .filter({ visible: true })
      .first();
    this.addOwnReviewTitleButton = page.getByRole('button', {
      name: /add your own/i
    }).filter({ visible: true }).first();
    this.reviewCommentField = page.getByRole('textbox', {
      name: /review comment|write your review|write a review|review body/i
    }).or(page.getByLabel(/review comment|write your review|write a review|review body/i))
      .or(page.getByPlaceholder(/review comment|write your review|write a review|review body/i))
      .filter({ visible: true })
      .first();
    this.starRatingGroup = page.getByRole('radiogroup', {
      name: /start rating/i
    }).first();
    this.starRatingOptions = this.starRatingGroup.getByRole('radio')
      .filter({ visible: true });
    this.clearRatingButton = page.getByRole('button', {
      name: /^clear$/i
    }).filter({ visible: true }).first();
    this.reviewSubmitButton = page.getByRole('button', {
      name: /submit review|submit your review|^submit$/i
    }).filter({ visible: true }).first();
    this.reviewConfirmationText = page.getByText(
      /thank you for your review|review (?:submitted|posted|received successfully)/i
    ).filter({ visible: true }).first();
    this.reviewValidationText = page.getByRole('alert')
      .or(page.getByText(/select a rating|rating is required|enter a review|required field/i))
      .filter({ visible: true })
      .first();
  }

  async searchProduct(searchText = GENERIC_SEARCH_QUERY): Promise<boolean> {
    if (ReviewsRatingsPage.discoveredProductId) {
      return true;
    }

    await this.page.goto(AMAZON_HOME_URL, {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    if (!(await this.searchBox.isVisible())) {
      return false;
    }

    if (await this.searchCategory.isVisible()) {
      await this.searchCategory.selectOption({ label: 'All Categories' });
    }

    await this.searchBox.fill(searchText);
    await this.searchButton.click();
    await this.page.waitForURL(url => url.pathname === '/s');
    return (await this.searchResults.count()) > 0;
  }

  async openProductDetails(): Promise<boolean> {
    const cachedProductId = ReviewsRatingsPage.discoveredProductId;
    if (cachedProductId) {
      try {
        await this.page.goto(
          new URL(`/dp/${cachedProductId}`, AMAZON_HOME_URL).toString(),
          {
            waitUntil: 'domcontentloaded',
            timeout: 12000
          }
        );
        if (await this.productTitle.isVisible()) {
          return true;
        }
      } catch (error) {
        if (
          !(error instanceof Error) ||
          !/Timeout|ERR_ABORTED/.test(error.message)
        ) {
          throw error;
        }
      }

      ReviewsRatingsPage.discoveredProductId = null;
      if (!(await this.searchProduct())) {
        return false;
      }
    }

    const productLinks = await this.productLinks.evaluateAll(links =>
      links.map(link => ({
        href: (link as HTMLAnchorElement).href,
        label: (link as HTMLAnchorElement).innerText.trim()
      }))
    );
    const getProductId = (href: string): string | undefined =>
      href.match(
        /\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:[/?#]|$)/i
      )?.[1];
    const nonProductIds = new Set(productLinks
      .filter(link => /prime video/i.test(link.label))
      .map(link => getProductId(link.href))
      .filter((productId): productId is string => Boolean(productId)));
    const productIds = Array.from(new Set(productLinks
      .map(link => getProductId(link.href))
      .filter((productId): productId is string =>
        productId !== undefined && !nonProductIds.has(productId)
      ))).slice(0, 4);

    for (const productId of productIds) {
      try {
        await this.page.goto(
          new URL(`/dp/${productId}`, AMAZON_HOME_URL).toString(),
          {
            waitUntil: 'domcontentloaded',
            timeout: 12000
          }
        );
      } catch (error) {
        if (
          !(error instanceof Error) ||
          !/Timeout|ERR_ABORTED/.test(error.message)
        ) {
          throw error;
        }
        continue;
      }

      if (new URL(this.page.url()).hostname !==
        new URL(AMAZON_HOME_URL).hostname) {
        continue;
      }

      try {
        await this.productTitle.waitFor({
          state: 'visible',
          timeout: 3000
        });
        ReviewsRatingsPage.discoveredProductId = productId;
        return true;
      } catch (error) {
        if (!(error instanceof Error) || error.name !== 'TimeoutError') {
          throw error;
        }
      }
    }

    return false;
  }

  async scrollToReviewsSection(): Promise<boolean> {
    if (!(await this.productTitle.isVisible())) {
      return false;
    }

    if (!(await this.reviewsHeading.count())) {
      return false;
    }

    await this.page.evaluate(() => {
      window.location.hash = 'customerReviews';
    });
    await this.page.waitForURL(url => url.hash === '#customerReviews');
    return this.reviewsHeading.isVisible();
  }

  async openWriteReviewPage(): Promise<boolean> {
    if (!(await this.writeReviewLink.isVisible())) {
      return false;
    }

    await this.writeReviewLink.click();
    await this.page.waitForURL(url =>
      /\/review\/create-review|\/ap\/signin/i.test(url.pathname)
    );
    return true;
  }

  getStarRatingOptions(): Locator {
    return this.starRatingOptions;
  }

  private getStarRatingOption(rating: number): Locator {
    const word = ['one', 'two', 'three', 'four', 'five'][rating - 1];
    const name = new RegExp(
      `(?:select to rate item )?(?:${word}|${rating})\\s*stars?`,
      'i'
    );

    return this.starRatingGroup.getByRole('radio', { name })
      .filter({ visible: true })
      .first();
  }

  async selectRating(rating: number): Promise<boolean> {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return false;
    }

    const option = this.getStarRatingOption(rating);
    if (!(await option.isVisible())) {
      return false;
    }

    const type = await option.getAttribute('type');
    if (type === 'radio') {
      await option.check();
    } else {
      await option.click();
    }
    return true;
  }

  async getSelectedRating(): Promise<number | null> {
    for (let rating = 1; rating <= 5; rating += 1) {
      const option = this.getStarRatingOption(rating);
      if (!(await option.isVisible())) {
        continue;
      }

      const type = await option.getAttribute('type');
      if (type === 'radio' && await option.isChecked()) {
        return rating;
      }

      if (
        await option.getAttribute('aria-checked') === 'true' ||
        await option.getAttribute('aria-pressed') === 'true'
      ) {
        return rating;
      }
    }

    return null;
  }

  async clearRating(): Promise<boolean> {
    if (await this.getSelectedRating() === null) {
      return true;
    }

    if (!(await this.clearRatingButton.isVisible())) {
      return false;
    }

    await this.clearRatingButton.click();
    return (await this.getSelectedRating()) === null;
  }

  async enterReviewTitle(title: string): Promise<boolean> {
    if (
      !(await this.reviewTitleField.isVisible()) &&
      await this.addOwnReviewTitleButton.isVisible()
    ) {
      await this.addOwnReviewTitleButton.click();
    }

    if (!(await this.reviewTitleField.isVisible())) {
      return false;
    }

    await this.reviewTitleField.fill(title);
    return true;
  }

  async revealReviewTitleField(): Promise<boolean> {
    if (
      !(await this.reviewTitleField.isVisible()) &&
      await this.addOwnReviewTitleButton.isVisible()
    ) {
      await this.addOwnReviewTitleButton.click();
    }

    return this.reviewTitleField.isVisible();
  }

  async enterReviewComment(comment: string): Promise<boolean> {
    if (!(await this.reviewCommentField.isVisible())) {
      return false;
    }

    await this.reviewCommentField.fill(comment);
    return true;
  }

  async submitReview(allowPublicPosting = false): Promise<boolean> {
    if (!allowPublicPosting || !(await this.isReviewSubmissionReady())) {
      return false;
    }

    // Review submission publishes public content, so callers must opt in explicitly.
    await this.reviewSubmitButton.click();
    await this.reviewConfirmationText.waitFor({ state: 'visible' });
    return true;
  }

  async isReviewSubmissionReady(): Promise<boolean> {
    const rating = await this.getSelectedRating();
    if (
      rating === null ||
      !(await this.reviewCommentField.isVisible()) ||
      !(await this.reviewSubmitButton.isVisible()) ||
      !(await this.reviewSubmitButton.isEnabled())
    ) {
      return false;
    }

    return (await this.reviewCommentField.inputValue()).trim().length > 0;
  }

  async getReviewConfirmation(): Promise<string | null> {
    if (!(await this.reviewConfirmationText.isVisible())) {
      return null;
    }

    return (await this.reviewConfirmationText.innerText()).trim();
  }

  async getReviewsSummary(): Promise<ReviewsSummary> {
    const averageRating = await this.averageRatingText.isVisible()
      ? (await this.averageRatingText.innerText()).trim()
      : null;
    const reviewCountText = await this.totalReviewCountText.isVisible()
      ? (await this.totalReviewCountText.innerText()).trim()
      : null;
    const count = reviewCountText?.match(/([\d,]+)/)?.[1];

    return {
      averageRating,
      reviewCount: count ? Number(count.replace(/,/g, '')) : null,
      reviewCountText
    };
  }

  async getDisplayedReviews(): Promise<DisplayedReview[]> {
    return this.reviewCards.evaluateAll(cards =>
      cards.map(card => ({
        title: card.querySelector('[data-hook="reviewTitle"]')
          ?.textContent?.trim() || '',
        rating: card.querySelector('[data-hook="review-star-rating"]')
          ?.textContent?.trim() || '',
        body: card.querySelector('[data-hook="reviewText"]')
          ?.textContent?.trim() || ''
      })).filter(review =>
        Boolean(review.title || review.rating || review.body)
      )
    );
  }

  async getValidationMessage(): Promise<string | null> {
    if (await this.reviewRestrictionHeading.isVisible()) {
      return (await this.reviewRestrictionHeading.innerText()).trim();
    }

    if (await this.reviewRestrictionText.isVisible()) {
      return (await this.reviewRestrictionText.innerText()).trim();
    }

    if (await this.reviewValidationText.isVisible()) {
      return (await this.reviewValidationText.innerText()).trim();
    }

    return null;
  }

  async isReviewButtonDisplayed(): Promise<boolean> {
    return this.writeReviewLink.isVisible();
  }

  async isReviewCreationRestricted(): Promise<boolean> {
    return (
      await this.reviewRestrictionHeading.isVisible() ||
      await this.reviewRestrictionText.isVisible()
    );
  }

  async getReviewCharacterCount(): Promise<number | null> {
    if (!(await this.reviewCommentField.isVisible())) {
      return null;
    }

    return (await this.reviewCommentField.inputValue()).length;
  }

  async getReviewCharacterLimit(): Promise<number | null> {
    if (!(await this.reviewCommentField.isVisible())) {
      return null;
    }

    return this.reviewCommentField.evaluate(element => {
      if (
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement
      ) {
        return element.maxLength;
      }

      return null;
    });
  }
}
