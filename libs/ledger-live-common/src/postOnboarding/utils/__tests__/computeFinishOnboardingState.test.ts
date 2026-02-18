import { DeviceModelId } from "@ledgerhq/types-devices";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import {
  computeFinishOnboardingState,
  FinishOnboardingActionState,
} from "../computeFinishOnboardingState";

const makeAction = (
  id: PostOnboardingActionId,
  overrides: Partial<FinishOnboardingActionState> = {},
): FinishOnboardingActionState => ({
  id,
  Icon: () => null,
  title: `${id}.title`,
  titleCompleted: `${id}.titleCompleted`,
  completed: false,
  ...overrides,
});

describe("computeFinishOnboardingState", () => {
  it("returns the default completed step when there are no actions", () => {
    const result = computeFinishOnboardingState({
      actionsState: [],
      isLedgerSyncActive: false,
      accounts: [],
      deviceModelId: DeviceModelId.stax,
    });

    expect(result.completedCount).toBe(1);
    expect(result.totalCount).toBe(1);
    expect(result.allCompleted).toBe(true);
    expect(result.actionsState).toEqual([]);
  });

  it("counts only redux-completed actions", () => {
    const result = computeFinishOnboardingState({
      actionsState: [
        makeAction(PostOnboardingActionId.assetsTransfer, { completed: true }),
        makeAction(PostOnboardingActionId.buyCrypto, { completed: false }),
      ],
      isLedgerSyncActive: false,
      accounts: [],
      deviceModelId: DeviceModelId.europa,
    });

    expect(result.completedCount).toBe(2);
    expect(result.totalCount).toBe(3);
    expect(result.allCompleted).toBe(false);
  });

  it("derives completion from getIsAlreadyCompletedByState", () => {
    const result = computeFinishOnboardingState({
      actionsState: [
        makeAction(PostOnboardingActionId.syncAccounts, {
          completed: false,
          getIsAlreadyCompletedByState: args => !!args.isLedgerSyncActive,
        }),
      ],
      isLedgerSyncActive: true,
      accounts: [],
      deviceModelId: DeviceModelId.apex,
    });

    expect(result.actionsState[0].completed).toBe(true);
    expect(result.completedCount).toBe(2);
    expect(result.totalCount).toBe(2);
    expect(result.allCompleted).toBe(true);
  });

  it("returns allCompleted false when at least one action remains incomplete", () => {
    const result = computeFinishOnboardingState({
      actionsState: [
        makeAction(PostOnboardingActionId.assetsTransfer, { completed: true }),
        makeAction(PostOnboardingActionId.buyCrypto, {
          completed: false,
          getIsAlreadyCompletedByState: () => false,
        }),
      ],
      isLedgerSyncActive: false,
      accounts: [],
      deviceModelId: DeviceModelId.stax,
    });

    expect(result.completedCount).toBe(2);
    expect(result.totalCount).toBe(3);
    expect(result.allCompleted).toBe(false);
  });
});
