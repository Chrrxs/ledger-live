import BigNumber from "bignumber.js";
import aleoConfig from "../config";
import { TRANSACTION_TYPE } from "../constants";
import { estimateFees } from "../logic";
import { calculateAmount, findBestRecordForFee, isPrivateTransaction } from "../logic/utils";
import { getMockedAccount } from "../__tests__/fixtures/account.fixture";
import { getMockedRecord } from "../__tests__/fixtures/api.fixture";
import { getMockedConfig } from "../__tests__/fixtures/config.fixture";
import type { AleoUnspentRecord, Transaction } from "../types";
import { prepareTransaction } from "./prepareTransaction";

jest.mock("@ledgerhq/ledger-wallet-framework/bridge/jsHelpers", () => ({
  updateTransaction: (transaction: Transaction, patch: Partial<Transaction>) => ({
    ...transaction,
    ...patch,
  }),
}));

jest.mock("../logic", () => ({
  estimateFees: jest.fn(),
}));
jest.mock("../logic/utils", () => ({
  calculateAmount: jest.fn(),
  findBestRecordForFee: jest.fn(),
  isPrivateTransaction: jest.fn(),
}));
jest.mock("../config");

const mockConfig = getMockedConfig("mainnet");
const mockAleoConfig = jest.mocked(aleoConfig);
const mockEstimateFees = jest.mocked(estimateFees);
const mockCalculateAmount = jest.mocked(calculateAmount);
const mockFindBestRecordForFee = jest.mocked(findBestRecordForFee);
const mockIsPrivateTransaction = jest.mocked(isPrivateTransaction);

describe("prepareTransaction", () => {
  const mockAccount = getMockedAccount({ balance: new BigNumber(1000000) });
  const mockFees = new BigNumber(5000);
  const mockAmount = new BigNumber(500000);
  const mockTransaction: Transaction = {
    family: "aleo",
    amount: new BigNumber(500000),
    useAllAmount: false,
    recipient: "aleo1recipient",
    fees: new BigNumber(0),
    mode: TRANSACTION_TYPE.TRANSFER_PUBLIC,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockAleoConfig.getCoinConfig.mockReturnValue(mockConfig);
    mockEstimateFees.mockReturnValue({ value: BigInt(mockFees.toString()) });
    mockCalculateAmount.mockReturnValue({
      amount: mockAmount,
      totalSpent: mockAmount.plus(mockFees),
    });
    mockIsPrivateTransaction.mockReturnValue(false);
    mockFindBestRecordForFee.mockReturnValue(null);
  });

  it("should return transaction with calculated amount and fees", async () => {
    const result = await prepareTransaction(mockAccount, mockTransaction);

    expect(result).toMatchObject({
      amount: mockAmount,
      fees: mockFees,
    });
  });

  it("should call calculateAmount", async () => {
    await prepareTransaction(mockAccount, mockTransaction);

    expect(mockCalculateAmount).toHaveBeenCalledTimes(1);
    expect(mockCalculateAmount).toHaveBeenCalledWith({
      transaction: mockTransaction,
      account: mockAccount,
      estimatedFees: mockFees,
    });
  });

  it("should update feeRecordCommitment for private transactions with non-sponsored fees", async () => {
    const privateTransaction: Transaction = {
      ...mockTransaction,
      mode: TRANSACTION_TYPE.TRANSFER_PRIVATE,
      properties: {
        amountRecordCommitment: "amount-record-1",
        feeRecordCommitment: null,
      },
    };
    const feeRecord: AleoUnspentRecord = {
      ...getMockedRecord({ commitment: "fee-record-1" }),
      microcredits: "7000",
      decryptedData: {
        owner: "",
        data: {},
        nonce: "",
        version: 0,
      },
    };
    const accountWithPrivateRecords = getMockedAccount({
      aleoResources: {
        transparentBalance: mockAccount.aleoResources?.transparentBalance ?? new BigNumber(0),
        provableApi: mockAccount.aleoResources?.provableApi ?? null,
        privateBalance: mockAccount.aleoResources?.privateBalance ?? null,
        unspentPrivateRecords: [feeRecord],
        lastPrivateSyncDate: mockAccount.aleoResources?.lastPrivateSyncDate ?? null,
      },
    });

    mockIsPrivateTransaction.mockReturnValue(true);
    mockAleoConfig.getCoinConfig.mockReturnValue({
      ...mockConfig,
      isFeeSponsored: false,
    });
    mockFindBestRecordForFee.mockReturnValue(feeRecord);

    const result = await prepareTransaction(accountWithPrivateRecords, privateTransaction);

    expect(mockFindBestRecordForFee).toHaveBeenCalledWith({
      unspentRecords: accountWithPrivateRecords.aleoResources?.unspentPrivateRecords ?? [],
      selectedAmountRecordCommitment: "amount-record-1",
      targetFee: mockFees,
    });
    expect(result).toMatchObject({
      amount: mockAmount,
      fees: mockFees,
      properties: {
        amountRecordCommitment: "amount-record-1",
        feeRecordCommitment: "fee-record-1",
      },
    });
  });

  it("should skip fee record selection for private transactions with sponsored fees", async () => {
    const privateTransaction: Transaction = {
      ...mockTransaction,
      mode: TRANSACTION_TYPE.TRANSFER_PRIVATE,
      properties: {
        amountRecordCommitment: "amount-record-1",
        feeRecordCommitment: null,
      },
    };

    mockIsPrivateTransaction.mockReturnValue(true);
    mockAleoConfig.getCoinConfig.mockReturnValue({
      ...mockConfig,
      isFeeSponsored: true,
    });

    const result = await prepareTransaction(mockAccount, privateTransaction);

    expect(mockFindBestRecordForFee).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      amount: mockAmount,
      fees: mockFees,
      properties: {
        amountRecordCommitment: "amount-record-1",
        feeRecordCommitment: null,
      },
    });
  });
});
