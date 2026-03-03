import { getCryptoCurrencyById } from "@ledgerhq/cryptoassets";
import { firstValueFrom, Observable } from "rxjs";
import BigNumber from "bignumber.js";
import { findFamilyConfigById, zcashSyncShielded } from "./familyConfig";
import { createFixtureAccount } from "./fixtures/common.fixtures";

describe("findFamilyConfigById", () => {
  test("selects Bitcoin family config settings without optional sync method", () => {
    const familyConfig = findFamilyConfigById("bitcoin");

    expect(familyConfig).toBe(undefined);
  });

  test("selects ZCash family config settings with optional sync method", () => {
    const currency = getCryptoCurrencyById("zcash");
    const familyConfig = findFamilyConfigById("zcash");

    expect(familyConfig).toMatchObject({
      sync: expect.anything(),
    });

    expect(familyConfig?.sync).toBeInstanceOf(Function);

    if (familyConfig?.sync) {
      const obs = familyConfig.sync(
        {
          currency,
          address: "",
          index: 0,
          derivationPath: "",
          derivationMode: "",
          initialAccount: {
            ...createFixtureAccount(),
            privateInfo: {
              ufvk: "uview123...",
              saplingBalance: new BigNumber(0),
              orchardBalance: new BigNumber(0),
              syncState: "complete",
              lastSyncTimestamp: null,
              lastBlockProcessed: null,
              transactions: [],
            },
          },
        },
        {
          paginationConfig: {
            operationsPerAccountId: {},
            operations: 0,
          },
        },
      );

      expect(obs).toBeInstanceOf(Observable);
    }

    expect.assertions(3);
  });
});

describe("zcashSyncShielded", () => {
  test("throws an error when ufvk is missing", async () => {
    const currency = getCryptoCurrencyById("zcash");
    const obs = zcashSyncShielded(
      {
        currency,
        address: "",
        index: 0,
        derivationPath: "",
        derivationMode: "",
      },
      {
        paginationConfig: {
          operationsPerAccountId: {},
          operations: 0,
        },
      },
    );

    expect(obs).toBeInstanceOf(Observable);

    await expect(firstValueFrom(obs)).rejects.toThrow(
      "Missing unified full viewing key (ufvk) for ZCash shielded sync",
    );
  });
});
