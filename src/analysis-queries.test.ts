import { describe, expect, it } from "bun:test";
import {
  createAnalysisQuery,
  deleteAnalysisQuery,
  getAnalysisQuery,
  listAnalysesQuery,
  updateAnalysisQuery,
} from "./analysis-queries";

const analysis = {
  name: "October review",
  sourceName: "payables.csv",
  currency: "USD",
  transactions: [{ supplier: "Northwind", invoice: "INV-1", amount: 100 }],
  findings: [{ supplier: "Northwind", invoice: "INV-1", amount: 25 }],
  exposure: 25,
};

describe("tenant-scoped analysis queries", () => {
  it("restricts the saved-analysis list to the authenticated user", () => {
    const query = listAnalysesQuery("user-a");
    expect(query.sql).toContain("FROM cb_analyses WHERE user_id=$1");
    expect(query.params).toEqual(["user-a"]);
  });

  it("assigns newly created analyses to the authenticated user", () => {
    const query = createAnalysisQuery("user-a", analysis);
    expect(query.sql).toContain("INSERT INTO cb_analyses(user_id,");
    expect(query.params[0]).toBe("user-a");
    expect(query.params.slice(1, 7)).toEqual([
      "October review",
      "payables.csv",
      "USD",
      1,
      1,
      25,
    ]);
    expect(query.params[7]).toBe(JSON.stringify(analysis.transactions));
    expect(query.params[8]).toBe(JSON.stringify(analysis.findings));
  });

  it("requires both the analysis ID and owner ID to read a saved analysis", () => {
    const ownQuery = getAnalysisQuery("analysis-1", "user-a");
    const otherUserQuery = getAnalysisQuery("analysis-1", "user-b");

    expect(ownQuery.sql).toContain("WHERE id=$1 AND user_id=$2");
    expect(ownQuery.params).toEqual(["analysis-1", "user-a"]);
    expect(otherUserQuery.params).toEqual(["analysis-1", "user-b"]);
  });

  it("requires both the analysis ID and owner ID to delete a saved analysis", () => {
    const query = deleteAnalysisQuery("analysis-1", "user-b");
    expect(query.sql).toContain("WHERE id=$1 AND user_id=$2");
    expect(query.params).toEqual(["analysis-1", "user-b"]);
  });

  it("requires both the analysis ID and owner ID to update a saved analysis", () => {
    const query = updateAnalysisQuery("analysis-1", "user-b", analysis);
    expect(query.sql).toContain("WHERE id=$1 AND user_id=$2");
    expect(query.params.slice(0, 8)).toEqual([
      "analysis-1",
      "user-b",
      "October review",
      "payables.csv",
      "USD",
      1,
      1,
      25,
    ]);
    expect(query.params[8]).toBe(JSON.stringify(analysis.transactions));
    expect(query.params[9]).toBe(JSON.stringify(analysis.findings));
  });
});
