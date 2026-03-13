import { apiClient } from "../network/api";
import type { AleoAccount } from "../types";
import { deserializeTransaction } from "./utils";

export async function broadcast({
  account,
  signedTx,
}: {
  account: AleoAccount;
  signedTx: string;
}): Promise<string> {
  // get authorization and feeAuthorization from signed transaction
  const { authorization, feeAuthorization } = deserializeTransaction<{
    authorization: Record<string, unknown>;
    feeAuthorization?: Record<string, unknown>;
  }>(signedTx);

  const res = await apiClient.submitDelegatedProvingRequest({
    currency: account.currency,
    authorization,
    ...(feeAuthorization && { feeAuthorization }),
    broadcast: true,
  });

  return res.transaction.id;
}
