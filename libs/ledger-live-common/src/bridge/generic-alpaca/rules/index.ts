import type { ChainSpecificRules } from "../types";
import { getChainSpecificRules as getStellarChainSpecificRules } from "../coins/stellar/stellarRules";

export function getChainSpecificRules(network: string): ChainSpecificRules | undefined {
  switch (network) {
    case "stellar":
      return getStellarChainSpecificRules();
    default:
      return undefined;
  }
}
