-- AlterTable
ALTER TABLE "PortfolioSnapshot" ADD COLUMN "accountType" TEXT;
ALTER TABLE "PortfolioSnapshot" ADD COLUMN "cashBalance" REAL;
ALTER TABLE "PortfolioSnapshot" ADD COLUMN "cashCurrency" TEXT;

-- CreateIndex
CREATE INDEX "PortfolioSnapshot_accountType_idx" ON "PortfolioSnapshot"("accountType");
