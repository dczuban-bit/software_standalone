-- CreateTable
CREATE TABLE "Instrument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "symbol" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "instrumentType" TEXT NOT NULL,
    "exchange" TEXT,
    "currency" TEXT,
    "shareClass" TEXT,
    "isCdr" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "BasketVersion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "effectiveFrom" DATETIME,
    "effectiveTo" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "BasketMembership" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "basketVersionId" TEXT NOT NULL,
    "instrumentId" TEXT NOT NULL,
    "basketType" TEXT NOT NULL,
    "assignedSector" TEXT,
    "assignedSubsector" TEXT,
    "allocationGroup" TEXT,
    "minimumWeight" REAL,
    "maximumWeight" REAL,
    "isAuthorized" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "BasketMembership_basketVersionId_fkey" FOREIGN KEY ("basketVersionId") REFERENCES "BasketVersion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BasketMembership_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PortfolioSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT,
    "asOfDate" DATETIME NOT NULL,
    "source" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PortfolioPosition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "snapshotId" TEXT NOT NULL,
    "instrumentId" TEXT NOT NULL,
    "accountType" TEXT,
    "quantity" REAL,
    "marketValue" REAL,
    "portfolioWeight" REAL,
    "currency" TEXT,
    "isDirectHolding" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    CONSTRAINT "PortfolioPosition_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "PortfolioSnapshot" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PortfolioPosition_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Assessment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "instrumentId" TEXT NOT NULL,
    "assessmentDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "methodologyVersion" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "decision" TEXT,
    "decisionRationale" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Assessment_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CategoryAssessment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assessmentId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "rawScore" REAL,
    "adjustedScore" REAL,
    "coveragePercentage" REAL,
    "confidenceLevel" TEXT,
    "confidenceFactor" REAL,
    "intendedWeight" REAL,
    "assessedWeight" REAL,
    "missingDataSummary" TEXT,
    "limitations" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CategoryAssessment_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CriterionDefinition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "category" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "weight" REAL NOT NULL,
    "applicableToStocks" BOOLEAN NOT NULL DEFAULT true,
    "applicableToEtfs" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "CriterionResult" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "categoryAssessmentId" TEXT NOT NULL,
    "criterionDefinitionId" TEXT NOT NULL,
    "rawScore" REAL,
    "appliedWeight" REAL,
    "status" TEXT NOT NULL,
    "evidence" TEXT,
    "source" TEXT,
    "sourceDate" DATETIME,
    "exclusionReason" TEXT,
    CONSTRAINT "CriterionResult_categoryAssessmentId_fkey" FOREIGN KEY ("categoryAssessmentId") REFERENCES "CategoryAssessment" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CriterionResult_criterionDefinitionId_fkey" FOREIGN KEY ("criterionDefinitionId") REFERENCES "CriterionDefinition" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FinancialRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "instrumentId" TEXT NOT NULL,
    "fiscalYear" INTEGER NOT NULL,
    "periodType" TEXT NOT NULL DEFAULT 'ANNUAL',
    "revenue" REAL,
    "grossProfit" REAL,
    "operatingIncome" REAL,
    "netIncome" REAL,
    "earningsPerShare" REAL,
    "operatingCashFlow" REAL,
    "capitalExpenditure" REAL,
    "freeCashFlow" REAL,
    "totalDebt" REAL,
    "cashAndEquivalents" REAL,
    "sharesOutstanding" REAL,
    "source" TEXT,
    "reportedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FinancialRecord_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ForecastRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "instrumentId" TEXT NOT NULL,
    "fiscalYear" INTEGER NOT NULL,
    "metric" TEXT NOT NULL,
    "value" REAL,
    "currency" TEXT,
    "source" TEXT,
    "recordedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ForecastRecord_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ValuationAnalysis" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assessmentId" TEXT NOT NULL,
    "valuationDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currentPrice" REAL,
    "marketCapitalization" REAL,
    "enterpriseValue" REAL,
    "freeCashFlow" REAL,
    "historicalGrowth" REAL,
    "forecastGrowth" REAL,
    "discountRate" REAL NOT NULL DEFAULT 0.11,
    "terminalGrowth" REAL NOT NULL DEFAULT 0.03,
    "fairValue" REAL,
    "upsidePercentage" REAL,
    "sensitivityResults" TEXT,
    "assumptions" TEXT,
    "limitations" TEXT,
    CONSTRAINT "ValuationAnalysis_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "NewsItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "source" TEXT,
    "url" TEXT,
    "publishedAt" DATETIME,
    "retrievedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "summary" TEXT,
    "eventType" TEXT,
    "sentiment" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "NewsInstrument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "newsItemId" TEXT NOT NULL,
    "instrumentId" TEXT NOT NULL,
    "relationship" TEXT,
    CONSTRAINT "NewsInstrument_newsItemId_fkey" FOREIGN KEY ("newsItemId") REFERENCES "NewsItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "NewsInstrument_instrumentId_fkey" FOREIGN KEY ("instrumentId") REFERENCES "Instrument" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "NewsEvaluation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assessmentId" TEXT NOT NULL,
    "newsItemId" TEXT NOT NULL,
    "relevanceScore" REAL,
    "financialImpactScore" REAL,
    "surpriseScore" REAL,
    "overallScore" REAL,
    "urgency" TEXT,
    "rationale" TEXT,
    "evaluatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NewsEvaluation_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "NewsEvaluation_newsItemId_fkey" FOREIGN KEY ("newsItemId") REFERENCES "NewsItem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Instrument_instrumentType_idx" ON "Instrument"("instrumentType");

-- CreateIndex
CREATE INDEX "Instrument_isActive_idx" ON "Instrument"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Instrument_symbol_exchange_key" ON "Instrument"("symbol", "exchange");

-- CreateIndex
CREATE UNIQUE INDEX "BasketVersion_name_version_key" ON "BasketVersion"("name", "version");

-- CreateIndex
CREATE INDEX "BasketMembership_instrumentId_idx" ON "BasketMembership"("instrumentId");

-- CreateIndex
CREATE UNIQUE INDEX "BasketMembership_basketVersionId_instrumentId_key" ON "BasketMembership"("basketVersionId", "instrumentId");

-- CreateIndex
CREATE INDEX "PortfolioSnapshot_asOfDate_idx" ON "PortfolioSnapshot"("asOfDate");

-- CreateIndex
CREATE INDEX "PortfolioPosition_snapshotId_idx" ON "PortfolioPosition"("snapshotId");

-- CreateIndex
CREATE INDEX "PortfolioPosition_instrumentId_idx" ON "PortfolioPosition"("instrumentId");

-- CreateIndex
CREATE INDEX "Assessment_instrumentId_assessmentDate_idx" ON "Assessment"("instrumentId", "assessmentDate");

-- CreateIndex
CREATE INDEX "Assessment_status_idx" ON "Assessment"("status");

-- CreateIndex
CREATE UNIQUE INDEX "CategoryAssessment_assessmentId_category_key" ON "CategoryAssessment"("assessmentId", "category");

-- CreateIndex
CREATE INDEX "CriterionDefinition_category_isActive_idx" ON "CriterionDefinition"("category", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "CriterionDefinition_category_key_key" ON "CriterionDefinition"("category", "key");

-- CreateIndex
CREATE UNIQUE INDEX "CriterionResult_categoryAssessmentId_criterionDefinitionId_key" ON "CriterionResult"("categoryAssessmentId", "criterionDefinitionId");

-- CreateIndex
CREATE INDEX "FinancialRecord_instrumentId_fiscalYear_idx" ON "FinancialRecord"("instrumentId", "fiscalYear");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialRecord_instrumentId_fiscalYear_periodType_key" ON "FinancialRecord"("instrumentId", "fiscalYear", "periodType");

-- CreateIndex
CREATE INDEX "ForecastRecord_instrumentId_fiscalYear_metric_idx" ON "ForecastRecord"("instrumentId", "fiscalYear", "metric");

-- CreateIndex
CREATE UNIQUE INDEX "ValuationAnalysis_assessmentId_key" ON "ValuationAnalysis"("assessmentId");

-- CreateIndex
CREATE INDEX "NewsItem_publishedAt_idx" ON "NewsItem"("publishedAt");

-- CreateIndex
CREATE INDEX "NewsItem_eventType_idx" ON "NewsItem"("eventType");

-- CreateIndex
CREATE UNIQUE INDEX "NewsInstrument_newsItemId_instrumentId_key" ON "NewsInstrument"("newsItemId", "instrumentId");

-- CreateIndex
CREATE INDEX "NewsEvaluation_urgency_idx" ON "NewsEvaluation"("urgency");

-- CreateIndex
CREATE UNIQUE INDEX "NewsEvaluation_assessmentId_newsItemId_key" ON "NewsEvaluation"("assessmentId", "newsItemId");
