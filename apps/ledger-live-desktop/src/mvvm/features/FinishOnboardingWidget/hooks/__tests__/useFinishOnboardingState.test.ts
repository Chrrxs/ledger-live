/**
 * @jest-environment jsdom
 */
import { DeviceModelId } from "@ledgerhq/devices";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import { renderHook } from "@testing-library/react";
import { usePostOnboardingHubState } from "@ledgerhq/live-common/postOnboarding/hooks/index";
import { useSelector } from "LLD/hooks/redux";
import { trustchainSelector } from "@ledgerhq/ledger-key-ring-protocol/store";
import { accountsSelector } from "~/renderer/reducers/accounts";
import { useFinishOnboardingState } from "../useFinishOnboardingState";

jest.mock("@ledgerhq/live-common/postOnboarding/hooks/index", () => ({
  usePostOnboardingHubState: jest.fn(),
}));
jest.mock("LLD/hooks/redux", () => ({
  useSelector: jest.fn(),
}));
jest.mock("@ledgerhq/ledger-key-ring-protocol/store", () => ({
  trustchainSelector: jest.fn(),
}));
jest.mock("~/renderer/reducers/accounts", () => ({
  accountsSelector: jest.fn(),
}));

const mockedUsePostOnboardingHubState = jest.mocked(usePostOnboardingHubState);
const mockedUseSelector = jest.mocked(useSelector);
const mockedTrustchainSelector = jest.mocked(trustchainSelector);
const mockedAccountsSelector = jest.mocked(accountsSelector);

const createAction = (
  id: PostOnboardingActionId,
  overrides: Record<string, unknown> = {},
) => ({
  id,
  Icon: () => null,
  title: `${id}.title`,
  titleCompleted: `${id}.titleCompleted`,
  completed: false,
  ...overrides,
});

describe("useFinishOnboardingState", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseSelector.mockImplementation(selector => selector({}));
    mockedTrustchainSelector.mockReturnValue({ rootId: undefined } as never);
    mockedAccountsSelector.mockReturnValue([] as never);
  });

  it("returns correct progress for redux-completed actions", () => {
    mockedUsePostOnboardingHubState.mockReturnValue({
      actionsState: [
        createAction(PostOnboardingActionId.assetsTransfer, { completed: true }),
        createAction(PostOnboardingActionId.buyCrypto, { completed: false }),
      ],
      deviceModelId: DeviceModelId.stax,
      lastActionCompleted: null,
      postOnboardingInProgress: true,
    });

    const { result } = renderHook(() => useFinishOnboardingState());

    expect(result.current.completedCount).toBe(2);
    expect(result.current.totalCount).toBe(3);
    expect(result.current.allCompleted).toBe(false);
  });

  it("derives completion from accounts state", () => {
    mockedAccountsSelector.mockReturnValue([{ id: "acc_1" }] as never);
    mockedUsePostOnboardingHubState.mockReturnValue({
      actionsState: [
        createAction(PostOnboardingActionId.assetsTransfer, {
          completed: false,
          getIsAlreadyCompletedByState: args => !!args.accounts?.length,
        }),
      ],
      deviceModelId: DeviceModelId.apex,
      lastActionCompleted: null,
      postOnboardingInProgress: true,
    });

    const { result } = renderHook(() => useFinishOnboardingState());

    expect(result.current.actionsState[0].completed).toBe(true);
    expect(result.current.allCompleted).toBe(true);
  });

  it("derives completion from Ledger Sync state", () => {
    mockedTrustchainSelector.mockReturnValue({ rootId: "root-id" } as never);
    mockedUsePostOnboardingHubState.mockReturnValue({
      actionsState: [
        createAction(PostOnboardingActionId.syncAccounts, {
          completed: false,
          getIsAlreadyCompletedByState: args => !!args.isLedgerSyncActive,
        }),
      ],
      deviceModelId: DeviceModelId.europa,
      lastActionCompleted: null,
      postOnboardingInProgress: true,
    });

    const { result } = renderHook(() => useFinishOnboardingState());

    expect(result.current.actionsState[0].completed).toBe(true);
    expect(result.current.completedCount).toBe(2);
    expect(result.current.totalCount).toBe(2);
  });
});
