
import { describe, expect, it, vi } from "vitest";
import { SecFactsService } from "./sec-facts-service.js";
import type { SecJsonClient } from "./sec-types.js";

const mockFacts = {
  cik: 320193,
  entityName: "Apple Inc.",
  facts: {
    "us-gaap": {
      RevenueFromContractWithCustomerExcludingAssessedTax: {
        label: "Revenue",
        units: {
          USD: [
            {
              start: "2025-09-28",
              end: "2026-09-26",
              val: 400000000000,
              fy: 2026,
              fp: "FY",
              form: "10-K",
              filed: "2026-11-01",
              accn: "0000320193-26-000001",
            },
          ],
        },
      },
      NetIncomeLoss: {
        label: "Net Income",
        units: {
          USD: [
            {
              start: "2025-09-28",
              end: "2026-09-26",
              val: 100000000000,
              fy: 2026,
              fp: "FY",
              form: "10-K",
              filed: "2026-11-01",
              accn: "0000320193-26-000001",
            },
          ],
        },
      },
      Assets: {
        label: "Assets",
        units: {
          USD: [
            {
              end: "2026-09-26",
              val: 350000000000,
              fy: 2026,
              fp: "FY",
              form: "10-K",
              filed: "2026-11-01",
              accn: "0000320193-26-000001",
            },
          ],
        },
      },
    },
  },
};

function createMockClient(): SecJsonClient {
  const getJson = vi.fn(async (_url: string) => mockFacts);

  return {
    getJson: getJson as unknown as SecJsonClient["getJson"],
  };
}

describe("SecFactsService", () => {
  it("retrieves and extracts company financial facts", async () => {
    const client = createMockClient();
    const service = new SecFactsService(client);

    const result = await service.getFinancialData(
      "0000320193"
    );

    expect(result.entityName).toBe("Apple Inc.");
    expect(result.source).toBe("SEC_EDGAR");

    expect(result.observations).toHaveLength(3);

    expect(
      result.observations.find(
        (item) => item.metric === "revenue"
      )?.value
    ).toBe(400000000000);

    expect(
      result.observations.find(
        (item) => item.metric === "netIncome"
      )?.value
    ).toBe(100000000000);

    expect(
      result.observations.find(
        (item) => item.metric === "totalAssets"
      )?.start
    ).toBeNull();

    expect(client.getJson).toHaveBeenCalledWith(
      "https://data.sec.gov/api/xbrl/companyfacts/CIK0000320193.json"
    );
  });

  it("preserves filing provenance and units", async () => {
    const service = new SecFactsService(
      createMockClient()
    );

    const result = await service.getFinancialData(
      "0000320193"
    );

    const revenue = result.observations.find(
      (item) => item.metric === "revenue"
    );

    expect(revenue?.unit).toBe("USD");
    expect(revenue?.form).toBe("10-K");
    expect(revenue?.filed).toBe("2026-11-01");
    expect(revenue?.accessionNumber).toBe(
      "0000320193-26-000001"
    );
  });

  it("extracts additional cash flow, operating, working-capital and debt metrics", async () => {
    const client: SecJsonClient = {
      async getJson<T>() {
        return {
          cik: 320193,
          entityName: "Example Corp.",
          facts: {
            "us-gaap": {
              CostOfRevenue: { units: { USD: [{ start: "2025-01-01", end: "2025-12-31", val: 40, form: "10-K", filed: "2026-02-01" }] } },
              ResearchAndDevelopmentExpense: { units: { USD: [{ start: "2025-01-01", end: "2025-12-31", val: 8, form: "10-K", filed: "2026-02-01" }] } },
              PaymentsOfDividendsCommonStock: { units: { USD: [{ start: "2025-01-01", end: "2025-12-31", val: 3, form: "10-K", filed: "2026-02-01" }] } },
              ShortTermDebtCurrent: { units: { USD: [{ end: "2025-12-31", val: 12, form: "10-K", filed: "2026-02-01" }] } },
              LongTermDebtNoncurrent: { units: { USD: [{ end: "2025-12-31", val: 30, form: "10-K", filed: "2026-02-01" }] } },
              AccountsReceivableNetCurrent: { units: { USD: [{ end: "2025-12-31", val: 6, form: "10-K", filed: "2026-02-01" }] } },
            },
          },
        } as T;
      },
    };

    const result = await new SecFactsService(client).getFinancialData("0000320193");
    const metrics = new Set(result.observations.map((item) => item.metric));

    expect(metrics).toContain("costOfRevenue");
    expect(metrics).toContain("researchAndDevelopment");
    expect(metrics).toContain("dividendsPaid");
    expect(metrics).toContain("shortTermDebt");
    expect(metrics).toContain("longTermDebt");
    expect(metrics).toContain("accountsReceivable");
  });

  it("rejects an invalid CIK", async () => {
    const service = new SecFactsService(
      createMockClient()
    );

    await expect(
      service.getFinancialData("123")
    ).rejects.toThrow(
      "SEC CIK must contain exactly 10 digits."
    );
  });

  it("rejects invalid history periods", async () => {
    const service = new SecFactsService(
      createMockClient()
    );

    await expect(
      service.getFinancialData("0000320193", 0)
    ).rejects.toThrow(
      "History years must be an integer between 1 and 20."
    );
  });

  it("reports metrics that are not available", async () => {
    const client: SecJsonClient = {
      async getJson<T>() {
        return {
          cik: 320193,
          entityName: "Apple Inc.",
          facts: {},
        } as T;
      },
    };

    const service = new SecFactsService(client);

    const result = await service.getFinancialData(
      "0000320193"
    );

    expect(result.observations).toHaveLength(0);
    expect(result.unavailableMetrics).toContain(
      "revenue"
    );
    expect(result.unavailableMetrics).toContain(
      "operatingCashFlow"
    );
  });
});
