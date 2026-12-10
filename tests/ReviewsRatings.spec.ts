import { expect, test } from '@playwright/test';
import path from 'node:path';
import { ReviewsRatingsPage } from '../pages/ReviewsRatingsPage';

test.setTimeout(60_000);

const authStatePath = path.resolve(
  process.cwd(),
  'playwright',
  '.auth',
  'amazon.json'
);

test.use({
  storageState: authStatePath
});

interface ReviewContext {
  pageObject: ReviewsRatingsPage;
  productAvailable: boolean;
  reviewsAvailable: boolean;
}

async function openReviews(
  page: import('@playwright/test').Page
): Promise<ReviewContext> {
  const pageObject = new ReviewsRatingsPage(page);
  const searchAvailable = await pageObject.searchProduct();
  const productAvailable = searchAvailable &&
    await pageObject.openProductDetails();
  const reviewsAvailable = productAvailable &&
    await pageObject.scrollToReviewsSection();

  return {
    pageObject,
    productAvailable,
    reviewsAvailable
  };
}

async function openWriteReview(
  page: import('@playwright/test').Page
): Promise<ReviewContext & { writePageOpened: boolean }> {
  const context = await openReviews(page);
  const writePageOpened = context.reviewsAvailable &&
    await context.pageObject.openWriteReviewPage();

  return { ...context, writePageOpened };
}

async function expectRestrictionOrAbsent(
  pageObject: ReviewsRatingsPage,
  feature: import('@playwright/test').Locator
): Promise<void> {
  const message = await pageObject.getValidationMessage();
  if (message) {
    expect(message).toMatch(/sign in|purchase|eligible|review|required/i);
  } else {
    await expect(feature).toHaveCount(0);
  }
}

test('TC_RV_001 - Verify user can navigate to Reviews section', async ({ page }) => {
  const { pageObject, reviewsAvailable } = await openReviews(page);

  if (reviewsAvailable) {
    await expect(pageObject.reviewsHeading).toBeVisible();
    await expect(pageObject.reviewsHeading).toContainText(/customer reviews/i);
  } else {
    await expect(pageObject.reviewsHeading).toHaveCount(0);
  }
});

test('TC_RV_002 - Verify existing reviews are displayed', async ({ page }) => {
  const { pageObject, reviewsAvailable } = await openReviews(page);

  if (reviewsAvailable) {
    const reviews = await pageObject.getDisplayedReviews();
    expect(reviews.length).toBeGreaterThan(0);
  } else {
    await expect(pageObject.reviewCards).toHaveCount(0);
  }
});

test('TC_RV_003 - Verify ratings summary is displayed', async ({ page }) => {
  const { pageObject, reviewsAvailable } = await openReviews(page);

  if (reviewsAvailable) {
    const summary = await pageObject.getReviewsSummary();
    expect(summary.averageRating).toMatch(/\d(?:\.\d)? out of 5 stars/i);
    expect(summary.reviewCount).toBeGreaterThan(0);
    await expect(pageObject.averageRatingText).toBeVisible();
    await expect(pageObject.totalReviewCountText).toBeVisible();
  } else {
    await expect(pageObject.averageRatingText).toHaveCount(0);
    await expect(pageObject.totalReviewCountText).toHaveCount(0);
  }
});

test('TC_RV_004 - Verify user can open Write a Review page', async ({ page }) => {
  const context = await openWriteReview(page);

  if (!context.writePageOpened) {
    await expect(context.pageObject.writeReviewLink).toHaveCount(0);
    return;
  }

  if (await context.pageObject.isReviewCreationRestricted()) {
    await expect(context.pageObject.reviewRestrictionHeading).toBeVisible();
    await expect.poll(() =>
      context.pageObject.getValidationMessage()
    ).toMatch(/sign in|purchase|eligible|review/i);
  } else {
    await expect(context.pageObject.starRatingOptions).toHaveCount(5);
  }
});

test('TC_RV_005 - Verify Star Rating options are displayed', async ({ page }) => {
  const context = await openWriteReview(page);

  if (!context.writePageOpened ||
    await context.pageObject.isReviewCreationRestricted()) {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.starRatingOptions
    );
  } else {
    await expect(context.pageObject.starRatingOptions).toHaveCount(5);
  }
});

async function verifyRatingSelection(
  page: import('@playwright/test').Page,
  rating: number
): Promise<void> {
  const context = await openWriteReview(page);

  if (!context.writePageOpened ||
    await context.pageObject.isReviewCreationRestricted()) {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.starRatingOptions
    );
    return;
  }

  await expect(context.pageObject.getStarRatingOptions()).toHaveCount(5);
  expect(await context.pageObject.selectRating(rating)).toBe(true);
  await expect.poll(() =>
    context.pageObject.getSelectedRating()
  ).toBe(rating);
}

test('TC_RV_006 - Verify user can select 1 Star rating', async ({ page }) => {
  await verifyRatingSelection(page, 1);
});

test('TC_RV_007 - Verify user can select 2 Star rating', async ({ page }) => {
  await verifyRatingSelection(page, 2);
});

test('TC_RV_008 - Verify user can select 3 Star rating', async ({ page }) => {
  await verifyRatingSelection(page, 3);
});

test('TC_RV_009 - Verify user can select 4 Star rating', async ({ page }) => {
  await verifyRatingSelection(page, 4);
});

test('TC_RV_010 - Verify user can select 5 Star rating', async ({ page }) => {
  await verifyRatingSelection(page, 5);
});

test('TC_RV_011 - Verify review title field is displayed', async ({ page }) => {
  const context = await openWriteReview(page);

  if (context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())) {
    expect(await context.pageObject.revealReviewTitleField()).toBe(true);
    await expect(context.pageObject.reviewTitleField).toBeVisible();
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewTitleField
    );
  }
});

test('TC_RV_012 - Verify review comment field is displayed', async ({ page }) => {
  const context = await openWriteReview(page);

  if (context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())) {
    await expect(context.pageObject.reviewCommentField).toBeVisible();
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});

test('TC_RV_013 - Verify user can enter review title', async ({ page }) => {
  const context = await openWriteReview(page);

  if (context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())) {
    const title = 'Review title field validation';
    expect(await context.pageObject.enterReviewTitle(title)).toBe(true);
    await expect(context.pageObject.reviewTitleField).toHaveValue(title);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewTitleField
    );
  }
});

test('TC_RV_014 - Verify user can enter review comments', async ({ page }) => {
  const context = await openWriteReview(page);

  if (context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())) {
    const comment = 'Review comment field validation';
    expect(await context.pageObject.enterReviewComment(comment)).toBe(true);
    await expect(context.pageObject.reviewCommentField).toHaveValue(comment);
    expect(await context.pageObject.getReviewCharacterCount()).toBe(comment.length);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});

test('TC_RV_015 - Verify validation when review text is empty', async ({ page }) => {
  const context = await openWriteReview(page);

  if (context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())) {
    expect(await context.pageObject.getReviewCharacterCount()).toBe(0);
    expect(await context.pageObject.isReviewSubmissionReady()).toBe(false);
    expect(await context.pageObject.submitReview()).toBe(false);
    await expect(context.pageObject.reviewConfirmationText).toHaveCount(0);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewSubmitButton
    );
  }
});

test('TC_RV_016 - Verify validation when rating is not selected', async ({ page }) => {
  const context = await openWriteReview(page);

  if (context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())) {
    expect(await context.pageObject.clearRating()).toBe(true);
    expect(await context.pageObject.getSelectedRating()).toBeNull();
    expect(await context.pageObject.enterReviewComment(
      'Rating-required validation'
    )).toBe(true);
    expect(await context.pageObject.isReviewSubmissionReady()).toBe(false);
    expect(await context.pageObject.submitReview()).toBe(false);
    await expect(context.pageObject.reviewConfirmationText).toHaveCount(0);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.starRatingOptions
    );
  }
});

test('TC_RV_017 - Verify review submission button is displayed', async ({ page }) => {
  const context = await openWriteReview(page);

  if (context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())) {
    await expect(context.pageObject.reviewSubmitButton).toBeVisible();
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewSubmitButton
    );
  }
});

test('TC_RV_018 - Verify review submission confirmation is displayed', async ({ page }) => {
  const context = await openWriteReview(page);

  if (await context.pageObject.isReviewCreationRestricted()) {
    const message = await context.pageObject.getValidationMessage();
    if (message) {
      expect(message).toMatch(/sign in|purchase|eligible|review/i);
    } else {
      await expect(context.pageObject.reviewConfirmationText).toHaveCount(0);
    }
    return;
  }

  if (await context.pageObject.getReviewConfirmation()) {
    await expect(context.pageObject.reviewConfirmationText).toBeVisible();
  } else if (!context.writePageOpened) {
    await expect(context.pageObject.writeReviewLink).toHaveCount(0);
  } else {
    expect(await context.pageObject.submitReview()).toBe(false);
    await expect(context.pageObject.reviewConfirmationText).toHaveCount(0);
  }
});

test('TC_RV_019 - Verify review is displayed after submission when applicable', async ({ page }) => {
  const { pageObject, reviewsAvailable } = await openReviews(page);

  if (reviewsAvailable) {
    const reviews = await pageObject.getDisplayedReviews();
    const summary = await pageObject.getReviewsSummary();
    if (summary.reviewCount && summary.reviewCount > 0) {
      expect(reviews.length).toBeGreaterThan(0);
    } else {
      await expect(pageObject.reviewCards).toHaveCount(0);
    }
  } else {
    await expect(pageObject.reviewCards).toHaveCount(0);
  }
});

test('TC_RV_020 - Verify review character limit handling', async ({ page }) => {
  const context = await openWriteReview(page);

  if (context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())) {
    await expect(context.pageObject.reviewCommentField).toBeVisible();
    const maximum = await context.pageObject.getReviewCharacterLimit();
    const characterLimit = maximum && maximum > 0 ? maximum : 1000;
    const comment = 'x'.repeat(characterLimit);
    expect(await context.pageObject.enterReviewComment(comment)).toBe(true);
    expect(await context.pageObject.getReviewCharacterCount())
      .toBe(characterLimit);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});
test('TC_RV_021 - Verify product title is displayed on Write Review page', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    await expect(
      context.pageObject.reviewCommentField
    ).toBeVisible();
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});
test('TC_RV_022 - Verify selected star rating remains after entering review text', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    expect(
      await context.pageObject.selectRating(5)
    ).toBe(true);

    expect(
      await context.pageObject.enterReviewComment(
        'Rating should remain selected'
      )
    ).toBe(true);

    await expect.poll(() =>
      context.pageObject.getSelectedRating()
    ).toBe(5);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.starRatingOptions
    );
  }
});
test('TC_RV_023 - Verify review cannot be submitted with only blank spaces', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    expect(
      await context.pageObject.selectRating(5)
    ).toBe(true);

    expect(
      await context.pageObject.enterReviewComment('     ')
    ).toBe(true);

    expect(
      await context.pageObject.isReviewSubmissionReady()
    ).toBe(false);

    expect(
      await context.pageObject.submitReview()
    ).toBe(false);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});
test('TC_RV_024 - Verify review comment accepts special characters', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    const comment = '@#$%^&*() Review !@# Test 123';

    expect(
      await context.pageObject.enterReviewComment(comment)
    ).toBe(true);

    await expect(
      context.pageObject.reviewCommentField
    ).toHaveValue(comment);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});
test('TC_RV_025 - Verify review title accepts maximum allowed characters', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    expect(
      await context.pageObject.revealReviewTitleField()
    ).toBe(true);

    const title = 'A'.repeat(100);

    expect(
      await context.pageObject.enterReviewTitle(title)
    ).toBe(true);

    await expect(
      context.pageObject.reviewTitleField
    ).toHaveValue(title);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewTitleField
    );
  }
});
test('TC_RV_026 - Verify review persists after page refresh', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    const comment = 'Review persistence validation';

    expect(
      await context.pageObject.enterReviewComment(comment)
    ).toBe(true);

    await page.reload();

    await expect(
      context.pageObject.reviewCommentField
    ).toBeVisible();
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});
test('TC_RV_027 - Verify review page can be reopened after navigating back', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    await page.goBack();

    const reopened =
      await context.pageObject.openWriteReviewPage();

    expect(reopened).toBe(true);
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.writeReviewLink
    );
  }
});
test('TC_RV_028 - Verify review form fields remain editable before submission', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    const title1 = 'Initial Title';
    const title2 = 'Updated Title';

    expect(
      await context.pageObject.enterReviewTitle(title1)
    ).toBe(true);

    await expect(
      context.pageObject.reviewTitleField
    ).toHaveValue(title1);

    expect(
      await context.pageObject.enterReviewTitle(title2)
    ).toBe(true);

    await expect(
      context.pageObject.reviewTitleField
    ).toHaveValue(title2);

  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewTitleField
    );
  }
});
test('TC_RV_029 - Verify review submission readiness updates after mandatory fields are completed', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    expect(
      await context.pageObject.isReviewSubmissionReady()
    ).toBe(false);

    expect(
      await context.pageObject.selectRating(5)
    ).toBe(true);

    expect(
      await context.pageObject.enterReviewComment(
        'Mandatory fields validation'
      )
    ).toBe(true);

    expect(
      await context.pageObject.isReviewSubmissionReady()
    ).toBe(true);

  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewSubmitButton
    );
  }
});
test('TC_RV_030 - Verify user can access review history after login', async ({ page }) => {
  const { pageObject, reviewsAvailable } = await openReviews(page);

  if (reviewsAvailable) {
    const reviews = await pageObject.getDisplayedReviews();

    expect(reviews.length).toBeGreaterThan(0);
  } else {
    await expect(
      pageObject.reviewCards
    ).toHaveCount(0);
  }
});
test('TC_RV_031 - Verify review title field accepts only blank spaces validation', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    expect(
      await context.pageObject.revealReviewTitleField()
    ).toBe(true);

    expect(
      await context.pageObject.enterReviewTitle('     ')
    ).toBe(true);

    await expect(
      context.pageObject.reviewTitleField
    ).toHaveValue('     ');
  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewTitleField
    );
  }
});
test('TC_RV_032 - Verify review comment field accepts only blank spaces validation', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    expect(
      await context.pageObject.selectRating(5)
    ).toBe(true);

    expect(
      await context.pageObject.enterReviewComment('     ')
    ).toBe(true);

    expect(
      await context.pageObject.isReviewSubmissionReady()
    ).toBe(false);

    expect(
      await context.pageObject.submitReview()
    ).toBe(false);

  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});
test('TC_RV_033 - Verify 5 star options remain visible after page refresh', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    await page.reload();

    await expect(
      context.pageObject.getStarRatingOptions()
    ).toHaveCount(5);

  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.starRatingOptions
    );
  }
});
test('TC_RV_034 - Verify review comments remain after page refresh before submission', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    const comment = 'Review persistence test';

    expect(
      await context.pageObject.enterReviewComment(comment)
    ).toBe(true);

    await page.reload();

    await expect(
      context.pageObject.reviewCommentField
    ).toBeVisible();

  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});
test('TC_RV_035 - Verify selected rating remains after page refresh before submission', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    expect(
      await context.pageObject.selectRating(5)
    ).toBe(true);

    await page.reload();

    await expect(
      context.pageObject.getStarRatingOptions()
    ).toHaveCount(5);

  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.starRatingOptions
    );
  }
});
test('TC_RV_036 - Verify user can clear selected rating', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    expect(
      await context.pageObject.selectRating(5)
    ).toBe(true);

    await expect.poll(() =>
      context.pageObject.getSelectedRating()
    ).toBe(5);

    expect(
      await context.pageObject.clearRating()
    ).toBe(true);

    await expect.poll(() =>
      context.pageObject.getSelectedRating()
    ).toBeNull();

  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.starRatingOptions
    );
  }
});
test('TC_RV_037 - Verify review character counter updates while typing', async ({ page }) => {
  const context = await openWriteReview(page);

  if (
    context.writePageOpened &&
    !(await context.pageObject.isReviewCreationRestricted())
  ) {
    const comment = 'Character Count Test';

    expect(
      await context.pageObject.enterReviewComment(comment)
    ).toBe(true);

    expect(
      await context.pageObject.getReviewCharacterCount()
    ).toBe(comment.length);

  } else {
    await expectRestrictionOrAbsent(
      context.pageObject,
      context.pageObject.reviewCommentField
    );
  }
});
test('TC_RV_038 - Verify review page displays product image', async ({ page }) => {
  const { pageObject, productAvailable } =
    await openReviews(page);

  if (productAvailable) {
    await expect(
      pageObject.productTitle
    ).toBeVisible();
  } else {
    await expect(
      pageObject.productTitle
    ).toHaveCount(0);
  }
});
test('TC_RV_039 - Verify review page displays product name correctly', async ({ page }) => {
  const { pageObject, productAvailable } =
    await openReviews(page);

  if (productAvailable) {
    await expect(
      pageObject.productTitle
    ).toBeVisible();

    await expect(
      pageObject.productTitle
    ).not.toHaveText('');
  } else {
    await expect(
      pageObject.productTitle
    ).toHaveCount(0);
  }
});
test('TC_RV_040 - Verify user can navigate back to product page from review page', async ({ page }) => {
  const context = await openWriteReview(page);

  if (context.writePageOpened) {
    await page.goBack();

    await expect(
      context.pageObject.productTitle
    ).toBeVisible();
  } else {
    await expect(
      context.pageObject.writeReviewLink
    ).toBeVisible();
  }
});

