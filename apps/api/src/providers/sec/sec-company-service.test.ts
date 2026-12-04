
import { describe, expect, it, vi } from "vitest";
import { SecCompanyService } from "./sec-company-service.js";
import type {
  SecJsonClient,
  SecTickerMap,
} from "./sec-types.js";

function createMockClient(data: SecTickerMap): SecJsonClient {
  return {
    async getJson<T>() {
      return data as T;
    },
  };
}

describe("SecCompanyService", () => {
  it("resolves a ticker to a padded CIK", async () => {
    const client = createMockClient({
      "0": {
        cik_str: 320193,
        ticker: "AAPL",
        title: "Apple Inc.",
      },
    });

    const service = new SecCompanyService(client);

    await expect(
      service.findCompanyByTicker("aapl")
    ).resolves.toEqual({
      cik: "0000320193",
      ticker: "AAPL",
      name: "Apple Inc.",
    });
  });

  it("returns null when a ticker is not found", async () => {
    const service = new SecCompanyService(
      createMockClient({})
    );

    await expect(
      service.findCompanyByTicker("UNKNOWN")
    ).resolves.toBeNull();
  });

  it("rejects an empty ticker", async () => {
    const service = new SecCompanyService(
      createMockClient({})
    );

    await expect(
      service.findCompanyByTicker(" ")
    ).rejects.toThrow("Ticker is required.");
  });

  it("rejects ambiguous ticker matches", async () => {
    const service = new SecCompanyService(
      createMockClient({
        "0": {
          cik_str: 1000001,
          ticker: "TEST",
          title: "Test Company One",
        },
        "1": {
          cik_str: 1000002,
          ticker: "TEST",
          title: "Test Company Two",
        },
      })
    );

    await expect(
      service.findCompanyByTicker("TEST")
    ).rejects.toThrow("multiple SEC matches");
  });
});
