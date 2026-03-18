/**
 * Solana-specific intent type mapping for the generic-alpaca bridge.
 *
 * Returns granular staking types (e.g. "stake.createAccount") so that the
 * generic `transactionToIntent` does NOT trigger its built-in staking short-circuit
 * (which forces amount=0 and useAllAmount=true). This lets Solana preserve the
 * user-specified amount for operations like "create stake account with 1 SOL".
 */
export function computeIntentType(transaction: Record<string, unknown>): string {
  const mode = transaction.mode as string | undefined;

  switch (mode) {
    case "send":
    case undefined:
      return "send";
    case "stake":
      return "stake.createAccount";
    case "delegate":
      return "stake.delegate";
    case "undelegate":
      return "stake.undelegate";
    case "unstake":
      return "stake.withdraw";
    default:
      throw new Error(`Unsupported Solana transaction mode: ${mode}`);
  }
}
