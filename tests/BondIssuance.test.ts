import { describe, it, expect, beforeEach } from "vitest";
import { uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_FACE_VALUE = 109;
const ERR_INVALID_MATURITY = 102;
const ERR_INVALID_YIELD_RATE = 103;
const ERR_INVALID_METADATA = 104;
const ERR_MAX_BONDS_EXCEEDED = 108;
const ERR_INVALID_CURRENCY = 112;
const ERR_INVALID_TENOR = 114;
const ERR_INVALID_RATING = 115;
const ERR_INVALID_COLLATERAL = 116;
const ERR_INVALID_COUPON_RATE = 110;
const ERR_INVALID_MIN_ISSUE_AMOUNT = 119;
const ERR_INVALID_MAX_ISSUE_AMOUNT = 120;
const ERR_INVALID_REDEMPTION_PENALTY = 122;
const ERR_INVALID_TRANSFER_FEE = 123;
const ERR_ISSUER_NOT_VERIFIED = 118;
const ERR_BOND_NOT_FOUND = 106;
const ERR_INVALID_UPDATE_PARAM = 117;

interface Bond {
  issuer: string;
  faceValue: number;
  maturityDate: number;
  yieldRate: number;
  metadata: string;
  issueDate: number;
  currency: string;
  status: boolean;
  tenor: number;
  rating: string;
  collateral: number;
  couponRate: number;
  minIssueAmount: number;
  maxIssueAmount: number;
  interestCompounding: boolean;
  redemptionPenalty: number;
  transferFee: number;
}

interface BondUpdate {
  updateYieldRate: number;
  updateMetadata: string;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class BondIssuanceMock {
  state: {
    nextBondId: number;
    maxBonds: number;
    issuanceFee: number;
    adminPrincipal: string;
    nftContract: string | null;
    yieldLoggerContract: string | null;
    bonds: Map<number, Bond>;
    bondsByIssuer: Map<string, number[]>;
    bondUpdates: Map<number, BondUpdate>;
  } = {
    nextBondId: 0,
    maxBonds: 10000,
    issuanceFee: 500,
    adminPrincipal: "ST1ADMIN",
    nftContract: null,
    yieldLoggerContract: null,
    bonds: new Map(),
    bondsByIssuer: new Map(),
    bondUpdates: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1ISSUER";
  stxTransfers: Array<{ amount: number; from: string; to: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextBondId: 0,
      maxBonds: 10000,
      issuanceFee: 500,
      adminPrincipal: "ST1ADMIN",
      nftContract: null,
      yieldLoggerContract: null,
      bonds: new Map(),
      bondsByIssuer: new Map(),
      bondUpdates: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1ISSUER";
    this.stxTransfers = [];
  }

  setNftContract(contract: string): Result<boolean> {
    if (contract === "SP000000000000000000002Q6VF78") return { ok: false, value: false };
    if (this.caller !== this.state.adminPrincipal) return { ok: false, value: false };
    this.state.nftContract = contract;
    return { ok: true, value: true };
  }

  setYieldLoggerContract(contract: string): Result<boolean> {
    if (contract === "SP000000000000000000002Q6VF78") return { ok: false, value: false };
    if (this.caller !== this.state.adminPrincipal) return { ok: false, value: false };
    this.state.yieldLoggerContract = contract;
    return { ok: true, value: true };
  }

  setMaxBonds(newMax: number): Result<boolean> {
    if (this.caller !== this.state.adminPrincipal) return { ok: false, value: false };
    if (newMax <= 0) return { ok: false, value: false };
    this.state.maxBonds = newMax;
    return { ok: true, value: true };
  }

  setIssuanceFee(newFee: number): Result<boolean> {
    if (this.caller !== this.state.adminPrincipal) return { ok: false, value: false };
    if (newFee < 0) return { ok: false, value: false };
    this.state.issuanceFee = newFee;
    return { ok: true, value: true };
  }

  issueBond(
    faceValue: number,
    maturityDate: number,
    yieldRate: number,
    metadata: string,
    currency: string,
    tenor: number,
    rating: string,
    collateral: number,
    couponRate: number,
    minIssueAmount: number,
    maxIssueAmount: number,
    interestCompounding: boolean,
    redemptionPenalty: number,
    transferFee: number
  ): Result<number> {
    if (this.state.nextBondId >= this.state.maxBonds) return { ok: false, value: ERR_MAX_BONDS_EXCEEDED };
    if (faceValue <= 0) return { ok: false, value: ERR_INVALID_FACE_VALUE };
    if (maturityDate <= this.blockHeight) return { ok: false, value: ERR_INVALID_MATURITY };
    if (yieldRate <= 0 || yieldRate > 2000) return { ok: false, value: ERR_INVALID_YIELD_RATE };
    if (!metadata || metadata.length > 256) return { ok: false, value: ERR_INVALID_METADATA };
    if (!["STX", "USD", "BTC"].includes(currency)) return { ok: false, value: ERR_INVALID_CURRENCY };
    if (tenor <= 0) return { ok: false, value: ERR_INVALID_TENOR };
    if (rating.length > 10) return { ok: false, value: ERR_INVALID_RATING };
    if (collateral < 0) return { ok: false, value: ERR_INVALID_COLLATERAL };
    if (couponRate > 1000) return { ok: false, value: ERR_INVALID_COUPON_RATE };
    if (minIssueAmount <= 0) return { ok: false, value: ERR_INVALID_MIN_ISSUE_AMOUNT };
    if (maxIssueAmount <= 0) return { ok: false, value: ERR_INVALID_MAX_ISSUE_AMOUNT };
    if (redemptionPenalty > 500) return { ok: false, value: ERR_INVALID_REDEMPTION_PENALTY };
    if (transferFee > 100) return { ok: false, value: ERR_INVALID_TRANSFER_FEE };
    if (!this.state.nftContract || !this.state.yieldLoggerContract) return { ok: false, value: ERR_ISSUER_NOT_VERIFIED };

    this.stxTransfers.push({ amount: this.state.issuanceFee, from: this.caller, to: this.state.adminPrincipal });

    const id = this.state.nextBondId;
    const bond: Bond = {
      issuer: this.caller,
      faceValue,
      maturityDate,
      yieldRate,
      metadata,
      issueDate: this.blockHeight,
      currency,
      status: true,
      tenor,
      rating,
      collateral,
      couponRate,
      minIssueAmount,
      maxIssueAmount,
      interestCompounding,
      redemptionPenalty,
      transferFee,
    };
    this.state.bonds.set(id, bond);
    const issuerBonds = this.state.bondsByIssuer.get(this.caller) || [];
    if (issuerBonds.length >= 100) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    issuerBonds.push(id);
    this.state.bondsByIssuer.set(this.caller, issuerBonds);
    this.state.nextBondId++;
    return { ok: true, value: id };
  }

  getBond(id: number): Bond | null {
    return this.state.bonds.get(id) || null;
  }

  updateBond(id: number, newYieldRate: number, newMetadata: string): Result<boolean> {
    const bond = this.state.bonds.get(id);
    if (!bond) return { ok: false, value: ERR_BOND_NOT_FOUND };
    if (bond.issuer !== this.caller) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newYieldRate <= 0 || newYieldRate > 2000) return { ok: false, value: ERR_INVALID_YIELD_RATE };
    if (!newMetadata || newMetadata.length > 256) return { ok: false, value: ERR_INVALID_METADATA };

    const updated: Bond = { ...bond, yieldRate: newYieldRate, metadata: newMetadata };
    this.state.bonds.set(id, updated);
    this.state.bondUpdates.set(id, {
      updateYieldRate: newYieldRate,
      updateMetadata: newMetadata,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  getBondCount(): Result<number> {
    return { ok: true, value: this.state.nextBondId };
  }

  isBondActive(id: number): Result<boolean> {
    const bond = this.state.bonds.get(id);
    if (!bond) return { ok: false, value: ERR_BOND_NOT_FOUND };
    return { ok: true, value: bond.status };
  }
}

describe("BondIssuance", () => {
  let contract: BondIssuanceMock;

  beforeEach(() => {
    contract = new BondIssuanceMock();
    contract.reset();
  });

  it("issues a bond successfully", () => {
    contract.caller = "ST1ADMIN";
    contract.setNftContract("ST2NFT");
    contract.setYieldLoggerContract("ST3LOGGER");
    contract.caller = "ST1ISSUER";
    const result = contract.issueBond(
      1000,
      100,
      500,
      "Test Metadata",
      "STX",
      365,
      "AAA",
      500,
      100,
      100,
      10000,
      true,
      50,
      10
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const bond = contract.getBond(0);
    expect(bond?.faceValue).toBe(1000);
    expect(bond?.yieldRate).toBe(500);
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1ISSUER", to: "ST1ADMIN" }]);
  });

  it("rejects issuance without contracts set", () => {
    const result = contract.issueBond(
      1000,
      100,
      500,
      "Test Metadata",
      "STX",
      365,
      "AAA",
      500,
      100,
      100,
      10000,
      true,
      50,
      10
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ISSUER_NOT_VERIFIED);
  });

  it("rejects invalid face value", () => {
    contract.caller = "ST1ADMIN";
    contract.setNftContract("ST2NFT");
    contract.setYieldLoggerContract("ST3LOGGER");
    contract.caller = "ST1ISSUER";
    const result = contract.issueBond(
      0,
      100,
      500,
      "Test Metadata",
      "STX",
      365,
      "AAA",
      500,
      100,
      100,
      10000,
      true,
      50,
      10
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_FACE_VALUE);
  });

  it("updates a bond successfully", () => {
    contract.caller = "ST1ADMIN";
    contract.setNftContract("ST2NFT");
    contract.setYieldLoggerContract("ST3LOGGER");
    contract.caller = "ST1ISSUER";
    contract.issueBond(
      1000,
      100,
      500,
      "Old Metadata",
      "STX",
      365,
      "AAA",
      500,
      100,
      100,
      10000,
      true,
      50,
      10
    );
    const result = contract.updateBond(0, 600, "New Metadata");
    expect(result.ok).toBe(true);
    const bond = contract.getBond(0);
    expect(bond?.yieldRate).toBe(600);
    expect(bond?.metadata).toBe("New Metadata");
  });

  it("rejects update by non-issuer", () => {
    contract.caller = "ST1ADMIN";
    contract.setNftContract("ST2NFT");
    contract.setYieldLoggerContract("ST3LOGGER");
    contract.caller = "ST1ISSUER";
    contract.issueBond(
      1000,
      100,
      500,
      "Test Metadata",
      "STX",
      365,
      "AAA",
      500,
      100,
      100,
      10000,
      true,
      50,
      10
    );
    contract.caller = "ST2FAKE";
    const result = contract.updateBond(0, 600, "New Metadata");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("sets issuance fee successfully", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setIssuanceFee(1000);
    expect(result.ok).toBe(true);
    expect(contract.state.issuanceFee).toBe(1000);
  });

  it("gets bond count correctly", () => {
    contract.caller = "ST1ADMIN";
    contract.setNftContract("ST2NFT");
    contract.setYieldLoggerContract("ST3LOGGER");
    contract.caller = "ST1ISSUER";
    contract.issueBond(
      1000,
      100,
      500,
      "Test1",
      "STX",
      365,
      "AAA",
      500,
      100,
      100,
      10000,
      true,
      50,
      10
    );
    contract.issueBond(
      2000,
      200,
      600,
      "Test2",
      "USD",
      730,
      "BBB",
      1000,
      200,
      200,
      20000,
      false,
      100,
      20
    );
    const result = contract.getBondCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks if bond is active", () => {
    contract.caller = "ST1ADMIN";
    contract.setNftContract("ST2NFT");
    contract.setYieldLoggerContract("ST3LOGGER");
    contract.caller = "ST1ISSUER";
    contract.issueBond(
      1000,
      100,
      500,
      "Test Metadata",
      "STX",
      365,
      "AAA",
      500,
      100,
      100,
      10000,
      true,
      50,
      10
    );
    const result = contract.isBondActive(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
  });

  it("rejects max bonds exceeded", () => {
    contract.caller = "ST1ADMIN";
    contract.setNftContract("ST2NFT");
    contract.setYieldLoggerContract("ST3LOGGER");
    contract.setMaxBonds(1);
    contract.caller = "ST1ISSUER";
    contract.issueBond(
      1000,
      100,
      500,
      "Test1",
      "STX",
      365,
      "AAA",
      500,
      100,
      100,
      10000,
      true,
      50,
      10
    );
    const result = contract.issueBond(
      2000,
      200,
      600,
      "Test2",
      "USD",
      730,
      "BBB",
      1000,
      200,
      200,
      20000,
      false,
      100,
      20
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_BONDS_EXCEEDED);
  });

  it("parses bond parameters with Clarity types", () => {
    const faceValue = uintCV(1000);
    const yieldRate = uintCV(500);
    expect(faceValue.value).toEqual(BigInt(1000));
    expect(yieldRate.value).toEqual(BigInt(500));
  });

  it("rejects invalid yield rate in update", () => {
    contract.caller = "ST1ADMIN";
    contract.setNftContract("ST2NFT");
    contract.setYieldLoggerContract("ST3LOGGER");
    contract.caller = "ST1ISSUER";
    contract.issueBond(
      1000,
      100,
      500,
      "Test Metadata",
      "STX",
      365,
      "AAA",
      500,
      100,
      100,
      10000,
      true,
      50,
      10
    );
    const result = contract.updateBond(0, 3000, "New Metadata");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_YIELD_RATE);
  });
});