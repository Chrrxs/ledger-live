import { DeviceModelId } from "@ledgerhq/types-devices";
import { PostOnboardingAction, PostOnboardingActionState } from "@ledgerhq/types-live";

export type FinishOnboardingActionState = PostOnboardingAction & PostOnboardingActionState;

type CompletionStateArgs = Parameters<
  NonNullable<PostOnboardingAction["getIsAlreadyCompletedByState"]>
>[0];

export type FinishOnboardingState = {
  readonly actionsState: FinishOnboardingActionState[];
  readonly completedCount: number;
  readonly totalCount: number;
  readonly allCompleted: boolean;
  readonly deviceModelId: DeviceModelId | null;
};

type ComputeFinishOnboardingStateArgs = {
  readonly actionsState: FinishOnboardingActionState[];
  readonly isLedgerSyncActive: CompletionStateArgs["isLedgerSyncActive"];
  readonly accounts: CompletionStateArgs["accounts"];
  readonly deviceModelId: DeviceModelId | null;
};

export const computeFinishOnboardingState = ({
  actionsState,
  isLedgerSyncActive,
  accounts,
  deviceModelId,
}: ComputeFinishOnboardingStateArgs): FinishOnboardingState => {
  const actionsStateWithDerivedCompletion = actionsState.map(action => {
    const isAlreadyCompleted = action.getIsAlreadyCompletedByState?.({
      isLedgerSyncActive,
      accounts,
    });

    return {
      ...action,
      completed: action.completed || !!isAlreadyCompleted,
    };
  });

  const totalCount = actionsStateWithDerivedCompletion.length + 1;
  const completedActionsCount = actionsStateWithDerivedCompletion.filter(
    action => action.completed,
  ).length;
  const completedCount = completedActionsCount + 1;

  return {
    actionsState: actionsStateWithDerivedCompletion,
    completedCount,
    totalCount,
    allCompleted: completedCount === totalCount,
    deviceModelId,
  };
};
