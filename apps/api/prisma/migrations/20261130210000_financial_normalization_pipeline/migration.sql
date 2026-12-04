-- CreateTable
CREATE TABLE "Issuer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "legalName" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "IssuerIdentifier" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "issuerId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "identifierType" TEXT NOT NULL,
    "identifierValue" TEXT NOT NULL,
    CONSTRAINT "IssuerIdentifier_issuerId_fkey" FOREIGN KEY ("issuerId") REFERENCES "Issuer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FinancialObservationVersion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "observationId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "contentFingerprint" TEXT NOT NULL,
    "valueDecimal" TEXT NOT NULL,
    "precisionStatus" TEXT NOT NULL,
    "currency" TEXT,
    "unit" TEXT NOT NULL,
    "periodStart" DATETIME,
    "periodEnd" DATETIME NOT NULL,
    "fiscalYear" INTEGER,
    "fiscalPeriod" TEXT,
    "frame" TEXT,
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "filingForm" TEXT,
    "accessionNumber" TEXT,
    "filedAt" DATETIME,
    "sourceDimensionsJson" TEXT,
    "retrievedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FinancialObservationVersion_observationId_fkey" FOREIGN KEY ("observationId") REFERENCES "FinancialObservation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FinancialPeriod" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "issuerId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "periodKind" TEXT NOT NULL,
    "durationType" TEXT,
    "fiscalYear" INTEGER,
    "fiscalQuarter" INTEGER,
    "periodStart" DATETIME,
    "periodEnd" DATETIME,
    "measurementDate" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FinancialPeriod_issuerId_fkey" FOREIGN KEY ("issuerId") REFERENCES "Issuer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FinancialMetricDefinition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "expectedPeriodKind" TEXT NOT NULL,
    "valueKind" TEXT NOT NULL,
    "canonicalUnit" TEXT,
    "signConvention" TEXT
);

-- CreateTable
CREATE TABLE "FinancialMetricMapping" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "sourceNamespace" TEXT NOT NULL,
    "sourceMetric" TEXT NOT NULL,
    "sourceUnit" TEXT NOT NULL,
    "metricDefinitionId" TEXT NOT NULL,
    "dimensionsKey" TEXT NOT NULL DEFAULT '{}',
    "dimensionMappingJson" TEXT,
    "providerPriority" INTEGER NOT NULL DEFAULT 0,
    "mappingPriority" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "FinancialMetricMapping_metricDefinitionId_fkey" FOREIGN KEY ("metricDefinitionId") REFERENCES "FinancialMetricDefinition" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "NormalizedFinancialMetric" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "financialPeriodId" TEXT NOT NULL,
    "metricDefinitionId" TEXT NOT NULL,
    "dimensionsKey" TEXT NOT NULL DEFAULT '{}',
    "currentRevisionId" TEXT,
    "selectionStatus" TEXT NOT NULL DEFAULT 'UNSELECTED',
    "selectionPolicyVersion" TEXT,
    "selectionReason" TEXT,
    "selectionUpdatedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NormalizedFinancialMetric_financialPeriodId_fkey" FOREIGN KEY ("financialPeriodId") REFERENCES "FinancialPeriod" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "NormalizedFinancialMetric_metricDefinitionId_fkey" FOREIGN KEY ("metricDefinitionId") REFERENCES "FinancialMetricDefinition" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "NormalizedFinancialMetric_currentRevisionId_fkey" FOREIGN KEY ("currentRevisionId") REFERENCES "NormalizedFinancialMetricRevision" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "NormalizedFinancialMetricRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "normalizedMetricId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "revisionKey" TEXT NOT NULL,
    "valueDecimal" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "currency" TEXT,
    "valueOrigin" TEXT NOT NULL,
    "derivationMethod" TEXT,
    "algorithmVersion" TEXT,
    "derivationParameters" TEXT,
    "sourceFingerprint" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NormalizedFinancialMetricRevision_normalizedMetricId_fkey" FOREIGN KEY ("normalizedMetricId") REFERENCES "NormalizedFinancialMetric" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FinancialMetricSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "revisionId" TEXT NOT NULL,
    "observationVersionId" TEXT NOT NULL,
    "operandRole" TEXT NOT NULL,
    "operandOrder" INTEGER NOT NULL,
    CONSTRAINT "FinancialMetricSource_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "NormalizedFinancialMetricRevision" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FinancialMetricSource_observationVersionId_fkey" FOREIGN KEY ("observationVersionId") REFERENCES "FinancialObservationVersion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

ALTER TABLE "FinancialObservation"
ADD COLUMN "issuerId" TEXT REFERENCES "Issuer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Instrument"
ADD COLUMN "issuerId" TEXT REFERENCES "Issuer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "FinancialObservation_issuerId_fiscalYear_idx"
ON "FinancialObservation"("issuerId", "fiscalYear");

CREATE INDEX "Instrument_issuerId_idx"
ON "Instrument"("issuerId");

-- CreateIndex
CREATE INDEX "IssuerIdentifier_issuerId_idx" ON "IssuerIdentifier"("issuerId");

-- CreateIndex
CREATE UNIQUE INDEX "IssuerIdentifier_provider_identifierType_identifierValue_key" ON "IssuerIdentifier"("provider", "identifierType", "identifierValue");

-- CreateIndex
CREATE INDEX "FinancialObservationVersion_source_filedAt_idx" ON "FinancialObservationVersion"("source", "filedAt");

-- CreateIndex
CREATE INDEX "FinancialObservationVersion_accessionNumber_idx" ON "FinancialObservationVersion"("accessionNumber");

-- CreateIndex
CREATE INDEX "FinancialObservationVersion_observationId_filedAt_idx" ON "FinancialObservationVersion"("observationId", "filedAt");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialObservationVersion_observationId_contentFingerprint_key" ON "FinancialObservationVersion"("observationId", "contentFingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialObservationVersion_observationId_versionNumber_key" ON "FinancialObservationVersion"("observationId", "versionNumber");

-- CreateIndex
CREATE INDEX "FinancialPeriod_issuerId_periodKind_durationType_fiscalYear_idx" ON "FinancialPeriod"("issuerId", "periodKind", "durationType", "fiscalYear");

-- CreateIndex
CREATE INDEX "FinancialPeriod_issuerId_measurementDate_idx" ON "FinancialPeriod"("issuerId", "measurementDate");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialPeriod_issuerId_periodKey_key" ON "FinancialPeriod"("issuerId", "periodKey");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialMetricDefinition_key_key" ON "FinancialMetricDefinition"("key");

-- CreateIndex
CREATE INDEX "FinancialMetricMapping_provider_sourceNamespace_sourceMetric_isActive_idx" ON "FinancialMetricMapping"("provider", "sourceNamespace", "sourceMetric", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialMetricMapping_provider_sourceNamespace_sourceMetric_sourceUnit_key" ON "FinancialMetricMapping"("provider", "sourceNamespace", "sourceMetric", "sourceUnit");

-- CreateIndex
CREATE UNIQUE INDEX "NormalizedFinancialMetric_currentRevisionId_key" ON "NormalizedFinancialMetric"("currentRevisionId");

-- CreateIndex
CREATE INDEX "NormalizedFinancialMetric_metricDefinitionId_financialPeriodId_idx" ON "NormalizedFinancialMetric"("metricDefinitionId", "financialPeriodId");

-- CreateIndex
CREATE INDEX "NormalizedFinancialMetric_selectionStatus_idx" ON "NormalizedFinancialMetric"("selectionStatus");

-- CreateIndex
CREATE UNIQUE INDEX "NormalizedFinancialMetric_financialPeriodId_metricDefinitionId_dimensionsKey_key" ON "NormalizedFinancialMetric"("financialPeriodId", "metricDefinitionId", "dimensionsKey");

-- CreateIndex
CREATE UNIQUE INDEX "NormalizedFinancialMetricRevision_revisionKey_key" ON "NormalizedFinancialMetricRevision"("revisionKey");

-- CreateIndex
CREATE INDEX "NormalizedFinancialMetricRevision_normalizedMetricId_createdAt_idx" ON "NormalizedFinancialMetricRevision"("normalizedMetricId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "NormalizedFinancialMetricRevision_normalizedMetricId_revisionNumber_key" ON "NormalizedFinancialMetricRevision"("normalizedMetricId", "revisionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "NormalizedFinancialMetricRevision_normalizedMetricId_id_key" ON "NormalizedFinancialMetricRevision"("normalizedMetricId", "id");

-- CreateIndex
CREATE INDEX "FinancialMetricSource_observationVersionId_idx" ON "FinancialMetricSource"("observationVersionId");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialMetricSource_revisionId_observationVersionId_operandRole_operandOrder_key" ON "FinancialMetricSource"("revisionId", "observationVersionId", "operandRole", "operandOrder");

INSERT INTO "FinancialObservationVersion" (
    "id",
    "observationId",
    "versionNumber",
    "contentFingerprint",
    "valueDecimal",
    "precisionStatus",
    "currency",
    "unit",
    "periodStart",
    "periodEnd",
    "fiscalYear",
    "fiscalPeriod",
    "frame",
    "source",
    "sourceUrl",
    "filingForm",
    "accessionNumber",
    "filedAt",
    "sourceDimensionsJson",
    "retrievedAt",
    "createdAt"
)
SELECT
    'legacy_float_' || "id",
    "id",
    1,
    'legacy_float:' || "id",
    CAST("value" AS TEXT),
    'LEGACY_FLOAT',
    NULL,
    "unit",
    "periodStart",
    "periodEnd",
    "fiscalYear",
    "fiscalPeriod",
    "frame",
    "source",
    "sourceUrl",
    "filingForm",
    "accessionNumber",
    "filedAt",
    NULL,
    "retrievedAt",
    "createdAt"
FROM "FinancialObservation";

CREATE TRIGGER "FinancialObservationVersion_immutable_update"
BEFORE UPDATE ON "FinancialObservationVersion"
BEGIN
    SELECT RAISE(ABORT, 'Financial observation versions are immutable.');
END;

CREATE TRIGGER "FinancialObservationVersion_immutable_delete"
BEFORE DELETE ON "FinancialObservationVersion"
BEGIN
    SELECT RAISE(ABORT, 'Financial observation versions are immutable.');
END;

CREATE TRIGGER "FinancialObservation_immutable_update"
BEFORE UPDATE ON "FinancialObservation"
BEGIN
    SELECT RAISE(ABORT, 'Financial observations are immutable; append a source version.');
END;

CREATE TRIGGER "FinancialObservation_immutable_delete"
BEFORE DELETE ON "FinancialObservation"
BEGIN
    SELECT RAISE(ABORT, 'Financial observations are immutable.');
END;

CREATE TRIGGER "NormalizedFinancialMetricRevision_immutable_update"
BEFORE UPDATE ON "NormalizedFinancialMetricRevision"
BEGIN
    SELECT RAISE(ABORT, 'Normalized financial metric revisions are immutable.');
END;

CREATE TRIGGER "FinancialMetricSource_immutable_update"
BEFORE UPDATE ON "FinancialMetricSource"
BEGIN
    SELECT RAISE(ABORT, 'Financial metric provenance links are immutable.');
END;

CREATE TRIGGER "FinancialMetricSource_immutable_delete"
BEFORE DELETE ON "FinancialMetricSource"
BEGIN
    SELECT RAISE(ABORT, 'Financial metric provenance links are immutable.');
END;

CREATE TRIGGER "NormalizedFinancialMetric_identity_immutable"
BEFORE UPDATE OF "financialPeriodId", "metricDefinitionId", "dimensionsKey"
ON "NormalizedFinancialMetric"
BEGIN
    SELECT RAISE(ABORT, 'Normalized financial metric identities are immutable.');
END;

CREATE TRIGGER "NormalizedFinancialMetricRevision_immutable_delete"
BEFORE DELETE ON "NormalizedFinancialMetricRevision"
BEGIN
    SELECT RAISE(ABORT, 'Normalized financial metric revisions are immutable.');
END;

CREATE TRIGGER "NormalizedFinancialMetric_current_revision_insert"
BEFORE INSERT ON "NormalizedFinancialMetric"
WHEN NEW."currentRevisionId" IS NOT NULL
 AND NOT EXISTS (
    SELECT 1
    FROM "NormalizedFinancialMetricRevision" revision
    WHERE revision."id" = NEW."currentRevisionId"
      AND revision."normalizedMetricId" = NEW."id"
 )
BEGIN
    SELECT RAISE(ABORT, 'Current revision must belong to its normalized metric.');
END;

CREATE TRIGGER "NormalizedFinancialMetric_current_revision_update"
BEFORE UPDATE OF "currentRevisionId" ON "NormalizedFinancialMetric"
WHEN NEW."currentRevisionId" IS NOT NULL
 AND NOT EXISTS (
    SELECT 1
    FROM "NormalizedFinancialMetricRevision" revision
    WHERE revision."id" = NEW."currentRevisionId"
      AND revision."normalizedMetricId" = NEW."id"
 )
BEGIN
    SELECT RAISE(ABORT, 'Current revision must belong to its normalized metric.');
END;
