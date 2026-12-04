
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

function createPayloadClient(payload: unknown): SecJsonClient {
  return {
    async getJson<T>() {
      return payload as T;
    },
  };
}

const incompletePayloads: Array<{
  name: string;
  payload: unknown;
}> = [
  {
    name: "missing facts",
    payload: {
      cik: 320193,
      entityName: "Apple Inc.",
    },
  },
  {
    name: "null facts",
    payload: {
      cik: 320193,
      entityName: "Apple Inc.",
      facts: null,
    },
  },
  {
    name: "empty facts",
    payload: {
      cik: 320193,
      entityName: "Apple Inc.",
      facts: {},
    },
  },
  {
    name: "malformed taxonomy",
    payload: {
      cik: 320193,
      entityName: "Apple Inc.",
      facts: {
        "us-gaap": [],
      },
    },
  },
  {
    name: "empty taxonomy observations",
    payload: {
      cik: 320193,
      entityName: "Apple Inc.",
      facts: {
        "us-gaap": {
          Assets: {
            units: {
              USD: [],
            },
          },
        },
      },
    },
  },
  {
    name: "malformed concept units",
    payload: {
      cik: 320193,
      entityName: "Apple Inc.",
      facts: {
        "us-gaap": {
          Assets: {
            units: [],
          },
        },
      },
    },
  },
  {
    name: "malformed fact value",
    payload: {
      cik: 320193,
      entityName: "Apple Inc.",
      facts: {
        "us-gaap": {
          Assets: {
            units: {
              USD: [
                {
                  end: "2026-09-26",
                  val: "not-a-decimal",
                },
              ],
            },
          },
        },
      },
    },
  },
  {
    name: "invalid fact date",
    payload: {
      cik: 320193,
      entityName: "Apple Inc.",
      facts: {
        "us-gaap": {
          Assets: {
            units: {
              USD: [
                {
                  end: "2026-02-31",
                  val: 100,
                },
              ],
            },
          },
        },
      },
    },
  },
];

describe("SecFactsService", () => {
  it("retrieves and extracts company financial facts", async () => {
    const client = createMockClient();
    const service = new SecFactsService(client);

    const result = await service.getFinancialData(
      "0000320193"
    );

    expect(result.entityName).toBe("Apple Inc.");
    expect(result.source).toBe("SEC_EDGAR");
    expect(result.isComplete).toBe(true);
    expect(result.coverageStartDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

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

  it("separates payload completeness from unavailable metrics", async () => {
    const result = await new SecFactsService(
      createMockClient()
    ).getFinancialData("0000320193");

    expect(result.isComplete).toBe(true);
    expect(result.observations.length).toBeGreaterThan(0);
    expect(result.unavailableMetrics).toContain(
      "operatingCashFlow"
    );
    expect(result.unavailableMetrics).toContain("totalDebt");
    expect(result.unavailableMetrics).toContain("ebitda");
    expect(result.unavailableMetrics).toContain("freeCashFlow");
  });

  it("accepts valid IFRS and DEI taxonomy structures", async () => {
    const payload = {
      cik: 320193,
      entityName: "Apple Inc.",
      facts: {
        "ifrs-full": {
          Revenues: {
            label: "Revenue",
            units: {
              USD: [
                {
                  start: "2025-10-01",
                  end: "2026-09-30",
                  val: "123.45",
                  form: "20-F",
                },
              ],
            },
          },
        },
        dei: {
          EntityCommonStockSharesOutstanding: {
            label: "Shares outstanding",
            units: {
              shares: [
                {
                  end: "2026-09-30",
                  val: "1000",
                  form: "20-F",
                },
              ],
            },
          },
        },
      },
    };
    const result = await new SecFactsService(
      createPayloadClient(payload)
    ).getFinancialData("0000320193");

    expect(result.isComplete).toBe(true);
    expect(result.observations).toHaveLength(1);
    expect(result.observations[0]).toMatchObject({
      metric: "revenue",
      taxonomy: "ifrs-full",
      valueDecimal: "123.45",
    });
  });

  it.each(incompletePayloads)(
    "keeps $name facts non-authoritative",
    async ({ payload }) => {
      const result = await new SecFactsService(
        createPayloadClient(payload)
      ).getFinancialData("0000320193");

      expect(result.isComplete).toBe(false);
      expect(result.observations).toHaveLength(0);
      expect(result.limitations).toContain(
        "SEC Company Facts payload is missing or structurally invalid; this import is non-authoritative and existing normalized selections are retained."
      );
    }
  );
});
