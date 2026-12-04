import { describe, expect, it } from "vitest";
import { prisma } from "../../lib/prisma.js";
import { ensureSecMetricCatalog } from "./financial-catalog.js";

describe("ensureSecMetricCatalog", () => {
  it("preserves existing definition and mapping configuration", async () => {
    const mappingWhere = {
      provider_sourceNamespace_sourceMetric_sourceUnit: {
        provider: "SEC_EDGAR",
        sourceNamespace: "us-gaap",
        sourceMetric: "RevenueFromContractWithCustomerExcludingAssessedTax",
        sourceUnit: "*",
      },
    };

    await prisma.$transaction((tx) => ensureSecMetricCatalog(tx));

    const originalDefinition =
      await prisma.financialMetricDefinition.findUniqueOrThrow({
        where: { key: "revenue" },
      });
    const originalMapping =
      await prisma.financialMetricMapping.findUniqueOrThrow({
        where: mappingWhere,
      });
    const alternateDefinition =
      await prisma.financialMetricDefinition.findUniqueOrThrow({
        where: { key: "debt" },
        select: { id: true },
      });

    try {
      await prisma.$transaction(async (tx) => {
        await tx.financialMetricDefinition.update({
          where: { id: originalDefinition.id },
          data: {
            displayName: "Configured revenue",
            expectedPeriodKind: "INSTANT",
            valueKind: "SHARE_COUNT",
            canonicalUnit: "shares",
            signConvention: "CUSTOM_SIGN",
          },
        });
        await tx.financialMetricMapping.update({
          where: { id: originalMapping.id },
          data: {
            metricDefinitionId: alternateDefinition.id,
            dimensionsKey: '{"scope":"custom"}',
            dimensionMappingJson: '{"providerAxis":"canonical"}',
            providerPriority: 9,
            mappingPriority: 42,
            isActive: false,
          },
        });

        await ensureSecMetricCatalog(tx);

        const definition =
          await tx.financialMetricDefinition.findUniqueOrThrow({
            where: { key: "revenue" },
          });
        const mapping =
          await tx.financialMetricMapping.findUniqueOrThrow({
            where: mappingWhere,
          });

        expect(definition).toMatchObject({
          displayName: "Configured revenue",
          expectedPeriodKind: "INSTANT",
          valueKind: "SHARE_COUNT",
          canonicalUnit: "shares",
          signConvention: "CUSTOM_SIGN",
        });
        expect(mapping).toMatchObject({
          metricDefinitionId: alternateDefinition.id,
          dimensionsKey: '{"scope":"custom"}',
          dimensionMappingJson: '{"providerAxis":"canonical"}',
          providerPriority: 9,
          mappingPriority: 42,
          isActive: false,
        });
      });
    } finally {
      await prisma.$transaction(async (tx) => {
        await tx.financialMetricDefinition.update({
          where: { id: originalDefinition.id },
          data: {
            displayName: originalDefinition.displayName,
            expectedPeriodKind: originalDefinition.expectedPeriodKind,
            valueKind: originalDefinition.valueKind,
            canonicalUnit: originalDefinition.canonicalUnit,
            signConvention: originalDefinition.signConvention,
          },
        });
        await tx.financialMetricMapping.update({
          where: { id: originalMapping.id },
          data: {
            metricDefinitionId: originalMapping.metricDefinitionId,
            dimensionsKey: originalMapping.dimensionsKey,
            dimensionMappingJson: originalMapping.dimensionMappingJson,
            providerPriority: originalMapping.providerPriority,
            mappingPriority: originalMapping.mappingPriority,
            isActive: originalMapping.isActive,
          },
        });
      });
    }
  });
});
