import React, { useMemo, useState } from "react";
import { Trans } from "react-i18next";
import Box from "~/renderer/components/Box";
import Label from "~/renderer/components/Label";
import { CeloFamily } from "./types";
import SelectAccount from "~/renderer/components/SelectAccount";
import { Account, AccountLike, type TokenAccount } from "@ledgerhq/types-live";
import { findSubAccountById, isTokenAccount } from "@ledgerhq/ledger-wallet-framework/account";
import { FEE_CURRENCY_OPTIONS } from "@ledgerhq/live-common/families/celo/logic";

const Root: NonNullable<CeloFamily["sendRecipientFields"]>["component"] = ({
  transaction,
  onChange,
  account,
}) => {
  const [feeAccount, setFeeAccount] = useState<AccountLike | null | undefined>(
    findSubAccountById(account, transaction.feeCurrencyAccountId ?? ""),
  );

  const accountFilter = useMemo(
    () => (acc: Account) => {
      return (
        acc.currency.family.toUpperCase() === "CELO" && acc.freshAddress === account.freshAddress
      );
    },
    [],
  );

  const onChangeAccount = useMemo(() => {
    return (feeAccount: AccountLike | null | undefined) => {
      if (!feeAccount) {
        return;
      }
      setFeeAccount(feeAccount);

      // Check if it's a token account and get contract address
      let contractAddress: string | null = null;
      let feeCurrencyAccount: TokenAccount | null = null;

      if (isTokenAccount(feeAccount)) {
        contractAddress = feeAccount.token.contractAddress;
        feeCurrencyAccount = feeAccount;
      }

      // Find matching option by contract address
      const matchedOption = FEE_CURRENCY_OPTIONS.find(
        option => option.contractAddress === contractAddress,
      );

      // Use adapterAddress if present, otherwise use contractAddress
      const feeCurrency =
        ((matchedOption?.adapterAddress || matchedOption?.contractAddress) as "0x${string}") ||
        null;
      const feeCurrencyUnwrapped = (matchedOption?.contractAddress as "0x${string}") || null;

      onChange({
        ...transaction,
        feeCurrency,
        feeCurrencyUnwrapped,
        feeCurrencyAccountId: feeCurrencyAccount?.id,
      });
    };
  }, [onChange, transaction]);

  return (
    <Box flow={1}>
      <Box flow={1}>
        <Label>
          <Trans i18nKey="send.steps.amount.feeCurrency" />
        </Label>
        <SelectAccount
          id="account-debit-placeholder"
          withSubAccounts
          enforceHideEmptySubAccounts
          onChange={onChangeAccount}
          value={feeAccount}
          filter={accountFilter}
        />
      </Box>
    </Box>
  );
};

export default {
  component: Root,
  // Transaction is used here to prevent user to forward
  // if fee currency selection is incomplete
  fields: ["feeCurrency", "transaction"],
};
