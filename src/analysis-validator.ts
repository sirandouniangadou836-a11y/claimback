function fail(message: string, status = 400): never {
  const error = new Error(message) as Error & { status: number };
  error.status = status;
  throw error;
}

function cleanString(value: unknown, max = 500): string {
  return String(value == null ? "" : value).trim().slice(0, max);
}

export function sanitizeAnalysis(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    fail("A JSON object is required.");
  }
  const payload = body as Record<string, any>;
  const rawTx = Array.isArray(payload.transactions) ? payload.transactions : [];
  const rawFindings = Array.isArray(payload.findings) ? payload.findings : [];
  if (!rawTx.length || rawTx.length > 50000 || rawFindings.length > 50000) fail("Invalid analysis size.");
  let reportCurrency: string | null = null;
  const transactions = rawTx.map((t: any) => {
    const amount = Number(t.amount), contract = t.contract == null || t.contract === "" ? null : Number(t.contract);
    const currency = cleanString(t.currency,3).toUpperCase() || "USD";
    if (!cleanString(t.supplier,240) || !cleanString(t.invoice,180) || !Number.isFinite(amount) || amount < 0 || (contract !== null && (!Number.isFinite(contract) || contract < 0))) fail("Analysis contains invalid transaction data.");
    if (!/^[A-Z]{3}$/.test(currency)) fail("Analysis contains an invalid currency code.");
    try { new Intl.NumberFormat("en-US", { style:"currency", currency }).format(0); } catch { fail("Analysis contains an unsupported currency code."); }
    if (reportCurrency && reportCurrency !== currency) fail("An analysis must contain a single currency. Split the source data by currency.");
    reportCurrency = currency;
    return { date:cleanString(t.date,100), isoDate:cleanString(t.isoDate,100), supplier:cleanString(t.supplier,240), invoice:cleanString(t.invoice,180), description:cleanString(t.description,1000), amount, contract, currency, row:Number(t.row)||null };
  });
  const findings = rawFindings.map((f: any) => {
    const amount = Number(f.amount), currency = cleanString(f.currency,3).toUpperCase() || reportCurrency;
    const txIndex = f.tx == null || f.tx === "" ? null : Number(f.tx);
    if (!Number.isFinite(amount) || amount < 0 || (txIndex !== null && (!Number.isInteger(txIndex) || txIndex < 0 || txIndex >= transactions.length))) fail("Analysis contains invalid finding data.");
    if (currency !== reportCurrency) fail("Finding currency must match the analysis currency.");
    const supplier = cleanString(f.supplier,240), invoice = cleanString(f.invoice,180);
    if (txIndex !== null && (supplier.toLowerCase() !== transactions[txIndex].supplier.toLowerCase() || invoice.toLowerCase() !== transactions[txIndex].invoice.toLowerCase())) fail("Finding does not match its referenced transaction.");
    const status = cleanString(f.status,40) || "Needs review";
    if (!["Needs review","Reviewed","Dismissed"].includes(status)) fail("Analysis contains an invalid finding status.");
    return { id:cleanString(f.id,60), tx:txIndex, type:cleanString(f.type,180), severity:cleanString(f.severity,40), supplier, invoice, date:cleanString(f.date,100), amount, currency, confidence:cleanString(f.confidence,180), status, description:cleanString(f.description,2000) };
  });
  const totals: Record<string, number> = {};
  for (const f of findings) if (f.status !== "Dismissed") {
    const supplierKey = f.supplier.toLowerCase().replace(/\s+/g," ").trim();
    const invoiceKey = f.invoice.toLowerCase().trim();
    const key = supplierKey + "|" + invoiceKey;
    totals[key] = Math.max(totals[key] || 0, f.amount);
  }
  const exposure = Object.values(totals).reduce((sum,value)=>sum+value,0);
  return { name:cleanString(payload.name,160)||("Analysis "+new Date().toISOString().slice(0,10)), sourceName:cleanString(payload.sourceName,180), currency:reportCurrency, transactions, findings, exposure:Math.round(exposure*100)/100 };
}
