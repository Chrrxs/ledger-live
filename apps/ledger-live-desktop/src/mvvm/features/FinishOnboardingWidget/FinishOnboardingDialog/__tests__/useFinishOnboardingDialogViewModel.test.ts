/**
 * @jest-environment jsdom
 */
import { DeviceModelId } from "@ledgerhq/devices";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import { hidePostOnboardingWalletEntryPoint } from "@ledgerhq/live-common/postOnboarding/actions";
import { renderHook } from "tests/testSetup";
import { useDispatch } from "LLD/hooks/redux";
import { useNavigate } from "react-router";
import useFeature from "@ledgerhq/live-common/featureFlags/useFeature";
import useLedgerSyncEntryPointViewModel from "LLD/features/LedgerSyncEntryPoints/useLedgerSyncEntryPointViewModel";
import { track } from "~/renderer/analytics/segment";
import { useFinishOnboardingState } from "../../hooks/useFinishOnboardingState";
import { useFinishOnboardingDialogViewModel } from "../useFinishOnboardingDialogViewModel";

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
jest.mock("~/renderer/analytics/segment", () => ({
  track: jest.fn(),
  setAnalyticsFeatureFlagMethod: jest.fn(),
}));
jest.mock("../../hooks/useFinishOnboardingState", () => ({
  useFinishOnboardingState: jest.fn(),
}));

const mockedUseDispatch = jest.mocked(useDispatch);
const mockedUseNavigate = jest.mocked(useNavigate);
const mockedUseFeature = jest.mocked(useFeature);
const mockedUseLedgerSyncEntryPointViewModel = jest.mocked(useLedgerSyncEntryPointViewModel);
const mockedTrack = jest.mocked(track);
const mockedUseFinishOnboardingState = jest.mocked(useFinishOnboardingState);

describe("useFinishOnboardingDialogViewModel", () => {
  const dispatch = jest.fn();
  const navigate = jest.fn();
  const openActivationDrawer = jest.fn();
  const onOpenChange = jest.fn();
  const startAction = jest.fn();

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
          buttonLabelForAnalyticsEvent: "buy_crypto",
          startAction,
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

  it("returns translated labels and ordered task rows", () => {
    const { result } = renderHook(() =>
      useFinishOnboardingDialogViewModel({
        open: true,
        onOpenChange,
      }),
    );

    expect(result.current.title).toBe("postOnboarding.dialog.title");
    expect(result.current.subtitle).toBe("postOnboarding.dialog.subtitle");
    expect(result.current.skipLabel).toBe("postOnboarding.dialog.skipForNow");
    expect(result.current.doneLabel).toBe("postOnboarding.dialog.gotIt");
    expect(result.current.taskRows[0].id).toBe(PostOnboardingActionId.deviceOnboarded);
    expect(result.current.taskRows[1].id).toBe(PostOnboardingActionId.buyCrypto);
  });

  it("calls onOpenChange(false) when onSkip is triggered", () => {
    const { result } = renderHook(() =>
      useFinishOnboardingDialogViewModel({
        open: true,
        onOpenChange,
      }),
    );

    result.current.onSkip();

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("dispatches hide action and closes onDone", () => {
    const { result } = renderHook(() =>
      useFinishOnboardingDialogViewModel({
        open: true,
        onOpenChange,
      }),
    );

    result.current.onDone();

    expect(dispatch).toHaveBeenCalledWith(hidePostOnboardingWalletEntryPoint());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("does not expose onStartAction for completed rows and triggers action for incomplete rows", () => {
    const { result } = renderHook(() =>
      useFinishOnboardingDialogViewModel({
        open: true,
        onOpenChange,
      }),
    );

    const buyCryptoRow = result.current.taskRows.find(
      row => row.id === PostOnboardingActionId.buyCrypto,
    );
    const assetsTransferRow = result.current.taskRows.find(
      row => row.id === PostOnboardingActionId.assetsTransfer,
    );

    expect(assetsTransferRow?.onStartAction).toBeUndefined();
    expect(buyCryptoRow?.onStartAction).toBeDefined();

    buyCryptoRow?.onStartAction?.();

    expect(startAction).toHaveBeenCalledTimes(1);
    expect(mockedTrack).toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalled();
  });
});
