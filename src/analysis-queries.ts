export type AnalysisValues = {
  name: string;
  sourceName: string;
  currency: string;
  transactions: unknown[];
  findings: unknown[];
  exposure: number;
};

export type SqlStatement = {
  sql: string;
  params: unknown[];
};

export function listAnalysesQuery(userId: string): SqlStatement {
  return {
    sql: "SELECT id,name,source_name,currency,transaction_count,findings_count,flagged_exposure,created_at,updated_at FROM cb_analyses WHERE user_id=$1 ORDER BY updated_at DESC LIMIT 100",
    params: [userId],
  };
}

export function createAnalysisQuery(userId: string, analysis: AnalysisValues): SqlStatement {
  return {
    sql: "INSERT INTO cb_analyses(user_id,name,source_name,currency,transaction_count,findings_count,flagged_exposure,transactions,findings) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb) RETURNING id,name,currency,transaction_count,findings_count,flagged_exposure,created_at,updated_at",
    params: [
      userId,
      analysis.name,
      analysis.sourceName,
      analysis.currency,
      analysis.transactions.length,
      analysis.findings.length,
      analysis.exposure,
      JSON.stringify(analysis.transactions),
      JSON.stringify(analysis.findings),
    ],
  };
}

export function getAnalysisQuery(analysisId: string, userId: string): SqlStatement {
  return {
    sql: "SELECT id,name,source_name,currency,transaction_count,findings_count,flagged_exposure,transactions,findings,created_at,updated_at FROM cb_analyses WHERE id=$1 AND user_id=$2 LIMIT 1",
    params: [analysisId, userId],
  };
}

export function deleteAnalysisQuery(analysisId: string, userId: string): SqlStatement {
  return {
    sql: "DELETE FROM cb_analyses WHERE id=$1 AND user_id=$2 RETURNING id",
    params: [analysisId, userId],
  };
}

export function updateAnalysisQuery(
  analysisId: string,
  userId: string,
  analysis: AnalysisValues,
): SqlStatement {
  return {
    sql: "UPDATE cb_analyses SET name=$3,source_name=$4,currency=$5,transaction_count=$6,findings_count=$7,flagged_exposure=$8,transactions=$9::jsonb,findings=$10::jsonb,updated_at=now() WHERE id=$1 AND user_id=$2 RETURNING id,name,currency,transaction_count,findings_count,flagged_exposure,updated_at",
    params: [
      analysisId,
      userId,
      analysis.name,
      analysis.sourceName,
      analysis.currency,
      analysis.transactions.length,
      analysis.findings.length,
      analysis.exposure,
      JSON.stringify(analysis.transactions),
      JSON.stringify(analysis.findings),
    ],
  };
}
