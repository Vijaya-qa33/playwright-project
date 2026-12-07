import type { Locator, Page } from '@playwright/test';
import { testData } from '../utils/temp';

const ACCOUNT_HOME_URL = 'https://www.amazon.in/gp/css/homepage.html';

export class ProfileManagementPage {
  readonly page: Page;
  readonly accountListsLink: Locator;
  readonly manageProfilesOption: Locator;
  readonly accountDropdown: Locator;
  readonly shoppingAsHeading: Locator;
  readonly accountHolderLabel: Locator;
  readonly manageProfileControl: Locator;
  readonly addProfileControl: Locator;
  readonly profileAvatar: Locator;
  readonly yourProfileHeading: Locator;
  readonly yourProfileText: Locator;
  readonly editProfileControl: Locator;
  readonly profileEditDialog: Locator;
  readonly profileNameInput: Locator;
  readonly saveProfileButton: Locator;
  readonly nameValidationMessage: Locator;
  readonly languageIndicator: Locator;
  readonly clothingAndShoesSection: Locator;
  readonly preferredDepartmentHeading: Locator;
  readonly preferredDepartmentSelect: Locator;
  readonly preferredDepartmentButton: Locator;
  readonly departmentOptions: Locator;
  readonly heightAndWeightHeading: Locator;
readonly ageGroupHeading: Locator;
readonly departmentPreferencesHeading: Locator;

readonly surveyAddButton: Locator;
readonly surveyEditButton: Locator;
readonly surveyClearButton: Locator;
readonly surveySaveButton: Locator;

readonly womenTab: Locator;
readonly menTab: Locator;

readonly heightLabel: Locator;
readonly weightLabel: Locator;

readonly heightWeightModal: Locator;
readonly ageGroupModal: Locator;
readonly fitAttributesModal: Locator;

  profileHubUrl: string | null = null;

  constructor(page: Page) {
    this.page = page;
    this.accountListsLink = page.getByRole('link', {
      name: /account\s*&\s*lists/i
    }).first();
    this.manageProfilesOption = page.getByRole('link', {
      name: /^manage profiles$/i
    }).or(page.getByRole('button', {
      name: /^manage profiles$/i
    })).or(page.getByText(/^manage profiles$/i))
      .filter({ visible: true })
      .first();
    this.accountDropdown = page.getByRole('menu')
      .or(this.manageProfilesOption)
      .filter({ visible: true })
      .first();
    this.shoppingAsHeading = page.getByRole('heading', {
      name: /^shopping as$/i
    }).or(page.getByText(/^shopping as$/i))
      .filter({ visible: true })
      .first();
    this.accountHolderLabel = page.getByText(/^account holder$/i)
      .filter({ visible: true })
      .first();
    this.manageProfileControl = page.getByRole('button', {
      name: /^manage profile$/i
    }).or(page.getByRole('link', {
      name: /^manage profile$/i
    })).or(page.getByText(/^manage profile$/i))
      .filter({ visible: true })
      .first();
    this.addProfileControl = page.getByRole('button', {
      name: /^add profile$/i
    }).or(page.getByRole('link', {
      name: /^add profile$/i
    })).or(page.getByText(/^add profile$/i))
      .filter({ visible: true })
      .first();
    this.profileAvatar = page.getByRole('img', {
      name: /profile avatar|profile|avatar/i
    }).filter({ visible: true }).first();
    this.yourProfileHeading = page.getByRole('heading', {
      name: /your profile/i
    }).filter({ visible: true }).first();
    this.yourProfileText = page.getByText(/your profile/i)
      .filter({ visible: true }).first();
    this.editProfileControl = page.getByRole('button', {
      name: /edit/i
    }).or(page.getByRole('link', {
      name: /edit/i
    })).filter({ visible: true }).first();
    this.profileEditDialog = page.getByRole('dialog');
    this.profileNameInput = this.profileEditDialog.getByRole('textbox').first();
    this.saveProfileButton = this.profileEditDialog.locator(
      '#editProfileContinueButton'
    ).or(this.profileEditDialog.getByRole('button', {
      name: /^continue$/i
    })).filter({ visible: true }).first();
    this.nameValidationMessage = this.profileEditDialog.getByRole('alert')
      .or(this.profileEditDialog.getByText(
        /required|enter a name|maximum|too long|character limit/i
      )).filter({ visible: true }).first();
    this.languageIndicator = page.getByRole('link', {
      name: /^EN$/i
    }).or(page.locator('a[href*="customer-preferences"]')
      .filter({ hasText: /^EN$/i }))
      .or(page.getByText(/^EN$/i))
      .or(page.getByText(/^English$/i))
      .filter({ visible: true })
      .first();
    this.clothingAndShoesSection = page.getByText(
      /^clothing and shoes$/i
    ).filter({ visible: true }).first();
    this.preferredDepartmentHeading = page.getByText(
      /^preferred department$/i
    ).filter({ visible: true }).first();
    this.preferredDepartmentSelect = page.locator(
      'select:has(option[value="search-alias=aps"])'
    ).filter({ visible: true }).first();
    this.preferredDepartmentButton = page.getByRole('button', {
      name: /preferred department/i
    }).filter({ visible: true }).first();
    this.departmentOptions = page.getByRole('option')
      .or(page.getByRole('menuitemradio'))
      .or(page.getByRole('radio'));
      this.heightAndWeightHeading = page
  .getByText(/^height and weight$/i)
  .first();

this.ageGroupHeading = page
  .getByText(/^age group$/i)
  .first();

this.departmentPreferencesHeading = page
  .getByText(/^department preferences$/i)
  .first();

this.surveyAddButton = page
  .getByRole('button', { name: /^add$/i })
  .first();

this.surveyEditButton = page
  .getByRole('button', { name: /^edit$/i })
  .first();

this.surveyClearButton = page
  .getByRole('button', { name: /^clear$/i })
  .first();

this.surveySaveButton = page
  .getByRole('button', { name: /^save$/i })
  .last();

this.womenTab = page
  .getByText(/^women'?s$/i)
  .first();

this.menTab = page
  .getByText(/^men'?s$/i)
  .first();

this.heightLabel = page
  .getByText(/height:/i)
  .first();

this.weightLabel = page
  .getByText(/weight:/i)
  .first();

this.heightWeightModal = page
  .getByText(/what's your current height and weight/i)
  .first();

this.ageGroupModal = page
  .getByText(/what is your age group/i)
  .first();

this.fitAttributesModal = page
  .getByText(/how would you describe your/i)
  .first();
  }

  async hoverAccountLists(): Promise<void> {
    await this.page.goto(ACCOUNT_HOME_URL, {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    await this.accountListsLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.accountListsLink.hover();
    console.log('Hovered over Account & Lists');
  }

  async clickManageProfiles(): Promise<void> {
    await this.manageProfilesOption.waitFor({
      state: 'visible',
      timeout: 15000
    });
    await this.manageProfilesOption.click();
    await this.shoppingAsHeading.waitFor({
      state: 'visible',
      timeout: 30000
    });
    console.log('Shopping As popup opened');
  }

  async clickManageProfile(): Promise<void> {
    await this.manageProfileControl.waitFor({
      state: 'visible',
      timeout: 15000
    });
    const href = await this.manageProfileControl.getAttribute('href');
    const target = await this.manageProfileControl.getAttribute('target');
    console.log('Manage Profile href:', href);
    console.log('Manage Profile target:', target);

    if (href && !new URL(href, this.page.url()).pathname.includes('/slc/hub')) {
      throw new Error(
        `Manage Profile resolved to an unexpected destination: ${href}`
      );
    }

    const navigation = this.page.waitForURL(url =>
      /\/(?:slc\/hub|ap\/signin)/i.test(url.pathname),
    { timeout: 30000 });
    await this.manageProfileControl.click();

    console.log('Current URL:', this.page.url());
    console.log('Page title:', await this.page.title());

    try {
      await navigation;
    } catch (error) {
      console.error('Profile Hub navigation did not occur:', error);
      throw new Error(
        `Profile Hub navigation failed. Current URL: ${this.page.url()}`
      );
    }

    console.log('URL after click:', this.page.url());
    console.log('Page title after navigation:', await this.page.title());
    const isSignInPage = this.page.url().includes('/ap/signin');
    console.log('Is sign-in page:', isSignInPage);
    if (isSignInPage) {
      const passwordField = this.page.getByLabel(/password/i)
        .or(this.page.locator('#ap_password'))
        .first();
      await passwordField.waitFor({ state: 'visible', timeout: 15000 });
      await passwordField.fill(testData.password);

      const signInButton = this.page.getByRole('button', {
        name: /^sign in$/i
      }).or(this.page.locator('#signInSubmit')).first();
      await signInButton.waitFor({ state: 'visible', timeout: 15000 });
      const signInNavigation = this.page.waitForURL(
        url => !/\/ap\/signin|\/ap\/cvf\//i.test(url.pathname),
        { timeout: 120000 }
      );
      await signInButton.click();
      await signInNavigation;

      if (!/\/slc\/hub/i.test(new URL(this.page.url()).pathname)) {
        throw new Error(
          `Sign-in completed but Profile Hub did not load. Current URL: ${this.page.url()}`
        );
      }
    }

    if (!this.page.url().includes('/slc/hub')) {
      throw new Error(
        `Profile Hub navigation failed. Expected /slc/hub, received ${this.page.url()}`
      );
    }
    await this.waitForProfileHub();
  }

  async openShoppingAsPopup(): Promise<void> {
    await this.hoverAccountLists();
    await this.clickManageProfiles();
  }

  async openProfileHub(): Promise<void> {
    await this.openShoppingAsPopup();
    await this.clickManageProfile();
  }

  async waitForProfileHub(): Promise<void> {
    console.log('Current URL:', this.page.url());
    try {
      if (this.page.url().includes('/ap/signin')) {
        throw new Error('Amazon redirected to Sign In.');
      }
      if (!this.page.url().includes('/slc/hub')) {
        throw new Error(
          `Expected /slc/hub, received ${this.page.url()}`
        );
      }

      await this.yourProfileHeading.waitFor({ state: 'visible' });
      this.profileHubUrl = this.page.url();
      console.log('Profile Hub URL reached:', this.profileHubUrl);
      console.log('Your Profile heading visible');
    } catch (error) {
      console.error('Profile Hub did not load:', error);
      throw new Error(
        `Profile Hub navigation failed at ${this.page.url()}: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  async getAccountHolderName(): Promise<string> {
    const headerText = (await this.accountListsLink.innerText())
      .replace(/\s+/g, ' ')
      .trim();
    const match = headerText.match(
      /hello,\s*(.+?)(?:\s+account\s*&\s*lists)?$/i
    );
    if (!match?.[1]) {
      throw new Error(
        `Could not read the account holder name from "${headerText}".`
      );
    }
    return match[1].trim();
  }

  getProfileNameText(name?: string): Locator {
    if (name) {
      return this.page.getByText(name, { exact: true })
        .filter({ visible: true })
        .last();
    }

    return this.page.getByRole('heading').filter({
      hasNotText: /your profile|clothing and shoes|preferred department|height and weight|age group|department preferences/i
    }).filter({ visible: true }).first();
  }

  async openProfileEditDialog(): Promise<void> {
    await this.editProfileControl.waitFor({
      state: 'visible',
      timeout: 15000
    });
    await this.editProfileControl.click();
    await this.profileEditDialog.waitFor({
      state: 'visible',
      timeout: 15000
    });

    const buttons = await this.profileEditDialog.getByRole('button').all();
    const buttonDetails = await Promise.all(buttons.map(async button => ({
      visible: await button.isVisible(),
      accessibleName: await button.ariaSnapshot(),
      text: await button.innerText()
    })));
    const visibleButtons = buttonDetails.filter(button => button.visible);
    const visibleText = await this.profileEditDialog.innerText();
    const dialogHtml = await this.profileEditDialog.evaluate(
      dialog => dialog.outerHTML
    );

    console.log('Dialog text:', visibleText);
    console.log(
      'Buttons found:',
      JSON.stringify(visibleButtons, null, 2)
    );
    console.log('Dialog outerHTML:', dialogHtml);
    console.log(
      'Button names:',
      JSON.stringify(
        visibleButtons.map(button => button.accessibleName),
        null,
        2
      )
    );
  }

  async getProfileNameMaxLength(): Promise<number | null> {
    const maxLength = await this.profileNameInput.getAttribute('maxlength');
    if (maxLength === null) {
      return null;
    }
    const parsedLength = Number(maxLength);
    return Number.isInteger(parsedLength) && parsedLength >= 0
      ? parsedLength
      : null;
  }

  async saveProfileName(): Promise<void> {
    const buttons = await this.profileEditDialog.getByRole('button').all();
    const buttonDetails = await Promise.all(buttons.map(async button => ({
      visible: await button.isVisible(),
      accessibleName: await button.ariaSnapshot(),
      text: await button.innerText()
    })));
    const visibleButtons = buttonDetails.filter(button => button.visible);

    console.log(
      'Visible buttons before saving profile name:',
      JSON.stringify(visibleButtons, null, 2)
    );
    console.log(
      'Actual button names before saving:',
      JSON.stringify(
        visibleButtons.map(button => button.accessibleName),
        null,
        2
      )
    );

    await this.saveProfileButton.waitFor({
      state: 'visible',
      timeout: 10000
    });
    await this.saveProfileButton.click();
  }

  async restoreProfileName(name: string): Promise<void> {
    if (!(await this.profileNameInput.isVisible())) {
      await this.openProfileEditDialog();
    }

    await this.profileNameInput.waitFor({
      state: 'visible',
      timeout: 15000
    });
    await this.profileNameInput.fill(name);
    await this.saveProfileName();
    await this.getProfileNameText(name).waitFor({
      state: 'visible',
      timeout: 15000
    });
  }

  async expandPreferredDepartment(): Promise<void> {
    await this.debugVisibleSelectElements();

    if (await this.preferredDepartmentSelect.isVisible()) {
      await this.preferredDepartmentSelect.click();
    } else {
      await this.preferredDepartmentButton.waitFor({
        state: 'visible',
        timeout: 15000
      });
      await this.preferredDepartmentButton.click();
    }
  }

  async debugVisibleSelectElements(): Promise<void> {
    const selects = await this.page.locator('select').evaluateAll(elements =>
      elements.filter(element => {
        const style = window.getComputedStyle(element);
        return element.getClientRects().length > 0 &&
          style.display !== 'none' &&
          style.visibility !== 'hidden';
      }).map(element => ({
        id: element.getAttribute('id'),
        name: element.getAttribute('name'),
        ariaLabel: element.getAttribute('aria-label'),
        className: element.getAttribute('class'),
        outerHTML: element.outerHTML
      }))
    );

    console.log(
      'Visible select elements:',
      JSON.stringify(selects, null, 2)
    );
  }

  async getDepartmentOptionNames(): Promise<string[]> {
    if (await this.preferredDepartmentSelect.isVisible()) {
      return this.preferredDepartmentSelect.locator('option').evaluateAll(
        options => options
          .map(option => (option as HTMLOptionElement).label.trim())
          .filter(Boolean)
      );
    }

    return (await this.departmentOptions.allInnerTexts())
      .map(option => option.trim())
      .filter(Boolean);
  }

  async debugProfileHubHeadingsAndLabels(): Promise<void> {
    const diagnostics = await this.page.evaluate(() => {
      const isVisible = (element: Element): boolean => {
        const style = window.getComputedStyle(element);
        return element.getClientRects().length > 0 &&
          style.display !== 'none' &&
          style.visibility !== 'hidden';
      };
      const textOf = (element: Element): string =>
        (element.textContent || '').trim();
      const describe = (element: Element) => ({
        text: textOf(element),
        ariaLabel: element.getAttribute('aria-label'),
        title: element.getAttribute('title')
      });

      const headings = Array.from(
        document.querySelectorAll('h1, h2, h3, h4')
      ).filter(isVisible).map(textOf).filter(Boolean);
      const labels = Array.from(
        document.querySelectorAll('label, [aria-label]')
      ).filter(isVisible).map(describe)
        .filter(item => item.text || item.ariaLabel || item.title);
      const buttons = Array.from(
        document.querySelectorAll('button')
      ).filter(isVisible).map(describe)
        .filter(item => item.text || item.ariaLabel || item.title);
      const links = Array.from(
        document.querySelectorAll('a')
      ).filter(isVisible).map(element => ({
        ...describe(element),
        href: element.getAttribute('href')
      })).filter(item => item.text || item.ariaLabel || item.title);
      const spans = Array.from(
        document.querySelectorAll('span')
      ).filter(isVisible).map(textOf).filter(Boolean);
      const relevantText = Array.from(
        document.querySelectorAll('body *')
      ).filter(element => {
        if (!isVisible(element)) {
          return false;
        }

        const text = textOf(element);
        if (
          !text ||
          text.length > 300 ||
          !/language|languages|preferred language|english|hindi/i.test(text)
        ) {
          return false;
        }

        return !Array.from(element.children).some(child =>
          /language|languages|preferred language|english|hindi/i.test(
            textOf(child)
          )
        );
      }).map(element => ({
        tag: element.tagName.toLowerCase(),
        text: textOf(element)
      }));

      return { headings, labels, buttons, links, spans, relevantText };
    });

    console.log(
      'Profile Hub Headings:',
      JSON.stringify(diagnostics.headings, null, 2)
    );
    console.log(
      'Profile Hub Labels:',
      JSON.stringify(diagnostics.labels, null, 2)
    );
    console.log(
      'Profile Hub Buttons:',
      JSON.stringify(diagnostics.buttons, null, 2)
    );
    console.log(
      'Profile Hub Links:',
      JSON.stringify(diagnostics.links, null, 2)
    );
    console.log(
      'Profile Hub Spans:',
      JSON.stringify(diagnostics.spans, null, 2)
    );
    console.log(
      'Profile Hub Text Snippets:',
      JSON.stringify(diagnostics.relevantText, null, 2)
    );
  }

  async getSelectedDepartment(): Promise<string | null> {
    const diagnostic = await this.preferredDepartmentHeading.evaluate(heading => {
      const optionSelector =
        'option, [role="option"], [role="menuitemradio"], [role="radio"], input[type="radio"]';
      let section = heading as HTMLElement;

      for (
        let ancestor = heading.parentElement;
        ancestor && ancestor !== document.body;
        ancestor = ancestor.parentElement
      ) {
        section = ancestor;
        if (ancestor.querySelector(
          `select, ${optionSelector}, [role="listbox"], [role="radiogroup"]`
        )) {
          break;
        }
      }

      const options = Array.from(section.querySelectorAll(optionSelector));
      const optionDetails = options.map(option => {
        const input = option instanceof HTMLInputElement ? option : null;
        const labelText = input
          ? Array.from(input.labels || [])
            .map(label => label.innerText.trim())
            .filter(Boolean)
            .join(' ')
          : '';
        const elementText = option instanceof HTMLOptionElement
          ? option.label
          : (option as HTMLElement).innerText || option.textContent || '';
        const text = (
          option.getAttribute('aria-label') ||
          labelText ||
          elementText
        ).trim();
        const selected = (
          (option instanceof HTMLOptionElement && option.selected) ||
          option.hasAttribute('selected') ||
          option.getAttribute('aria-selected') === 'true' ||
          option.getAttribute('aria-checked') === 'true' ||
          option.getAttribute('aria-pressed') === 'true' ||
          option.getAttribute('data-selected') === 'true' ||
          Boolean(input?.checked)
        );

        return {
          text,
          value: option.getAttribute('value'),
          selected,
          selectedAttribute: option.hasAttribute('selected'),
          ariaSelected: option.getAttribute('aria-selected'),
          ariaChecked: option.getAttribute('aria-checked'),
          ariaPressed: option.getAttribute('aria-pressed'),
          checked: input?.checked ?? null,
          outerHTML: option.outerHTML
        };
      });
      const select = section.querySelector('select');
      const selectedNativeOption = select instanceof HTMLSelectElement
        ? select.selectedOptions[0]
        : undefined;
      const selectedOption = optionDetails.find(option => option.selected);

      return {
        sectionHtml: section.outerHTML,
        options: optionDetails,
        selected: selectedNativeOption?.label.trim() ||
          selectedOption?.text ||
          null
      };
    });

    console.log(
      'Preferred Department section HTML:',
      diagnostic.sectionHtml
    );
    console.log(
      'Preferred Department options and selected attributes:',
      JSON.stringify(diagnostic.options, null, 2)
    );
    console.log('Selected Preferred Department:', diagnostic.selected);

    return diagnostic.selected;
  }

  async selectDepartment(name: string): Promise<void> {
    const selectLocator = this.preferredDepartmentSelect;
    await selectLocator.waitFor({ state: 'visible', timeout: 15000 });

    const requestedName = name.trim().replace(/\s+/g, ' ').toLowerCase();
    const matchingOption = await selectLocator.locator('option')
      .evaluateAll((options, normalizedRequestedName) => {
        const option = options.find(candidate => {
          const element = candidate as HTMLOptionElement;
          const label = (element.label || element.textContent || '')
            .trim()
            .replace(/\s+/g, ' ')
            .toLowerCase();
          return label === normalizedRequestedName;
        }) as HTMLOptionElement | undefined;

        return option
          ? {
            label: (option.label || option.textContent || '').trim(),
            value: option.value
          }
          : null;
      }, requestedName);

    if (!matchingOption) {
      throw new Error(
        `Preferred Department option "${name}" was not found in the native select.`
      );
    }

    await selectLocator.selectOption(matchingOption.value);
    const selectedDepartment = await this.getSelectedDepartment();
    if (selectedDepartment !== matchingOption.label) {
      throw new Error(
        `Preferred Department selection mismatch: expected "${matchingOption.label}", received "${selectedDepartment}".`
      );
    }

    console.log(`Selected preferred department: ${selectedDepartment}`);
  }
  async expandHeightAndWeight(): Promise<void> {
  await this.heightAndWeightHeading.click();
}

async expandAgeGroup(): Promise<void> {
  await this.ageGroupHeading.click();
}

async openHeightWeightPopup(): Promise<void> {
  await this.expandHeightAndWeight();

  if (await this.surveyAddButton.isVisible()) {
    await this.surveyAddButton.click();
  } else {
    await this.surveyEditButton.click();
  }

  await this.heightWeightModal.waitFor({
    state: 'visible'
  });
}

async openAgeGroupPopup(): Promise<void> {
  await this.expandAgeGroup();

  if (await this.surveyAddButton.isVisible()) {
    await this.surveyAddButton.click();
  } else {
    await this.surveyEditButton.click();
  }

  await this.ageGroupModal.waitFor({
    state: 'visible'
  });
}

async openWomenPreferencePopup(): Promise<void> {
  await this.womenTab.click();

  await this.surveyAddButton.click();

  await this.fitAttributesModal.waitFor({
    state: 'visible'
  });
}

async openMenPreferencePopup(): Promise<void> {
  await this.menTab.click();

  await this.surveyAddButton.click();

  await this.fitAttributesModal.waitFor({
    state: 'visible'
  });
}

async getVisibleAgeGroupOptions(): Promise<string[]> {
  return (
    await this.page.locator('[role="radio"]').allInnerTexts()
  )
    .map(text => text.trim())
    .filter(Boolean);
}
}
