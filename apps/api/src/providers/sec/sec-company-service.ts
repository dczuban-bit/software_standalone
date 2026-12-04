
import type {
  SecCompanyIdentity,
  SecJsonClient,
  SecTickerMap,
} from "./sec-types.js";

const SEC_TICKER_MAP_URL =
  "https://www.sec.gov/files/company_tickers.json";

export class SecCompanyService {
  constructor(private readonly client: SecJsonClient) {}

  async findCompanyByTicker(
    ticker: string
  ): Promise<SecCompanyIdentity | null> {
    const normalizedTicker = ticker.trim().toUpperCase();

    if (!normalizedTicker) {
      throw new Error("Ticker is required.");
    }

    const tickerMap =
      await this.client.getJson<SecTickerMap>(
        SEC_TICKER_MAP_URL
      );

    const matches = Object.values(tickerMap).filter(
      (entry) =>
        entry.ticker.trim().toUpperCase() ===
        normalizedTicker
    );

    if (matches.length === 0) {
      return null;
    }

    if (matches.length > 1) {
      throw new Error(
        `Ticker ${normalizedTicker} has multiple SEC matches. A company CIK must be selected explicitly.`
      );
    }

    const match = matches[0];

    return {
      cik: String(match.cik_str).padStart(10, "0"),
      ticker: match.ticker.toUpperCase(),
      name: match.title,
    };
  }
}
