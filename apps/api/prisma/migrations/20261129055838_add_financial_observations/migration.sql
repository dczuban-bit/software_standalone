/*
  Warnings:

  - Added the required column `periodKey` to the `FinancialRecord` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "FinancialObservation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "instrumentId" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "taxonomy" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "value" REAL NOT NULL,
    "unit" TEXT NOT NULL,
    "periodStart" DATETIME,
    "periodEnd" DATETIME NOT NULL,
    "fiscalYear" INTEGER,
    "fiscalPeriod" TEXT,
    "frame" TEXT,
    "source" TEXT NOT NULL DEFAULT 'SEC_EDGAR',
    "sourceUrl" TEXT,
    "filingForm" TEXT,
    "accessionNumber" TEXT,
    "filedAt" DATETIME,
    "observationKey" TEXT NOT NULL,
    "retrievedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FinancialObservation_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_FinancialRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "instrumentId" TEXT NOT NULL,
    "fiscalYear" INTEGER NOT NULL,
    "fiscalQuarter" INTEGER,
    "periodType" TEXT NOT NULL DEFAULT 'ANNUAL',
    "periodKey" TEXT NOT NULL,
    "periodStart" DATETIME,
    "periodEnd" DATETIME,
    "revenue" REAL,
    "grossProfit" REAL,
    "operatingIncome" REAL,
    "ebitda" REAL,
    "netIncome" REAL,
    "earningsPerShare" REAL,
    "dilutedEps" REAL,
    "operatingCashFlow" REAL,
    "capitalExpenditure" REAL,
    "freeCashFlow" REAL,
    "dividendsPaid" REAL,
    "shareRepurchases" REAL,
    "stockBasedCompensation" REAL,
    "totalDebt" REAL,
    "cashAndEquivalents" REAL,
    "totalAssets" REAL,
    "totalLiabilities" REAL,
    "totalEquity" REAL,
    "currentAssets" REAL,
    "currentLiabilities" REAL,
    "sharesOutstanding" REAL,
    "currency" TEXT,
    "unit" TEXT,
    "source" TEXT,
    "sourceUrl" TEXT,
    "filingForm" TEXT,
    "accessionNumber" TEXT,
    "filedAt" DATETIME,
    "reportedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FinancialRecord_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_FinancialRecord" ("capitalExpenditure", "cashAndEquivalents", "createdAt", "earningsPerShare", "fiscalYear", "freeCashFlow", "grossProfit", "id", "instrumentId", "netIncome", "operatingCashFlow", "operatingIncome", "periodType", "reportedAt", "revenue", "sharesOutstanding", "source", "totalDebt") SELECT "capitalExpenditure", "cashAndEquivalents", "createdAt", "earningsPerShare", "fiscalYear", "freeCashFlow", "grossProfit", "id", "instrumentId", "netIncome", "operatingCashFlow", "operatingIncome", "periodType", "reportedAt", "revenue", "sharesOutstanding", "source", "totalDebt" FROM "FinancialRecord";
DROP TABLE "FinancialRecord";
ALTER TABLE "new_FinancialRecord" RENAME TO "FinancialRecord";
CREATE INDEX "FinancialRecord_instrumentId_fiscalYear_idx" ON "FinancialRecord"("instrumentId", "fiscalYear");
CREATE INDEX "FinancialRecord_instrumentId_periodType_fiscalYear_idx" ON "FinancialRecord"("instrumentId", "periodType", "fiscalYear");
CREATE UNIQUE INDEX "FinancialRecord_instrumentId_periodKey_key" ON "FinancialRecord"("instrumentId", "periodKey");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "FinancialObservation_observationKey_key" ON "FinancialObservation"("observationKey");

-- CreateIndex
CREATE INDEX "FinancialObservation_instrumentId_fiscalYear_idx" ON "FinancialObservation"("instrumentId", "fiscalYear");

-- CreateIndex
CREATE INDEX "FinancialObservation_instrumentId_metric_periodEnd_idx" ON "FinancialObservation"("instrumentId", "metric", "periodEnd");

-- CreateIndex
CREATE INDEX "FinancialObservation_instrumentId_taxonomy_tag_idx" ON "FinancialObservation"("instrumentId", "taxonomy", "tag");

-- CreateIndex
CREATE INDEX "FinancialObservation_accessionNumber_idx" ON "FinancialObservation"("accessionNumber");
