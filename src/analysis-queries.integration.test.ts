import { SQL } from "bun";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import {
  createAnalysisQuery,
  deleteAnalysisQuery,
  getAnalysisQuery,
  listAnalysesQuery,
  updateAnalysisQuery,
} from "./analysis-queries";

const databaseUrl = Bun.env.TEST_DATABASE_URL;

if (databaseUrl) {
  const db = new SQL({ url: databaseUrl, max: 1 });
  const ownerA = "11111111-1111-4111-8111-111111111111";
  const ownerB = "22222222-2222-4222-8222-222222222222";

  const sampleAnalysis = {
    name: "Owner A report",
    sourceName: "owner-a.csv",
    currency: "USD",
    transactions: [{ supplier: "Northwind", invoice: "INV-1", amount: 100 }],
    findings: [{ supplier: "Northwind", invoice: "INV-1", amount: 25 }],
    exposure: 25,
  };

  async function insertAnalysis(userId: string, name: string): Promise<string> {
    const statement = createAnalysisQuery(userId, { ...sampleAnalysis, name });
    const rows = await db.unsafe(statement.sql, statement.params);
    return rows[0].id as string;
  }

  describe("PostgreSQL tenant isolation", () => {
    beforeAll(async () => {
      await db.unsafe(`
        CREATE TABLE cb_analyses (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id uuid NOT NULL,
          name text NOT NULL,
          source_name text NOT NULL DEFAULT '',
          currency char(3) NOT NULL DEFAULT 'USD',
          transaction_count integer NOT NULL DEFAULT 0,
          findings_count integer NOT NULL DEFAULT 0,
          flagged_exposure numeric(18,2) NOT NULL DEFAULT 0,
          transactions jsonb NOT NULL,
          findings jsonb NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `);
    });

    beforeEach(async () => {
      await db.unsafe("TRUNCATE cb_analyses");
    });

    afterAll(async () => {
      await db.unsafe("DROP TABLE IF EXISTS cb_analyses");
      await db.close();
    });

    it("limits lists and reads to the matching owner", async () => {
      const analysisA = await insertAnalysis(ownerA, "Owner A report");
      await insertAnalysis(ownerB, "Owner B report");

      const listAQuery = listAnalysesQuery(ownerA);
      const listA = await db.unsafe(listAQuery.sql, listAQuery.params);
      expect(listA.map((row: { name: string }) => row.name)).toEqual(["Owner A report"]);

      const ownQuery = getAnalysisQuery(analysisA, ownerA);
      const ownRows = await db.unsafe(ownQuery.sql, ownQuery.params);
      expect(ownRows).toHaveLength(1);

      const crossAccountQuery = getAnalysisQuery(analysisA, ownerB);
      const crossAccountRows = await db.unsafe(crossAccountQuery.sql, crossAccountQuery.params);
      expect(crossAccountRows).toHaveLength(0);
    });

    it("prevents another owner from changing a saved analysis", async () => {
      const analysisId = await insertAnalysis(ownerA, "Owner A report");
      const attemptedChange = { ...sampleAnalysis, name: "Changed by owner B" };
      const statement = updateAnalysisQuery(analysisId, ownerB, attemptedChange);
      const changedRows = await db.unsafe(statement.sql, statement.params);

      expect(changedRows).toHaveLength(0);

      const ownerQuery = getAnalysisQuery(analysisId, ownerA);
      const ownerRows = await db.unsafe(ownerQuery.sql, ownerQuery.params);
      expect(ownerRows[0].name).toBe("Owner A report");
    });

    it("prevents another owner from deleting a saved analysis", async () => {
      const analysisId = await insertAnalysis(ownerA, "Owner A report");
      const statement = deleteAnalysisQuery(analysisId, ownerB);
      const deletedRows = await db.unsafe(statement.sql, statement.params);

      expect(deletedRows).toHaveLength(0);

      const ownerQuery = getAnalysisQuery(analysisId, ownerA);
      const ownerRows = await db.unsafe(ownerQuery.sql, ownerQuery.params);
      expect(ownerRows).toHaveLength(1);
    });
  });
}
