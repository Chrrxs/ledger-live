import buildCoinConfig, { type CurrencyConfig } from "@ledgerhq/coin-framework/config";

export interface HederaConfig {
  useHgraphForErc20: boolean;
  networkType: "mainnet" | "testnet";
  apiUrls: {
    mirrorNode: string;
    hgraph: string;
  };
}

export type HederaCoinConfig = CurrencyConfig & HederaConfig;

const coinConfig = buildCoinConfig<HederaCoinConfig>();

export default coinConfig;
