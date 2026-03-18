import { StellarBurnAddressError } from "@ledgerhq/coin-stellar/types";
import { STELLAR_BURN_ADDRESS } from "@ledgerhq/coin-stellar/logic";
import type { ChainSpecificRules } from "../../types";

export function getChainSpecificRules(): ChainSpecificRules {
  return {
    getAccountShape: (address: string) => {
      // NOTE: https://github.com/LedgerHQ/ledger-live/pull/2058
      if (address === STELLAR_BURN_ADDRESS) {
        throw new StellarBurnAddressError();
      }
    },
    getTransactionStatus: {
      throwIfPendingOperation: true,
    },
  };
}
