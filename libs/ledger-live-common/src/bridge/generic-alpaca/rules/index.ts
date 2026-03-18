import type { ChainSpecificRules } from "../types";
import { getChainSpecificRules as getStellarChainSpecificRules } from "./stellar";

export function getChainSpecificRules(network: string): ChainSpecificRules | undefined {
  switch (network) {
    case "stellar":
      return getStellarChainSpecificRules();
    default:
      return undefined;
  }
}
