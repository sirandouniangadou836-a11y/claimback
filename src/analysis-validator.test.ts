import { describe, expect, it } from "bun:test";
import { sanitizeAnalysis } from "./analysis-validator";

function validPayload() {
  return {
    name: "  October review  ",
    sourceName: "payables.csv",
    transactions: [
      { supplier: "Northwind Ltd", invoice: "INV-100", amount: 100, contract: 100, currency: "USD" },
      { supplier: "Northwind Ltd", invoice: "INV-200", amount: 75, contract: 80, currency: "USD" },
    ],
    findings: [
      { id: "F-1", tx: 0, type: "Duplicate invoice", severity: "Medium", supplier: "Northwind Ltd", invoice: "INV-100", amount: 25, currency: "USD", status: "Needs review" },
    ],
  };
}

describe("sanitizeAnalysis", () => {
  it("normalizes valid transaction and finding data", () => {
    const result = sanitizeAnalysis(validPayload());
    expect(result.name).toBe("October review");
    expect(result.currency).toBe("USD");
    expect(result.transactions).toHaveLength(2);
    expect(result.findings[0].tx).toBe(0);
    expect(result.exposure).toBe(25);
  });

  it("rejects non-object payloads", () => {
    expect(() => sanitizeAnalysis(null)).toThrow("A JSON object is required.");
    expect(() => sanitizeAnalysis([])).toThrow("A JSON object is required.");
  });

  it("rejects an empty transaction list", () => {
    const payload = validPayload();
    payload.transactions = [];
    expect(() => sanitizeAnalysis(payload)).toThrow("Invalid analysis size.");
  });

  it("rejects negative or non-finite transaction amounts", () => {
    const negative = validPayload();
    negative.transactions[0].amount = -0.01;
    expect(() => sanitizeAnalysis(negative)).toThrow("invalid transaction data");

    const nonFinite = validPayload();
    nonFinite.transactions[0].amount = Number.NaN;
    expect(() => sanitizeAnalysis(nonFinite)).toThrow("invalid transaction data");
  });

  it("rejects mixed currencies in one analysis", () => {
    const payload = validPayload();
    payload.transactions[1].currency = "EUR";
    expect(() => sanitizeAnalysis(payload)).toThrow("single currency");
  });

  it("rejects a finding linked to the wrong supplier or invoice", () => {
    const payload = validPayload();
    payload.findings[0].supplier = "Different supplier";
    expect(() => sanitizeAnalysis(payload)).toThrow("does not match its referenced transaction");
  });

  it("rejects findings with a different currency", () => {
    const payload = validPayload();
    payload.findings[0].currency = "EUR";
    expect(() => sanitizeAnalysis(payload)).toThrow("Finding currency must match");
  });

  it("rejects an out-of-range transaction reference", () => {
    const payload = validPayload();
    payload.findings[0].tx = 99;
    expect(() => sanitizeAnalysis(payload)).toThrow("invalid finding data");
  });

  it("rejects unsupported finding statuses", () => {
    const payload = validPayload();
    payload.findings[0].status = "Approved";
    expect(() => sanitizeAnalysis(payload)).toThrow("invalid finding status");
  });

  it("counts the maximum exposure once per supplier and invoice, excluding dismissed findings", () => {
    const payload = validPayload();
    payload.findings = [
      { ...payload.findings[0], amount: 25 },
      { ...payload.findings[0], id: "F-2", amount: 40 },
      { ...payload.findings[0], id: "F-3", invoice: "INV-200", amount: 10, tx: 1 },
      { ...payload.findings[0], id: "F-4", amount: 500, status: "Dismissed" },
    ];
    expect(sanitizeAnalysis(payload).exposure).toBe(50);
  });
});
