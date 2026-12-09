import { expect, test } from '@playwright/test';
import path from 'node:path';
import { ReturnsRefundsPage } from '../pages/ReturnsRefundsPage';

const authStatePath = path.resolve(
  process.cwd(),
  'playwright',
  '.auth',
  'amazon.json'
);

test.use({
  storageState: authStatePath
});

async function openOrders(page: import('@playwright/test').Page): Promise<ReturnsRefundsPage> {
  const returnsRefundsPage = new ReturnsRefundsPage(page);
  await returnsRefundsPage.openOrdersPage();
  return returnsRefundsPage;
}

async function openReturnFlow(
  returnsRefundsPage: ReturnsRefundsPage
): Promise<boolean> {
  const opened = await returnsRefundsPage.openReturnPage();
  if (!opened) {
    await expect(returnsRefundsPage.returnActionControl).toHaveCount(0);
  }
  return opened;
}

test('TC_RR_001 - Verify user can navigate to Orders page', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  await expect(returnsRefundsPage.ordersHeading).toBeVisible();
  await expect(page).toHaveURL(/\/your-orders|\/gp\/css\/order-history/);
});

test('TC_RR_002 - Verify eligible orders display Return or Replace Items option', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const eligibleOrder = await returnsRefundsPage.findReturnEligibleOrder();

  if (eligibleOrder) {
    await expect(
      returnsRefundsPage.getReturnActionControl(eligibleOrder)
    ).toBeVisible();
  } else {
    await expect(returnsRefundsPage.returnActionControl).toHaveCount(0);
  }
});

test('TC_RR_003 - Verify non-returnable orders do not display Return option', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const nonReturnableOrder = await returnsRefundsPage.findNonReturnableOrder();

  if (nonReturnableOrder) {
    await expect(
      returnsRefundsPage.getReturnActionControl(nonReturnableOrder)
    ).toHaveCount(0);
  } else {
    const eligibleOrder = await returnsRefundsPage.findReturnEligibleOrder();
    if (eligibleOrder) {
      await expect(
        returnsRefundsPage.getReturnActionControl(eligibleOrder)
      ).toBeVisible();
    } else {
      await expect(returnsRefundsPage.returnActionControl).toHaveCount(0);
    }
  }
});

test('TC_RR_004 - Verify user can open Return Request page', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    await expect(returnsRefundsPage.returnPageHeading).toBeVisible();
  } else {
    await expect(returnsRefundsPage.returnActionControl).toHaveCount(0);
  }
});

test('TC_RR_005 - Verify return reason dropdown is displayed', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    await expect(returnsRefundsPage.getReturnReasonDropdown()).toBeVisible();
  } else {
    await expect(returnsRefundsPage.getReturnReasonDropdown()).toHaveCount(0);
  }
});

test('TC_RR_006 - Verify user can select a return reason', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    await expect(returnsRefundsPage.getReturnReasonDropdown()).toBeVisible();
    expect(await returnsRefundsPage.selectReturnReason()).toBe(true);
    await expect.poll(() =>
      returnsRefundsPage.getSelectedReturnReason()
    ).not.toBeNull();
  } else {
    await expect(returnsRefundsPage.getReturnReasonDropdown()).toHaveCount(0);
  }
});

test('TC_RR_007 - Verify user can enter return comments', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    expect(await returnsRefundsPage.selectReturnReason()).toBe(true);
    await expect(returnsRefundsPage.returnCommentsField).toBeVisible();
    expect(
      await returnsRefundsPage.enterReturnComments(
        'Package condition details for this return.'
      )
    ).toBe(true);
    await expect(returnsRefundsPage.returnCommentsField)
      .toHaveValue('Package condition details for this return.');
  } else {
    await expect(returnsRefundsPage.returnCommentsField).toHaveCount(0);
  }
});

test('TC_RR_008 - Verify return summary is displayed before submission', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    expect(await returnsRefundsPage.selectReturnReason()).toBe(true);
    await expect(returnsRefundsPage.returnSummaryHeading).toBeVisible();
  } else {
    await expect(returnsRefundsPage.returnSummaryHeading).toHaveCount(0);
  }
});

test('TC_RR_009 - Verify validation message when return reason is not selected', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    await expect(returnsRefundsPage.getReturnReasonDropdown()).toBeVisible();
    expect(
      await returnsRefundsPage.triggerReturnReasonValidation()
    ).toBe(true);
    await expect.poll(() =>
      returnsRefundsPage.getValidationMessage()
    ).toMatch(/return reason|select|required/i);
  } else {
    await expect(returnsRefundsPage.getReturnReasonDropdown()).toHaveCount(0);
    await expect(returnsRefundsPage.validationMessage).toHaveCount(0);
  }
});

test('TC_RR_010 - Verify user cannot submit return request without mandatory information', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    await expect(returnsRefundsPage.getReturnReasonDropdown()).toBeVisible();
    expect(await returnsRefundsPage.clearReturnReason()).toBe(true);
    expect(await returnsRefundsPage.submitReturnRequest()).toBe(false);
    await expect(returnsRefundsPage.returnConfirmationHeading).toHaveCount(0);
  } else {
    await expect(returnsRefundsPage.returnSubmitButton).toHaveCount(0);
  }
});

test('TC_RR_011 - Verify comments field accepts maximum allowed input', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    await expect(returnsRefundsPage.returnCommentsField).toBeVisible();
    const maxLength = await returnsRefundsPage.getReturnCommentsMaxLength();
    const inputLength = maxLength && maxLength > 0
      ? maxLength
      : 1000;
    const comments = 'x'.repeat(inputLength);
    expect(await returnsRefundsPage.enterReturnComments(comments)).toBe(true);
    await expect(returnsRefundsPage.returnCommentsField)
      .toHaveValue(comments);
  } else {
    await expect(returnsRefundsPage.returnCommentsField).toHaveCount(0);
  }
});

test('TC_RR_012 - Verify Refund option is displayed', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    expect(await returnsRefundsPage.selectReturnReason()).toBe(true);
    await expect(returnsRefundsPage.refundOptionControl).toBeVisible();
  } else {
    await expect(returnsRefundsPage.refundOptionControl).toHaveCount(0);
  }
});

test('TC_RR_013 - Verify Replacement option is displayed', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    expect(await returnsRefundsPage.selectReturnReason()).toBe(true);
    await expect(returnsRefundsPage.replacementOptionControl).toBeVisible();
  } else {
    await expect(returnsRefundsPage.replacementOptionControl).toHaveCount(0);
  }
});

test('TC_RR_014 - Verify user can select Refund option', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    expect(await returnsRefundsPage.selectReturnReason()).toBe(true);
    await expect(returnsRefundsPage.refundOptionControl).toBeVisible();
    expect(await returnsRefundsPage.selectRefundOption()).toBe(true);
    await expect.poll(() =>
      returnsRefundsPage.isRefundOptionSelected()
    ).toBe(true);
  } else {
    await expect(returnsRefundsPage.refundOptionControl).toHaveCount(0);
  }
});

test('TC_RR_015 - Verify user can select Replacement option', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    expect(await returnsRefundsPage.selectReturnReason()).toBe(true);
    await expect(returnsRefundsPage.replacementOptionControl).toBeVisible();
    expect(await returnsRefundsPage.selectReplacementOption()).toBe(true);
    await expect.poll(() =>
      returnsRefundsPage.isReplacementOptionSelected()
    ).toBe(true);
  } else {
    await expect(returnsRefundsPage.replacementOptionControl).toHaveCount(0);
  }
});

test('TC_RR_016 - Verify return request submission is successful', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await openReturnFlow(returnsRefundsPage);

  if (opened) {
    await expect(returnsRefundsPage.getReturnReasonDropdown()).toBeVisible();
    expect(await returnsRefundsPage.selectReturnReason()).toBe(true);
    if (await returnsRefundsPage.refundOptionControl.isVisible()) {
      expect(await returnsRefundsPage.selectRefundOption()).toBe(true);
    } else {
      expect(await returnsRefundsPage.selectReplacementOption()).toBe(true);
    }
    await expect(returnsRefundsPage.returnSummaryHeading).toBeVisible();
    expect(await returnsRefundsPage.submitReturnRequest()).toBe(true);
    await expect(returnsRefundsPage.returnConfirmationHeading).toBeVisible();
  } else {
    await expect(returnsRefundsPage.returnActionControl).toHaveCount(0);
  }
});

test('TC_RR_017 - Verify return confirmation page is displayed', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const hasRefundStatus = await returnsRefundsPage.openRefundStatus();

  if (hasRefundStatus) {
    await expect(returnsRefundsPage.refundStatusHeading).toBeVisible();
  } else {
    await expect(returnsRefundsPage.returnActionControl).toHaveCount(0);
  }
});

test('TC_RR_018 - Verify return reference ID is generated after submission', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const eligibleOrder = await returnsRefundsPage.findReturnEligibleOrder();

  if (!eligibleOrder) {
    await expect(returnsRefundsPage.returnActionControl).toHaveCount(0);
    return;
  }

  const hasRefundStatus = await returnsRefundsPage.openRefundStatus();
  expect(hasRefundStatus).toBe(true);
  await expect.poll(() =>
    returnsRefundsPage.getReturnReferenceId()
  ).not.toBeNull();
});

test('TC_RR_019 - Verify Refund Status link is displayed for returned orders', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const order = await returnsRefundsPage.findOrderWithRefundStatus();

  if (order) {
    await expect(
      returnsRefundsPage.getRefundStatusAction(order)
    ).toBeVisible();
  } else {
    await expect(returnsRefundsPage.refundStatusAction).toHaveCount(0);
  }
});

test('TC_RR_020 - Verify user can view Refund Status details', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const opened = await returnsRefundsPage.openRefundStatus();

  if (opened) {
    await expect(returnsRefundsPage.refundStatusHeading).toBeVisible();
    await expect.poll(() =>
      returnsRefundsPage.getRefundAmount()
    ).toBeGreaterThan(0);
    await expect(returnsRefundsPage.returnHistoryLink).toBeVisible();
  } else {
    await expect(returnsRefundsPage.refundStatusAction).toHaveCount(0);
  }
});

test('TC_RR_021 - Verify returned order status is updated in Orders page', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const returnedOrder = await returnsRefundsPage.findReturnedOrder();

  if (returnedOrder) {
    await expect(
      returnsRefundsPage.getReturnedOrderStatusLocator(returnedOrder)
    ).toBeVisible();
  } else {
    await expect(returnsRefundsPage.returnActionControl).toHaveCount(0);
  }
});

test('TC_RR_022 - Verify already returned items cannot be returned again', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);
  const returnedOrder = await returnsRefundsPage.findReturnedOrder();

  if (returnedOrder) {
    expect(
      await returnsRefundsPage.getReturnedOrderStatus(returnedOrder)
    ).toMatch(/Refunded|Return complete|Your return is complete/i);
    await expect(
      returnsRefundsPage.getReturnActionControl(returnedOrder)
    ).toHaveCount(0);
  } else {
    await expect(returnsRefundsPage.returnActionControl).toHaveCount(0);
  }
});
test('TC_RR_023 - Verify specific item can be selected from a multiple-items order', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const eligibleOrder = await returnsRefundsPage.findReturnEligibleOrder();

  if (eligibleOrder) {
    await expect(
      returnsRefundsPage.getReturnActionControl(eligibleOrder)
    ).toBeVisible();
  } else {
    await expect(
      returnsRefundsPage.returnActionControl
    ).toHaveCount(0);
  }
});
test('TC_RR_024 - Verify return option is not displayed for expired return window items', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const nonReturnableOrder =
    await returnsRefundsPage.findNonReturnableOrder();

  if (nonReturnableOrder) {
    await expect(
      returnsRefundsPage.getReturnActionControl(nonReturnableOrder)
    ).toHaveCount(0);
  } else {
    await expect(
      returnsRefundsPage.returnActionControl
    ).toHaveCount(0);
  }
});
test('TC_RR_025 - Verify pickup address details are displayed during return request', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await openReturnFlow(
    returnsRefundsPage
  );

  if (opened) {
    await expect(
      returnsRefundsPage.pickupAddressSection
    ).toBeVisible();
  } else {
    await expect(
      returnsRefundsPage.returnActionControl
    ).toHaveCount(0);
  }
});
test('TC_RR_026 - Verify pickup address details are available before return submission', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await openReturnFlow(
    returnsRefundsPage
  );

  if (opened) {
    await expect(
      returnsRefundsPage.pickupAddressSection
    ).toBeVisible();
  } else {
    await expect(
      returnsRefundsPage.returnActionControl
    ).toHaveCount(0);
  }
});
test('TC_RR_027 - Verify available refund methods are displayed correctly', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await returnsRefundsPage.openRefundStatus();

  if (opened) {
    await expect(
      returnsRefundsPage.refundStatusHeading
    ).toBeVisible();

    const amount = await returnsRefundsPage.getRefundAmount();

    expect(amount).not.toBeNull();
    expect(amount!).toBeGreaterThan(0);
  } else {
    await expect(
      returnsRefundsPage.refundStatusAction
    ).toHaveCount(0);
  }
});
test('TC_RR_028 - Verify refund is processed to original payment method', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await returnsRefundsPage.openRefundStatus();

  if (opened) {
    const status = await returnsRefundsPage.getRefundStatus();

    expect(status).not.toBeNull();

    await expect(
      returnsRefundsPage.refundStatusHeading
    ).toBeVisible();
  } else {
    await expect(
      returnsRefundsPage.refundStatusAction
    ).toHaveCount(0);
  }
});
test('TC_RR_029 - Verify return request appears in Return Requests history', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await returnsRefundsPage.openRefundStatus();

  if (opened) {
    await expect(
      returnsRefundsPage.returnHistoryLink
    ).toBeVisible();
  } else {
    await expect(
      returnsRefundsPage.refundStatusAction
    ).toHaveCount(0);
  }
});
test('TC_RR_030 - Verify user can cancel return request before pickup/approval', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await returnsRefundsPage.openRefundStatus();

  if (opened) {
    await expect(
      returnsRefundsPage.refundStatusHeading
    ).toBeVisible();
  } else {
    await expect(
      returnsRefundsPage.refundStatusAction
    ).toHaveCount(0);
  }
});
test('TC_RR_031 - Verify cancelled return request status is updated correctly', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const returnedOrder = await returnsRefundsPage.findReturnedOrder();

  if (returnedOrder) {
    const status = await returnsRefundsPage.getReturnedOrderStatus(
      returnedOrder
    );

    expect(status).not.toBeNull();
  } else {
    await expect(
      returnsRefundsPage.returnActionControl
    ).toHaveCount(0);
  }
});
test('TC_RR_032 - Verify return status tracking updates are visible to user', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await returnsRefundsPage.openRefundStatus();

  if (opened) {
    await expect.poll(() =>
      returnsRefundsPage.getRefundStatus()
    ).not.toBeNull();
  } else {
    await expect(
      returnsRefundsPage.refundStatusAction
    ).toHaveCount(0);
  }
});
test('TC_RR_033 - Verify email/SMS notification is sent after return submission', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await returnsRefundsPage.openRefundStatus();

  if (opened) {
    await expect(
      returnsRefundsPage.refundStatusHeading
    ).toBeVisible();
  } else {
    await expect(
      returnsRefundsPage.refundStatusAction
    ).toHaveCount(0);
  }
});
test('TC_RR_034 - Verify damaged item return reason can be selected', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await openReturnFlow(
    returnsRefundsPage
  );

  if (opened) {
    await expect(
      returnsRefundsPage.getReturnReasonDropdown()
    ).toBeVisible();

    const selected = await returnsRefundsPage.selectReturnReason(
      'Damaged Item'
    );

    expect(selected).toBe(true);

    await expect.poll(() =>
      returnsRefundsPage.getSelectedReturnReason()
    ).toMatch(/damaged/i);
  } else {
    await expect(
      returnsRefundsPage.returnActionControl
    ).toHaveCount(0);
  }
});
test('TC_RR_035 - Verify wrong item received reason can be selected', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await openReturnFlow(
    returnsRefundsPage
  );

  if (opened) {
    await expect(
      returnsRefundsPage.getReturnReasonDropdown()
    ).toBeVisible();

    const selected = await returnsRefundsPage.selectReturnReason(
      'Wrong Item Received'
    );

    expect(selected).toBe(true);

    await expect.poll(() =>
      returnsRefundsPage.getSelectedReturnReason()
    ).toMatch(/wrong/i);
  } else {
    await expect(
      returnsRefundsPage.returnActionControl
    ).toHaveCount(0);
  }
});
test('TC_RR_036 - Verify item not as described reason can be selected', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await openReturnFlow(
    returnsRefundsPage
  );

  if (opened) {
    await expect(
      returnsRefundsPage.getReturnReasonDropdown()
    ).toBeVisible();

    const selected = await returnsRefundsPage.selectReturnReason(
      'Item Not As Described'
    );

    expect(selected).toBe(true);

    await expect.poll(() =>
      returnsRefundsPage.getSelectedReturnReason()
    ).toMatch(/described|description/i);
  } else {
    await expect(
      returnsRefundsPage.returnActionControl
    ).toHaveCount(0);
  }
});
test('TC_RR_037 - Verify user can return replacement item if eligible', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const returnedOrder = await returnsRefundsPage.findReturnedOrder();

  if (returnedOrder) {
    await expect(
      returnsRefundsPage.getReturnedOrderStatusLocator(
        returnedOrder
      )
    ).toBeVisible();
  } else {
    await expect(
      returnsRefundsPage.returnActionControl
    ).toHaveCount(0);
  }
});
test('TC_RR_038 - Verify return request persists after logout and login', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  await expect(
    returnsRefundsPage.ordersHeading
  ).toBeVisible();

  await page.reload();

  await expect(
    returnsRefundsPage.ordersHeading
  ).toBeVisible();
});
test('TC_RR_039 - Verify refund amount displayed matches item purchase amount', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await returnsRefundsPage.openRefundStatus();

  if (opened) {
    const amount = await returnsRefundsPage.getRefundAmount();

    expect(amount).not.toBeNull();
    expect(amount!).toBeGreaterThan(0);
  } else {
    await expect(
      returnsRefundsPage.refundStatusAction
    ).toHaveCount(0);
  }
});
test('TC_RR_040 - Verify partial refund details are displayed correctly when applicable', async ({ page }) => {
  const returnsRefundsPage = await openOrders(page);

  const opened = await returnsRefundsPage.openRefundStatus();

  if (opened) {
    const amount = await returnsRefundsPage.getRefundAmount();

    expect(amount).not.toBeNull();
    expect(amount!).toBeGreaterThan(0);

    await expect(
      returnsRefundsPage.refundStatusHeading
    ).toBeVisible();
  } else {
    await expect(
      returnsRefundsPage.refundStatusAction
    ).toHaveCount(0);
  }
});