import { getCryptoCurrencyById } from "@ledgerhq/cryptoassets";
import { getCryptoAssetsStore, setCryptoAssetsStore } from "@ledgerhq/cryptoassets/state";
import type { CryptoCurrency, TokenCurrency } from "@ledgerhq/types-cryptoassets";
import type { CryptoAssetsStore } from "@ledgerhq/types-live";
import {
  getAssetFromToken as getAssetFromTokenByNetwork,
  getTokenFromAsset as getTokenFromAssetByNetwork,
} from "../token";
import {
  getAssetFromToken as getEvmAssetFromToken,
  getTokenFromAsset as getEvmTokenFromAsset,
} from "../token/evm";
import {
  getAssetFromToken as getStellarAssetFromToken,
  getTokenFromAsset as getStellarTokenFromAsset,
} from "../token/stellar";

beforeAll(() => {
  const mockStore: CryptoAssetsStore = {
    findTokenById: async (id: string) => {
      if (id === "stellar/asset/USDC:GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN") {
        return {
          type: "TokenCurrency",
          id: "stellar/asset/USDC:GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
          contractAddress: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
          parentCurrency: getCryptoCurrencyById("stellar"),
          tokenType: "stellar",
          name: "USDC",
          ticker: "USDC",
          delisted: false,
          disableCountervalue: false,
          units: [{ name: "USDC", code: "USDC", magnitude: 7 }],
        } as TokenCurrency;
      }
      return undefined;
    },
    findTokenByAddressInCurrency: async (address: string, currencyId: string) => {
      const normalizedAddress = address.toLowerCase();
      if (
        normalizedAddress === "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" &&
        currencyId === "ethereum"
      ) {
        return {
          type: "TokenCurrency",
          id: "ethereum/erc20/usd__coin",
          contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
          parentCurrency: getCryptoCurrencyById("ethereum"),
          tokenType: "erc20",
          name: "USD Coin",
          ticker: "USDC",
          delisted: false,
          disableCountervalue: false,
          units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
        } as TokenCurrency;
      }
      if (
        normalizedAddress === "0x29219dd400f2bf60e5a23d13be72b486d4038894" &&
        currencyId === "sonic"
      ) {
        return {
          type: "TokenCurrency",
          id: "sonic/erc20/bridged_usdc_sonic_labs_0x29219dd400f2bf60e5a23d13be72b486d4038894",
          contractAddress: "0x29219dd400f2Bf60E5a23d13Be72B486D4038894",
          parentCurrency: getCryptoCurrencyById("sonic"),
          tokenType: "erc20",
          name: "Bridged USDC (Sonic Labs)",
          ticker: "USDC",
          delisted: false,
          disableCountervalue: false,
          units: [{ name: "Bridged USDC (Sonic Labs)", code: "USDC", magnitude: 6 }],
        } as TokenCurrency;
      }
      return undefined;
    },
    getTokensSyncHash: async () => "",
  };

  setCryptoAssetsStore(mockStore);
});

describe("generic-alpaca token utils", () => {
  describe("evm token helpers", () => {
    it("computes the token of a known asset", async () => {
      await expect(
        getEvmTokenFromAsset({ id: "ethereum" } as CryptoCurrency, {
          type: "erc20",
          assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
        }),
      ).resolves.toMatchObject({
        id: "ethereum/erc20/usd__coin",
        contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
        name: "USD Coin",
      });

      await expect(
        getEvmTokenFromAsset({ id: "sonic" } as CryptoCurrency, {
          type: "erc20",
          assetReference: "0x29219dd400f2bf60e5a23d13be72b486d4038894",
        }),
      ).resolves.toMatchObject({
        id: "sonic/erc20/bridged_usdc_sonic_labs_0x29219dd400f2bf60e5a23d13be72b486d4038894",
        contractAddress: "0x29219dd400f2Bf60E5a23d13Be72B486D4038894",
        name: "Bridged USDC (Sonic Labs)",
      });
    });

    it("does not compute the token of an unknown asset", async () => {
      const mockStore = getCryptoAssetsStore();
      const findTokenByAddressInCurrency = jest.spyOn(mockStore, "findTokenByAddressInCurrency");

      await expect(
        getEvmTokenFromAsset({ id: "ethereum" } as CryptoCurrency, {
          type: "token",
          assetReference: "unknown-reference",
        }),
      ).resolves.toBeUndefined();

      expect(findTokenByAddressInCurrency).toHaveBeenCalledWith("unknown-reference", "ethereum");
    });

    it("computes the asset of an EVM token", () => {
      expect(
        getEvmAssetFromToken(
          { id: "ethereum" } as CryptoCurrency,
          {
            parentCurrency: { id: "ethereum" },
            tokenType: "erc20",
            contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            name: "USD Coin",
            units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
          } as unknown as TokenCurrency,
          "owner",
        ),
      ).toEqual({
        assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
        assetOwner: "owner",
        name: "USD Coin",
        type: "erc20",
        unit: {
          code: "USDC",
          magnitude: 6,
          name: "USD Coin",
        },
      });
    });

    it("normalizes checksum when computing an EVM asset", () => {
      expect(
        getEvmAssetFromToken(
          { id: "flare" } as CryptoCurrency,
          {
            parentCurrency: { id: "flare" },
            tokenType: "erc20",
            contractAddress: "0xad552a648c74d49e10027ab8a618a3ad4901c5be",
            name: "FXRP",
            units: [{ name: "FXRP", code: "FXRP", magnitude: 6 }],
          } as unknown as TokenCurrency,
          "owner",
        ),
      ).toEqual({
        assetReference: "0xAd552A648C74D49E10027AB8a618A3ad4901c5bE",
        assetOwner: "owner",
        name: "FXRP",
        type: "erc20",
        unit: {
          code: "FXRP",
          magnitude: 6,
          name: "FXRP",
        },
      });
    });

    it("throws if token parent currency does not match", () => {
      expect(() =>
        getEvmAssetFromToken(
          { id: "sonic" } as CryptoCurrency,
          {
            id: "usdc_on_ethereum",
            parentCurrency: { id: "ethereum" },
            tokenType: "erc20",
            contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            name: "USD Coin",
            units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
          } as unknown as TokenCurrency,
          "owner",
        ),
      ).toThrow("'usdc_on_ethereum' is not a valid token for 'sonic'");
    });
  });

  describe("stellar token helpers", () => {
    it("computes the token of a known asset", async () => {
      await expect(
        getStellarTokenFromAsset({
          type: "token",
          assetReference: "USDC",
          assetOwner: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
        }),
      ).resolves.toMatchObject({
        id: "stellar/asset/USDC:GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
        contractAddress: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
        name: "USDC",
      });
    });

    it("does not compute the token of an unknown asset", async () => {
      await expect(
        getStellarTokenFromAsset({
          type: "token",
          assetReference: "unknown-reference",
          assetOwner: "unknown-owner",
        }),
      ).resolves.toBeUndefined();
    });

    it("computes the asset of a stellar token", () => {
      expect(
        getStellarAssetFromToken({
          tokenType: "stellar",
          name: "USDC",
          contractAddress: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
          units: [{ name: "USDC", code: "usdc", magnitude: 7 }],
        } as unknown as TokenCurrency),
      ).toEqual({
        assetOwner: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
        assetReference: "USDC",
        name: "USDC",
        type: "stellar",
        unit: {
          code: "usdc",
          magnitude: 7,
          name: "USDC",
        },
      });
    });
  });

  describe("network dispatcher", () => {
    const ethereum = { id: "ethereum" } as CryptoCurrency;

    it("returns network-specific helpers when supported", async () => {
      expect(getTokenFromAssetByNetwork("unknown", ethereum)).toBeUndefined();
      expect(getAssetFromTokenByNetwork("unknown", ethereum)).toBeUndefined();

      const getEvmToken = getTokenFromAssetByNetwork("evm", ethereum);
      const getStellarToken = getTokenFromAssetByNetwork("stellar", ethereum);

      expect(getEvmToken).toBeInstanceOf(Function);
      expect(getStellarToken).toBeInstanceOf(Function);

      await expect(
        getEvmToken?.({
          type: "erc20",
          assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
        }),
      ).resolves.toMatchObject({ id: "ethereum/erc20/usd__coin" });
    });
  });
});
