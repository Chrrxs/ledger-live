import { expect } from "@playwright/test";
import { Fee } from "@ledgerhq/live-common/e2e/enum/Fee";
import { step } from "tests/misc/reporters/step";
import { Modal } from "tests/component/modal.component";

export class NewSendModal extends Modal {
  readonly dialog = this.page.getByRole("dialog");

  readonly recipientInput = this.dialog.getByTestId("send-recipient-input");
  readonly visibleSendToButton = this.dialog
    .locator('[data-testid="send-matched-address-button"]:visible')
    .first();
  readonly memoInput = this.dialog.getByTestId("send-memo-input");
  readonly skipMemoLink = this.dialog.getByTestId("send-skip-memo-link");
  readonly amountInput = this.dialog.getByTestId("send-amount-input");
  readonly feesMenuTrigger = this.dialog.getByTestId("send-network-fees-menu-trigger");
  readonly reviewButton = this.dialog.getByTestId("send-review-button");
  readonly toggleInputModeButton = this.dialog.getByTestId("send-toggle-input-mode-button");
  readonly amountSecondaryValue = this.dialog.getByTestId("send-amount-secondary-value");
  readonly confirmationStatusContent = this.dialog.locator(
    '[data-testid="send-confirmation-success-content"], [data-testid="send-confirmation-error-content"], [data-testid="send-confirmation-info-content"]',
  );
  readonly successConfirmationTitle = this.dialog.getByTestId("send-confirmation-success-title");
  readonly deviceActionLoader = this.page.getByTestId("device-action-loader");
  readonly signaturePrompt = this.page.getByTestId("send-signature-prompt");

  private async isCryptoInputMode() {
    const secondaryValue = (await this.amountSecondaryValue.textContent())?.trim() ?? "";
    return /[$€£¥₩₹]|\b(?:USD|EUR|GBP|JPY|CHF|CAD|AUD)\b/.test(secondaryValue);
  }

  @step("Wait for send flow dialog to open")
  async waitForDialog() {
    await this.dialog.waitFor({ state: "visible" });
  }

  @step("Type address in search input: $0")
  async typeAddress(address: string) {
    await this.recipientInput.clear();
    await this.recipientInput.fill(address);
  }

  @step("Select address from list")
  async clickOnSendToButton() {
    await this.visibleSendToButton.scrollIntoViewIfNeeded();
    await this.visibleSendToButton.click();
  }

  @step("Skip memo")
  async skipMemo(confirm: boolean = true) {
    await this.skipMemoLink.click();
    if (confirm) {
      await this.page.getByTestId("send-skip-memo-confirm-button").click();
    }
  }

  @step("Type memo")
  async typeMemo(memo: string) {
    await this.memoInput.fill(memo);
  }

  @step("Fill crypto amount: $0 (switches to crypto mode first)")
  async fillCryptoAmount(amount: string) {
    const isCryptoMode = await this.isCryptoInputMode();
    if (!isCryptoMode) {
      await this.toggleInputModeButton.click();
      await expect.poll(() => this.isCryptoInputMode()).toBe(true);
    }
    await this.amountInput.clear();
    await this.amountInput.fill(amount);
  }

  @step("Click review to proceed to signature")
  async clickReview() {
    await expect(this.reviewButton).toBeEnabled({ timeout: 60000 });
    await this.reviewButton.click();
  }

  @step("Open fees menu")
  async openFeesMenu() {
    await this.feesMenuTrigger.click();
  }

  @step("Select fee preset: $0")
  async selectFeePreset(preset: Fee) {
    await this.openFeesMenu();

    const item = this.page.getByTestId(`send-fees-preset-${preset.toLowerCase()}`);
    await item.click();
    await item.waitFor({ state: "hidden" });
  }

  @step("Wait for signature screen and device action loader")
  async waitForSignature() {
    await this.deviceActionLoader
      .or(this.signaturePrompt)
      .waitFor({ state: "visible", timeout: 120000 });
  }

  @step("Wait for terminal confirmation screen")
  async waitForConfirmation() {
    await this.confirmationStatusContent.waitFor({ state: "visible" });
  }

  @step("Wait for success confirmation screen")
  async waitForSuccessConfirmation() {
    await this.waitForConfirmation();
    await expect(this.successConfirmationTitle).toBeVisible();
  }
}
