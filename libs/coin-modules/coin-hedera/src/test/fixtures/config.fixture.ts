import type { HederaCoinConfig } from "../../config";

export const getMockedConfig = (): HederaCoinConfig => {
  return {
    status: { type: "active" },
    useHgraphForErc20: false,
    networkType: "mainnet",
    apiUrls: {
      hgraph: "https://mainnet.hgraph.hashio.io/graphql",
      mirrorNode: "https://mainnet.mirrornode.hedera.com/api/v1",
    },
  };
};
