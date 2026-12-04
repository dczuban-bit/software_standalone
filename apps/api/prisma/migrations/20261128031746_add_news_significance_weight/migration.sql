-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_NewsEvaluation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assessmentId" TEXT NOT NULL,
    "newsItemId" TEXT NOT NULL,
    "relevanceScore" REAL,
    "financialImpactScore" REAL,
    "surpriseScore" REAL,
    "overallScore" REAL,
    "significanceWeight" REAL NOT NULL DEFAULT 1.0,
    "urgency" TEXT,
    "rationale" TEXT,
    "evaluatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NewsEvaluation_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "NewsEvaluation_newsItemId_fkey" FOREIGN KEY ("newsItemId") REFERENCES "NewsItem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_NewsEvaluation" ("assessmentId", "evaluatedAt", "financialImpactScore", "id", "newsItemId", "overallScore", "rationale", "relevanceScore", "surpriseScore", "urgency") SELECT "assessmentId", "evaluatedAt", "financialImpactScore", "id", "newsItemId", "overallScore", "rationale", "relevanceScore", "surpriseScore", "urgency" FROM "NewsEvaluation";
DROP TABLE "NewsEvaluation";
ALTER TABLE "new_NewsEvaluation" RENAME TO "NewsEvaluation";
CREATE INDEX "NewsEvaluation_urgency_idx" ON "NewsEvaluation"("urgency");
CREATE UNIQUE INDEX "NewsEvaluation_assessmentId_newsItemId_key" ON "NewsEvaluation"("assessmentId", "newsItemId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
