import { useMemo } from "react";
import { usePostOnboardingHubState } from "@ledgerhq/live-common/postOnboarding/hooks/index";
import {
  computeFinishOnboardingState,
  FinishOnboardingState,
} from "@ledgerhq/live-common/postOnboarding/utils/computeFinishOnboardingState";
import { useSelector } from "LLD/hooks/redux";
import { trustchainSelector } from "@ledgerhq/ledger-key-ring-protocol/store";
import { accountsSelector } from "~/renderer/reducers/accounts";

export const useFinishOnboardingState = (): FinishOnboardingState => {
  const { actionsState, deviceModelId } = usePostOnboardingHubState();
  const isLedgerSyncActive = Boolean(useSelector(trustchainSelector)?.rootId);
  const accounts = useSelector(accountsSelector);

  return useMemo(
    () =>
      computeFinishOnboardingState({
        actionsState,
        isLedgerSyncActive,
        accounts,
        deviceModelId,
      }),
    [accounts, actionsState, deviceModelId, isLedgerSyncActive],
  );
};
