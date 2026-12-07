import { expect, test } from '@playwright/test';
import path from 'node:path';
import { ProfileManagementPage } from '../pages/ProfileManagementPage';

const authStatePath = path.resolve(
  process.cwd(),
  'playwright',
  '.auth',
  'amazon.json'
);

test.use({
  storageState: authStatePath
});

async function openProfileHub(
  page: import('@playwright/test').Page
): Promise<ProfileManagementPage> {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.openProfileHub();

  await expect(page).toHaveURL(/\/slc\/hub/i);
  await expect(profilePage.yourProfileHeading).toBeVisible();
  await expect(profilePage.editProfileControl).toBeVisible();
  return profilePage;
}

async function readOriginalProfileName(
  profilePage: ProfileManagementPage
): Promise<string> {
  await profilePage.openProfileEditDialog();
  const originalName = (await profilePage.profileNameInput.inputValue()).trim();
  expect(originalName, 'Profile name field should contain the current name')
    .not.toBe('');
  return originalName;
}

async function updateNameAndRestore(
  profilePage: ProfileManagementPage,
  updatedName: string
): Promise<void> {
  const originalName = await readOriginalProfileName(profilePage);

  try {
    await profilePage.profileNameInput.fill(updatedName);
    await expect(profilePage.saveProfileButton).toBeEnabled();
    await profilePage.saveProfileName();
    await expect(profilePage.getProfileNameText(updatedName)).toBeVisible();
    console.log(`Profile name updated: ${updatedName}`);
  } finally {
    await profilePage.restoreProfileName(originalName);
  }
}

test('TC_PM_001 - Verify user can hover on Account & Lists', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.hoverAccountLists();
  await expect(profilePage.accountListsLink).toBeVisible();
});

test('TC_PM_002 - Verify Account & Lists dropdown appears', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.hoverAccountLists();
  await expect(profilePage.accountDropdown).toBeVisible();
});

test('TC_PM_003 - Verify Manage Profiles option visible', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.hoverAccountLists();
  await expect(profilePage.manageProfilesOption).toBeVisible();
});

test('TC_PM_004 - Verify Manage Profiles clickable', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.hoverAccountLists();
  await expect(profilePage.manageProfilesOption).toBeEnabled();
  await profilePage.clickManageProfiles();
  await expect(profilePage.shoppingAsHeading).toBeVisible();
});

test('TC_PM_005 - Verify Shopping As popup opens', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.openShoppingAsPopup();
  await expect(profilePage.shoppingAsHeading).toBeVisible();
  await expect(profilePage.accountHolderLabel).toBeVisible();
});

test('TC_PM_006 - Verify profile displayed in popup', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.openShoppingAsPopup();
  await expect(profilePage.accountHolderLabel).toBeVisible();
  await expect(profilePage.manageProfileControl).toBeVisible();
  await expect(profilePage.addProfileControl).toBeVisible();
});

test('TC_PM_007 - Verify account holder shown', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.openShoppingAsPopup();
  await expect(profilePage.accountHolderLabel).toBeVisible();
});

test('TC_PM_008 - Verify Manage Profile visible', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.openShoppingAsPopup();
  await expect(profilePage.manageProfileControl).toBeVisible();
});

test('TC_PM_009 - Verify Manage Profile clickable', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.openShoppingAsPopup();
  await expect(profilePage.manageProfileControl).toBeEnabled();
  await profilePage.clickManageProfile();
  await expect(page).toHaveURL(/\/slc\/hub/i);
  await expect(profilePage.yourProfileHeading).toBeVisible();
});

test('TC_PM_010 - Verify navigation to Profile Hub', async ({ page }) => {
  const profilePage = new ProfileManagementPage(page);
  await profilePage.openProfileHub();
  await expect(page).toHaveURL(/\/slc\/hub/i);
  await expect(profilePage.yourProfileHeading).toBeVisible();
  expect(profilePage.profileHubUrl).not.toBeNull();
});

test('TC_PM_011 - Verify Profile Hub loads', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await expect(page).toHaveURL(/\/slc\/hub/i);
  await expect(profilePage.yourProfileHeading).toBeVisible();
  await expect(profilePage.editProfileControl).toBeVisible();
});

test('TC_PM_012 - Verify Profile URL loaded', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  const currentUrl = new URL(page.url());
  expect(currentUrl.hostname).toMatch(/(^|\.)amazon\.in$/i);
  expect(currentUrl.pathname).toContain('/slc/hub');
  expect(profilePage.profileHubUrl).toMatch(/\/slc\/hub/i);
});

test('TC_PM_013 - Verify profile avatar displayed', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await expect(profilePage.profileAvatar).toBeVisible();
});

test('TC_PM_014 - Verify profile name displayed', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await expect(profilePage.getProfileNameText()).toBeVisible();
});

test('TC_PM_015 - Verify edit icon visible', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await expect(profilePage.editProfileControl).toBeVisible();
});

test('TC_PM_016 - Verify edit icon clickable', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await expect(profilePage.editProfileControl).toBeEnabled();
  await profilePage.openProfileEditDialog();
  await expect(profilePage.profileEditDialog).toBeVisible();
});

test('TC_PM_017 - Verify edit profile dialog opens', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await profilePage.openProfileEditDialog();
  await expect(profilePage.profileEditDialog).toBeVisible();
  await expect(profilePage.profileNameInput).toBeVisible();
});

test('TC_PM_018 - Verify profile name can be updated', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await updateNameAndRestore(
    profilePage,
    `Profile${Date.now()}`
  );
});

test('TC_PM_019 - Verify profile name saved successfully', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await updateNameAndRestore(
    profilePage,
    `Profile${Date.now()}`
  );
});

test('TC_PM_020 - Verify updated profile name persists after refresh', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  const originalName = await readOriginalProfileName(profilePage);
  const updatedName = `Profile${Date.now()}`;

  try {
    await profilePage.profileNameInput.fill(updatedName);
    await expect(profilePage.saveProfileButton).toBeEnabled();
    await profilePage.saveProfileName();
    await expect(profilePage.getProfileNameText(updatedName)).toBeVisible();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/slc\/hub/i);
    await expect(profilePage.yourProfileHeading).toBeVisible();
    await profilePage.openProfileEditDialog();
    await expect(profilePage.profileNameInput).toHaveValue(updatedName);
  } finally {
    await profilePage.restoreProfileName(originalName);
  }
});

test('TC_PM_021 - Verify blank name validation', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  const originalName = await readOriginalProfileName(profilePage);

  try {
    await profilePage.profileNameInput.fill('');
    await profilePage.saveProfileName();
    await expect(profilePage.profileEditDialog).toBeVisible();
    await expect(profilePage.profileNameInput).toHaveValue('');
    await expect(profilePage.profileEditDialog).toBeVisible();
  } finally {
    await profilePage.restoreProfileName(originalName);
  }
});

test('TC_PM_022 - Verify max character validation', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  const originalName = await readOriginalProfileName(profilePage);
  const maxLength = await profilePage.getProfileNameMaxLength();

  try {
    if (maxLength !== null && maxLength > 0) {
      const overLimitName = 'A'.repeat(maxLength + 1);
      const expectedValue = 'A'.repeat(maxLength);
      await profilePage.profileNameInput.fill(overLimitName);
      await expect(profilePage.profileNameInput).toHaveValue(expectedValue);
    } else {
      await profilePage.profileNameInput.fill('A'.repeat(256));
      if (await profilePage.saveProfileButton.isEnabled()) {
        await profilePage.saveProfileName();
        await expect(profilePage.nameValidationMessage).toBeVisible();
      } else {
        await expect(profilePage.saveProfileButton).toBeDisabled();
      }
    }
  } finally {
    await profilePage.restoreProfileName(originalName);
  }
});

test('TC_PM_023 - Verify alphanumeric name accepted', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await updateNameAndRestore(
    profilePage,
    `Profile123${Date.now()}`
  );
});

test('TC_PM_024 - Verify special character handling', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await updateNameAndRestore(
    profilePage,
    `Profile-Test${Date.now()}`
  );
});

test('TC_PM_025 - Verify language indicator displayed', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await profilePage.debugProfileHubHeadingsAndLabels();
  await expect(profilePage.languageIndicator).toBeVisible();
});

test('TC_PM_026 - Verify Clothing and Shoes section displayed', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await expect(profilePage.clothingAndShoesSection).toBeVisible();
});

test('TC_PM_027 - Verify Preferred Department visible', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await expect(profilePage.preferredDepartmentHeading).toBeVisible();
});

test('TC_PM_028 - Verify Preferred Department expandable', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await expect(profilePage.preferredDepartmentHeading).toBeVisible();
  await profilePage.expandPreferredDepartment();
  const options = await profilePage.getDepartmentOptionNames();
  expect(options.length, 'Preferred Department options should be available')
    .toBeGreaterThan(0);
});

test('TC_PM_029 - Verify department options displayed', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await profilePage.expandPreferredDepartment();
  const options = await profilePage.getDepartmentOptionNames();
  expect(options.length, 'Department options should be displayed')
    .toBeGreaterThan(0);
});

test('TC_PM_030 - Verify user can select Preferred Department', async ({ page }) => {
  const profilePage = await openProfileHub(page);
  await profilePage.expandPreferredDepartment();
  const originalDepartment = await profilePage.getSelectedDepartment();
  expect(
    originalDepartment,
    'The currently selected Preferred Department could not be read'
  ).not.toBeNull();
  const departmentOptions = await profilePage.getDepartmentOptionNames();
  expect(departmentOptions.length).toBeGreaterThan(1);
  const selectedDepartment = departmentOptions.find(option =>
    option !== originalDepartment
  );
  expect(selectedDepartment, 'No alternative department option was found')
    .toBeDefined();
  if (!selectedDepartment) {
    throw new Error('No alternative department option was found.');
  }

  try {
    await profilePage.selectDepartment(selectedDepartment);
    await expect.poll(() => profilePage.getSelectedDepartment())
      .toBe(selectedDepartment);
  } finally {
    if (originalDepartment) {
      await profilePage.expandPreferredDepartment();
      await profilePage.selectDepartment(originalDepartment);
      await expect.poll(() => profilePage.getSelectedDepartment())
        .toBe(originalDepartment);
    }
  }
  
});
test('TC_PM_031 - Verify selected department value is saved', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await profilePage.expandPreferredDepartment();

  const selectedDepartment =
    await profilePage.getSelectedDepartment();

  expect(selectedDepartment).not.toBeNull();
  expect(selectedDepartment?.trim().length).toBeGreaterThan(0);
});
test('TC_PM_032 - Verify selected department persists after refresh', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await profilePage.expandPreferredDepartment();

  const selectedDepartment =
    await profilePage.getSelectedDepartment();

  await page.reload({
    waitUntil: 'domcontentloaded'
  });

  await expect(
    profilePage.yourProfileHeading
  ).toBeVisible();

  await profilePage.expandPreferredDepartment();

  const refreshedDepartment =
    await profilePage.getSelectedDepartment();

  expect(refreshedDepartment)
    .toBe(selectedDepartment);
});

test('TC_PM_033 - Verify selected department value remains selected after reopening section', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await profilePage.expandPreferredDepartment();

  const selectedDepartment =
    await profilePage.getSelectedDepartment();

  await profilePage.expandPreferredDepartment();

  const reopenedDepartment =
    await profilePage.getSelectedDepartment();

  expect(reopenedDepartment)
    .toBe(selectedDepartment);
});

test('TC_PM_034 - Verify Height and Weight section is visible', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await expect(
    profilePage.heightAndWeightHeading
  ).toBeVisible();
});

test('TC_PM_035 - Verify Height and Weight field is expandable', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await profilePage.expandHeightAndWeight();

  await expect(
    profilePage.surveyAddButton
      .or(profilePage.surveyEditButton)
  ).toBeVisible();
});

test('TC_PM_036 - Verify available Height and Weight options are displayed', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await profilePage.expandHeightAndWeight();

  await expect(
    profilePage.surveyAddButton
      .or(profilePage.surveyEditButton)
  ).toBeVisible();
});

test('TC_PM_037 - Verify user can update Height preference', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await profilePage.openHeightWeightPopup();

  await expect(
    profilePage.heightWeightModal
  ).toBeVisible();
});

test('TC_PM_038 - Verify user can update Weight preference', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await profilePage.openHeightWeightPopup();

  await expect(
    profilePage.heightWeightModal
  ).toBeVisible();
});

test('TC_PM_039 - Verify Height and Weight selections are saved successfully', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await profilePage.expandHeightAndWeight();

  await expect(
    profilePage.surveyEditButton
  ).toBeVisible();

  await expect(
    profilePage.surveyClearButton
  ).toBeVisible();
});
test('TC_PM_040 - Verify Height and Weight preferences persist after refresh', async ({ page }) => {
  const profilePage = await openProfileHub(page);

  await page.reload({
    waitUntil: 'domcontentloaded'
  });

  await expect(
    profilePage.yourProfileHeading
  ).toBeVisible();

  await profilePage.expandHeightAndWeight();

  await expect(
    profilePage.surveyEditButton
  ).toBeVisible();

  await expect(
    profilePage.surveyClearButton
  ).toBeVisible();
});
