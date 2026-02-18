import React from "react";
import { DeviceModelId } from "@ledgerhq/devices";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import { render, screen } from "tests/testSetup";
import { useDispatch } from "LLD/hooks/redux";
import { useNavigate } from "react-router";
import useFeature from "@ledgerhq/live-common/featureFlags/useFeature";
import useLedgerSyncEntryPointViewModel from "LLD/features/LedgerSyncEntryPoints/useLedgerSyncEntryPointViewModel";
import { useFinishOnboardingState } from "../hooks/useFinishOnboardingState";
import { FinishOnboardingDialog } from "..";

jest.mock("react-i18next", () => ({
  ...jest.requireActual("react-i18next"),
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.productName ? `${key}:${String(options.productName)}` : key,
  }),
}));
jest.mock("LLD/hooks/redux", () => ({
  ...jest.requireActual("LLD/hooks/redux"),
  useDispatch: jest.fn(),
}));
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: jest.fn(),
}));
jest.mock("@ledgerhq/live-common/featureFlags/useFeature", () => jest.fn());
jest.mock("LLD/features/LedgerSyncEntryPoints/useLedgerSyncEntryPointViewModel", () => jest.fn());
jest.mock("../hooks/useFinishOnboardingState", () => ({
  useFinishOnboardingState: jest.fn(),
}));

const mockedUseDispatch = jest.mocked(useDispatch);
const mockedUseNavigate = jest.mocked(useNavigate);
const mockedUseFeature = jest.mocked(useFeature);
const mockedUseLedgerSyncEntryPointViewModel = jest.mocked(useLedgerSyncEntryPointViewModel);
const mockedUseFinishOnboardingState = jest.mocked(useFinishOnboardingState);

describe("FinishOnboardingDialog integration", () => {
  const dispatch = jest.fn();
  const navigate = jest.fn();
  const openActivationDrawer = jest.fn();
  const startBuyAction = jest.fn();
  const onOpenChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseDispatch.mockReturnValue(dispatch);
    mockedUseNavigate.mockReturnValue(navigate);
    mockedUseFeature.mockReturnValue({ params: { protectId: "protect-test" } } as never);
    mockedUseLedgerSyncEntryPointViewModel.mockReturnValue({
      openDrawer: openActivationDrawer,
    } as never);
    mockedUseFinishOnboardingState.mockReturnValue({
      actionsState: [
        {
          id: PostOnboardingActionId.buyCrypto,
          Icon: () => null,
          title: "postOnboarding.actions.buyCrypto.title",
          titleCompleted: "postOnboarding.actions.buyCrypto.titleCompleted",
          completed: false,
          shouldCompleteOnStart: true,
          startAction: startBuyAction,
        },
        {
          id: PostOnboardingActionId.assetsTransfer,
          Icon: () => null,
          title: "postOnboarding.actions.assetsTransfer.title",
          titleCompleted: "postOnboarding.actions.assetsTransfer.titleCompleted",
          completed: true,
        },
      ],
      completedCount: 2,
      totalCount: 3,
      allCompleted: false,
      deviceModelId: DeviceModelId.stax,
    });
  });

  it("renders the dialog with progress and task rows", () => {
    render(<FinishOnboardingDialog open onOpenChange={onOpenChange} />);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("2/3")).toBeInTheDocument();
    expect(screen.getByTestId("finish-onboarding-task-row-deviceOnboarded")).toBeInTheDocument();
    expect(screen.getByTestId("finish-onboarding-task-row-buyCrypto")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "postOnboarding.dialog.skipForNow" }),
    ).toBeInTheDocument();
  });

  it("closes when skip is clicked", async () => {
    const { user } = render(<FinishOnboardingDialog open onOpenChange={onOpenChange} />);

    await user.click(screen.getByRole("button", { name: "postOnboarding.dialog.skipForNow" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("starts the selected task action when a row is clicked", async () => {
    const { user } = render(<FinishOnboardingDialog open onOpenChange={onOpenChange} />);

    await user.click(screen.getByTestId("finish-onboarding-task-row-buyCrypto"));

    expect(startBuyAction).toHaveBeenCalledTimes(1);
  });

  it("shows done button when all actions are completed", () => {
    mockedUseFinishOnboardingState.mockReturnValue({
      actionsState: [],
      completedCount: 1,
      totalCount: 1,
      allCompleted: true,
      deviceModelId: DeviceModelId.stax,
    });

    render(<FinishOnboardingDialog open onOpenChange={onOpenChange} />);

    expect(screen.getByRole("button", { name: "postOnboarding.dialog.gotIt" })).toBeInTheDocument();
  });
});
