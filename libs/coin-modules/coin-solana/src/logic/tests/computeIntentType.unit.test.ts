import { computeIntentType } from "../computeIntentType";

describe("computeIntentType", () => {
  it.each([
    [{ mode: "send" }, "send"],
    [{}, "send"],
    [{ mode: undefined }, "send"],
    [{ mode: "stake" }, "stake.createAccount"],
    [{ mode: "delegate" }, "stake.delegate"],
    [{ mode: "undelegate" }, "stake.undelegate"],
    [{ mode: "unstake" }, "stake.withdraw"],
  ])("should map %o to %s", (transaction, expected) => {
    expect(computeIntentType(transaction)).toBe(expected);
  });

  it("should throw for an unsupported mode", () => {
    expect(() => computeIntentType({ mode: "swap" })).toThrow(
      "Unsupported Solana transaction mode: swap",
    );
  });
});
