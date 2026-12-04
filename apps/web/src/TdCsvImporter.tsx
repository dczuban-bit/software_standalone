import { useState } from "react";

type ImportRow = {
  symbol: string;
  name: string;
  instrumentType: "STOCK" | "ETF";
  exchange: string;
  currency: string;
  quantity: number;
  marketValue: number;
  portfolioWeight?: number;
  shareClass?: string;
  isCdr: boolean;
  market: string;
  review: string[];
};

type Props = {
  apiBase: string;
  onImported: () => Promise<void>;
};

type ImportMetadata = {
  date: string;
  cash?: number;
  investments?: number;
  totalValue?: number;
};

function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];

    if (quoted) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field.replace(/\r$/, ""));
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (quoted) {
    throw new Error("The CSV contains an unclosed quoted field.");
  }

  if (field.length || row.length) {
    row.push(field.replace(/\r$/, ""));
    if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  }

  return rows;
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .replace(/^\uFEFF/, "")
    .toLowerCase();
}

function getCell(row: string[], header: string[], column: string): string {
  const index = header.findIndex(
    (item) => normalizeHeader(item) === column.toLowerCase(),
  );

  return index >= 0 ? (row[index]?.trim() ?? "") : "";
}

function numberValue(value: string | undefined): number | undefined {
  if (!value?.trim()) return undefined;

  let cleaned = value.trim().replace(/[$,%\s]/g, "");

  const isNegative = cleaned.startsWith("(") && cleaned.endsWith(")");

  if (isNegative) {
    cleaned = cleaned.slice(1, -1);
  }

  cleaned = cleaned.replace(/,/g, "");

  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return undefined;
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return undefined;

  return isNegative ? -Math.abs(parsed) : parsed;
}

function validIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T12:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function metadataValue(records: string[][], label: string): number | undefined {
  const record = records.find(
    (row) => normalizeHeader(row[0] ?? "") === label.toLowerCase(),
  );

  return numberValue(record?.[1]);
}

function parseTdFile(text: string) {
  const records = parseCsv(text);

  const dateRow = records.find(
    (row) => normalizeHeader(row[0] ?? "") === "as of date",
  );

  const rawDate = dateRow?.[1]?.trim() ?? "";
  const dateMatch = rawDate.match(/^(\d{4}-\d{2}-\d{2})/);

  if (!dateMatch || !validIsoDate(dateMatch[1]!)) {
    throw new Error(
      "Could not read a valid YYYY-MM-DD snapshot date from the TD CSV.",
    );
  }

  const headerIndex = records.findIndex(
    (row) => normalizeHeader(row[0] ?? "") === "symbol",
  );

  if (headerIndex < 0) {
    throw new Error("Could not find the TD holdings table header.");
  }

  const header = records[headerIndex]!;
  const requiredColumns = [
    "symbol",
    "market",
    "description",
    "quantity",
    "market value",
  ];

  const missingColumns = requiredColumns.filter(
    (column) => !header.some((item) => normalizeHeader(item) === column),
  );

  if (missingColumns.length > 0) {
    throw new Error(
      `The TD CSV is missing required column(s): ${missingColumns.join(", ")}.`,
    );
  }

  const dataRows = records.slice(headerIndex + 1);
  const positions: ImportRow[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  dataRows.forEach((row, index) => {
    const csvRowNumber = headerIndex + index + 2;
    const symbol = getCell(row, header, "Symbol").toUpperCase();

    if (!symbol) return;

    const market = getCell(row, header, "Market").toUpperCase();
    const description = getCell(row, header, "Description");
    const quantity = numberValue(getCell(row, header, "Quantity"));
    const marketValue = numberValue(getCell(row, header, "Market Value"));
    const weight = numberValue(getCell(row, header, "% of Positions"));

    if (!["CA", "US"].includes(market)) {
      errors.push(
        `${symbol}: unsupported market "${market}" at CSV row ${csvRowNumber}.`,
      );
      return;
    }

    if (!description || quantity === undefined || marketValue === undefined) {
      errors.push(
        `${symbol}: missing or invalid description, quantity or market value at CSV row ${csvRowNumber}.`,
      );
      return;
    }

    if (
      quantity < 0 ||
      marketValue < 0 ||
      (weight !== undefined && weight < 0)
    ) {
      errors.push(
        `${symbol}: negative quantity, market value or portfolio weight at CSV row ${csvRowNumber}.`,
      );
      return;
    }

    const duplicateKey = `${symbol}|${market}`;

    if (seen.has(duplicateKey)) {
      errors.push(
        `${symbol}: duplicate symbol in market ${market} at CSV row ${csvRowNumber}. Review the export before importing.`,
      );
      return;
    }

    seen.add(duplicateKey);

    const isCdr = /\bCDR\b/i.test(description);
    const isEtf = /\bETF\b/i.test(description);

    const review: string[] = [];

    if (market === "CA") {
      review.push("TSX is a provisional exchange assumption");
    } else {
      review.push("US exchange is unverified; NYSE/NASDAQ must be confirmed");
    }

    if (isCdr) {
      review.push(
        "CDR detected from description; verify against instrument basket",
      );
    }

    if (isEtf) {
      review.push(
        "ETF detected from description; verify against authorized ETF basket",
      );
    } else {
      review.push(
        "Stock classification is provisional until basket verification",
      );
    }

    positions.push({
      symbol,
      name: description,
      instrumentType: isEtf ? "ETF" : "STOCK",
      exchange: market === "CA" ? "TSX" : "US",
      currency: market === "CA" ? "CAD" : "USD",
      quantity,
      marketValue,
      portfolioWeight: weight,
      shareClass: isCdr ? "CDR" : undefined,
      isCdr,
      market,
      review,
    });
  });

  const metadata: ImportMetadata = {
    date: dateMatch[1]!,
    cash: metadataValue(records, "cash"),
    investments: metadataValue(records, "investments"),
    totalValue: metadataValue(records, "total value"),
  };

  return { positions, errors, metadata };
}

function formatAmount(value: number | undefined): string {
  if (value === undefined) return "—";

  return value.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });
}

export default function TdCsvImporter({ apiBase, onImported }: Props) {
  const [accountType, setAccountType] = useState<"TFSA" | "RRSP">("TFSA");
  const [cashCurrency, setCashCurrency] = useState<"CAD" | "USD">("CAD");
  const [fileName, setFileName] = useState("");
  const [positions, setPositions] = useState<ImportRow[]>([]);
  const [metadata, setMetadata] = useState<ImportMetadata | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  async function selectFile(file?: File) {
    if (!file) return;

    setError("");
    setSuccess("");
    setPositions([]);
    setErrors([]);
    setMetadata(null);
    setCashCurrency("CAD");
    setFileName(file.name);

    try {
      const text = await file.text();
      const result = parseTdFile(text);

      if (result.positions.length === 0) {
        throw new Error(
          result.errors.length > 0
            ? "No valid holdings were found. Review the skipped rows below."
            : "No holdings were found in the CSV.",
        );
      }

      setPositions(result.positions);
      setErrors(result.errors);
      setMetadata(result.metadata);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read the CSV file.",
      );
    }
  }

  function updatePosition(index: number, patch: Partial<ImportRow>) {
    setPositions((current) =>
      current.map((position, i) =>
        i === index ? { ...position, ...patch } : position,
      ),
    );
  }

  async function importSnapshot() {
    if (!metadata || positions.length === 0) return;

    if (errors.length > 0) {
      setError(
        "Import blocked: the CSV contains skipped or invalid holding rows. Resolve the CSV issues before importing so the snapshot is not incomplete.",
      );
      return;
    }
    if (metadata.cash !== undefined && metadata.cash < 0) {
      setError(
        "The TD cash balance is negative. Review it before importing."
      );
      return;
    }
    const invalidPosition = positions.find(
      (position) =>
        !position.symbol.trim() ||
        !position.name.trim() ||
        !position.exchange.trim() ||
        !/^[A-Z]{3}$/.test(position.currency) ||
        (position.isCdr && position.currency !== "CAD"),
    );

    if (invalidPosition) {
      setError(
        `${invalidPosition.symbol || "A position"} has invalid instrument details. Check its exchange, currency and CDR classification.`,
      );
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const notes = [
        "Imported from TD Direct Investing CSV.",
        `Original file: ${fileName}`,
        metadata.cash !== undefined
          ? `TD cash balance imported separately: ${metadata.cash} ${cashCurrency}.`
          : "",
        metadata.investments !== undefined
          ? `TD investments total shown in export: ${metadata.investments}.`
          : "",
        metadata.totalValue !== undefined
          ? `TD total account value shown in export: ${metadata.totalValue}.`
          : "",
        "Market CA defaults to TSX and CAD provisionally. Market US uses a provisional US exchange identifier and USD. Verify actual exchanges and instrument identities before assessment.",
        "Stock, ETF and CDR classifications must be verified against the authorized SPDE baskets.",
      ]
        .filter(Boolean)
        .join(" ");

      const response = await fetch(
        `${apiBase.replace(/\/$/, "")}/portfolio/snapshots`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: `TD ${accountType} - ${metadata.date}`,
            asOfDate: `${metadata.date}T12:00:00.000Z`,
            source: "TD Direct Investing CSV",
            notes,
            accountType,

            ...(metadata.cash !== undefined
              ? {
                  cashBalance: metadata.cash,
                  cashCurrency,
                }
              : {}),

            positions: positions.map((position) => ({
              symbol: position.symbol.trim().toUpperCase(),
              name: position.name.trim(),
              instrumentType: position.instrumentType,
              exchange: position.exchange.trim().toUpperCase(),
              currency: position.currency.trim().toUpperCase(),
              quantity: position.quantity,
              marketValue: position.marketValue,
              ...(position.portfolioWeight !== undefined
                ? { portfolioWeight: position.portfolioWeight }
                : {}),
              ...(position.shareClass
                ? { shareClass: position.shareClass }
                : {}),
              isCdr: position.isCdr,
              accountType,
            })),
          }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || `Snapshot import failed (HTTP ${response.status}).`,
        );
      }

      setSuccess(
        `Imported ${data.importedPositions} positions. Created ${data.createdInstruments} new instruments; matched ${data.existingInstruments} existing instruments.`,
      );

      setPositions([]);
      setMetadata(null);
      setFileName("");
      setErrors([]);

      await onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Snapshot import failed.");
    } finally {
      setSaving(false);
    }
  }

  const reviewCount = positions.filter(
    (position) => position.review.length > 0,
  ).length;

  return (
    <section className="panel">
      <style>{`
        .td-import { margin-top: 8px; }
        .td-import input, .td-import select {
          border: 1px solid #d6dde7;
          border-radius: 7px;
          padding: 7px;
          background: white;
          color: #172033;
        }
        .td-import table {
          width: 100%;
          border-collapse: collapse;
          min-width: 1050px;
          font-size: 12px;
        }
        .td-import th, .td-import td {
          padding: 9px 7px;
          border-bottom: 1px solid #edf0f4;
          text-align: left;
          vertical-align: middle;
        }
        .td-import th { color: #718098; }
        .td-import td input:not([type="checkbox"]) { width: 100px; }
        .td-import td select { max-width: 110px; }
        .td-import .review-text { color: #93621b; font-size: 11px; max-width: 230px; white-space: normal; }
        .td-import .file-input { max-width: 100%; }
        .td-import .summary {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 12px;
          margin: 18px 0;
        }
        .td-import .summary-item {
          background: #f5f7fa;
          border-radius: 8px;
          padding: 12px;
          min-width: 0;
        }
        .td-import .summary-label { color: #718098; font-size: 11px; }
        .td-import .summary-value { font-weight: 800; margin-top: 5px; overflow-wrap: anywhere; }
        .td-import .import-warning {
          background: #fff8e8;
          color: #76521c;
          border: 1px solid #f0dfb8;
        }
        .td-import .import-blocked {
          background: #fff0f0;
          color: #9b3030;
          border: 1px solid #f1caca;
        }
        @media (max-width: 900px) {
          .td-import .summary { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        @media (max-width: 650px) {
          .td-import .summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
      `}</style>

      <div className="panel-heading">
        <div>
          <h2>Import TD CSV</h2>
          <p className="subtitle">
            Import holdings directly from your TD WebBroker export.
          </p>
        </div>
        <span className="pill">CSV</span>
      </div>

      <div className="td-import">
        <div className="grid">
          <div className="field">
            <label>Account type</label>
            <select
              value={accountType}
              onChange={(event) =>
                setAccountType(event.target.value as "TFSA" | "RRSP")
              }
            >
              <option value="TFSA">TFSA</option>
              <option value="RRSP">RRSP</option>
            </select>
          </div>

          <div className="field">
            <label>TD holdings CSV file</label>
            <input
              className="file-input"
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                void selectFile(event.target.files?.[0]);
              }}
            />
          </div>
        </div>

        {fileName && (
          <p className="muted" style={{ marginTop: 12 }}>
            Selected file: {fileName}
          </p>
        )}

        {error && <div className="message error">{error}</div>}
        {success && <div className="message success">{success}</div>}

        {metadata && (
          <>
            <div className="summary">
              <div className="summary-item">
                <div className="summary-label">Snapshot date</div>
                <div className="summary-value">{metadata.date}</div>
              </div>
              <div className="summary-item">
                <div className="summary-label">Positions found</div>
                <div className="summary-value">{positions.length}</div>
              </div>
              <div className="summary-item">
                <div className="summary-label">Investments</div>
                <div className="summary-value">
                  {formatAmount(metadata.investments)}
                </div>
              </div>
              <div className="summary-item">
             <div className="summary-label">Cash balance</div>
              <div className="summary-value">
                {formatAmount(metadata.cash)}
              </div>

                {metadata.cash !== undefined && (
                  <select
                    value={cashCurrency}
                    onChange={(event) =>
                      setCashCurrency(event.target.value as "CAD" | "USD")
                    }
                    style={{ marginTop: 8 }}
                  >
                    <option value="CAD">CAD</option>
                    <option value="USD">USD</option>
                  </select>
                )}
              </div>
              <div className="summary-item">
                <div className="summary-label">Total account value</div>
                <div className="summary-value">
                  {formatAmount(metadata.totalValue)}
                </div>
              </div>
            </div>

            <div
              className={`message ${errors.length > 0 ? "import-blocked" : "import-warning"}`}
            >
              {errors.length > 0
                ? `Import blocked: ${errors.length} CSV row(s) could not be included. Resolve these issues before importing.`
                : `${reviewCount} position(s) have provisional classifications. Review exchange, currency and instrument identity before importing.`}
            </div>

            {errors.length > 0 && (
              <div className="message error">
                <strong>Rows not included:</strong>
                <ul>
                  {errors.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="table-wrap">
              <div className="td-import">
                <table>
                  <thead>
                    <tr>
                      <th>Symbol</th>
                      <th>Description</th>
                      <th>Market</th>
                      <th>Exchange</th>
                      <th>Currency</th>
                      <th>Type</th>
                      <th>Quantity</th>
                      <th>Market value</th>
                      <th>CDR</th>
                      <th>Review</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((position, index) => (
                      <tr key={`${position.symbol}-${index}`}>
                        <td>
                          <strong>{position.symbol}</strong>
                        </td>
                        <td>{position.name}</td>
                        <td>{position.market}</td>
                        <td>
                          <input
                            value={position.exchange}
                            onChange={(event) =>
                              updatePosition(index, {
                                exchange: event.target.value.toUpperCase(),
                              })
                            }
                          />
                        </td>
                        <td>
                          <select
                            value={position.currency}
                            onChange={(event) =>
                              updatePosition(index, {
                                currency: event.target.value,
                              })
                            }
                          >
                            <option value="CAD">CAD</option>
                            <option value="USD">USD</option>
                            <option value="EUR">EUR</option>
                            <option value="GBP">GBP</option>
                          </select>
                        </td>
                        <td>
                          <select
                            value={position.instrumentType}
                            onChange={(event) =>
                              updatePosition(index, {
                                instrumentType: event.target.value as
                                  | "STOCK"
                                  | "ETF",
                              })
                            }
                          >
                            <option value="STOCK">Stock</option>
                            <option value="ETF">ETF</option>
                          </select>
                        </td>
                        <td>{position.quantity.toLocaleString()}</td>
                        <td>{position.marketValue.toLocaleString()}</td>
                        <td>
                          <input
                            type="checkbox"
                            checked={position.isCdr}
                            onChange={(event) =>
                              updatePosition(index, {
                                isCdr: event.target.checked,
                                shareClass: event.target.checked ? "CDR" : "",
                                currency: event.target.checked
                                  ? "CAD"
                                  : position.currency,
                              })
                            }
                          />
                        </td>
                        <td>
                          <div className="review-text">
                            {position.review.join("; ") || "—"}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="actions">
              <button
                className="button"
                type="button"
                onClick={() => void importSnapshot()}
                disabled={saving || positions.length === 0 || errors.length > 0}
              >
                {saving
                  ? "Importing…"
                  : errors.length > 0
                    ? "Resolve CSV errors before importing"
                    : `Import ${positions.length} positions as ${accountType}`}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
