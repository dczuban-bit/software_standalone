import { describe, expect, it } from "vitest";
import { normalizeSecExchange, SecCompanyService } from "./sec-company-service.js";
import type { SecJsonClient, SecTickerExchangeMap } from "./sec-types.js";

function createMockClient(data: SecTickerExchangeMap): SecJsonClient {
  return {
    async getJson<T>() {
      return data as T;
    },
  };
}

function directory(rows: Array<[number, string, string, string]>): SecTickerExchangeMap {
  return { fields: ["cik", "name", "ticker", "exchange"], data: rows };
}

describe("SecCompanyService", () => {
  it("resolves ticker and exchange to a padded CIK", async () => {
    const service = new SecCompanyService(createMockClient(directory([
      [320193, "Apple Inc.", "AAPL", "Nasdaq"],
    ])));

    await expect(service.findCompanyByTickerAndExchange("aapl", "NASDAQ")).resolves.toEqual({
      cik: "0000320193",
      ticker: "AAPL",
      name: "Apple Inc.",
      exchange: "NASDAQ",
    });
  });

  it("matches common exchange aliases", async () => {
    expect(normalizeSecExchange("NYSEAMERICAN")).toBe("NYSE_AMERICAN");
    expect(normalizeSecExchange("NYSE Arca")).toBe("NYSE_ARCA");
    expect(normalizeSecExchange("NASDAQ Global Select Market")).toBe("NASDAQ");
  });

  it("returns null when ticker is not in the SEC directory", async () => {
    const service = new SecCompanyService(createMockClient(directory([])));
    await expect(service.findCompanyByTickerAndExchange("UNKNOWN", "NASDAQ")).resolves.toBeNull();
  });

  it("rejects an empty ticker or exchange", async () => {
    const service = new SecCompanyService(createMockClient(directory([])));
    await expect(service.findCompanyByTickerAndExchange(" ", "NASDAQ")).rejects.toThrow("Ticker is required");
    await expect(service.findCompanyByTickerAndExchange("AAPL", " ")).rejects.toThrow("Exchange is required");
  });

  it("rejects a ticker that exists only on a different exchange", async () => {
    const service = new SecCompanyService(createMockClient(directory([
      [320193, "Apple Inc.", "AAPL", "Nasdaq"],
    ])));
    await expect(service.findCompanyByTickerAndExchange("AAPL", "NYSE")).rejects.toThrow("not on exchange NYSE");
  });

  it("rejects ambiguous ticker and exchange matches", async () => {
    const service = new SecCompanyService(createMockClient(directory([
      [1000001, "Test Company One", "TEST", "Nasdaq"],
      [1000002, "Test Company Two", "TEST", "Nasdaq"],
    ])));
    await expect(service.findCompanyByTickerAndExchange("TEST", "NASDAQ")).rejects.toThrow("multiple SEC matches");
  });

  it("rejects malformed SEC directory data", async () => {
    const service = new SecCompanyService(createMockClient({ fields: ["ticker"], data: [] }));
    await expect(service.findCompanyByTickerAndExchange("AAPL", "NASDAQ")).rejects.toThrow("missing required fields");
  });
});
