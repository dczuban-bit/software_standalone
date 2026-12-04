import type {
  SecCompanyIdentity,
  SecJsonClient,
  SecTickerExchangeMap,
} from "./sec-types.js";

const SEC_TICKER_EXCHANGE_URL =
  "https://www.sec.gov/files/company_tickers_exchange.json";

/**
 * Convert common internal/input exchange spellings to stable identifiers.
 * Unknown values are normalized conservatively rather than guessed.
 */
export function normalizeSecExchange(exchange: string): string {
  const normalized = exchange
    .trim()
    .toUpperCase()
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ");

  const aliases: Record<string, string> = {
    NASDAQ: "NASDAQ",
    "NASDAQ GS": "NASDAQ",
    "NASDAQ GM": "NASDAQ",
    "NASDAQ CM": "NASDAQ",
    "NASDAQ GLOBAL SELECT MARKET": "NASDAQ",
    "NASDAQ GLOBAL MARKET": "NASDAQ",
    "NASDAQ CAPITAL MARKET": "NASDAQ",
    NYSE: "NYSE",
    "NEW YORK STOCK EXCHANGE": "NYSE",
    "NYSE AMERICAN": "NYSE_AMERICAN",
    NYSEAMERICAN: "NYSE_AMERICAN",
    AMEX: "NYSE_AMERICAN",
    "NYSE ARCA": "NYSE_ARCA",
    ARCA: "NYSE_ARCA",
    CBOE: "CBOE",
    "CBOE BZX": "CBOE",
  };

  return aliases[normalized] ?? normalized.replace(/ /g, "_");
}

function parseTickerExchangeMap(
  response: SecTickerExchangeMap,
): Array<{
  cik: number;
  name: string;
  ticker: string;
  exchange: string;
}> {
  if (
    !response ||
    !Array.isArray(response.fields) ||
    !Array.isArray(response.data)
  ) {
    throw new Error("SEC ticker/exchange directory has an unexpected format.");
  }

  const indexes = {
    cik: response.fields.indexOf("cik"),
    name: response.fields.indexOf("name"),
    ticker: response.fields.indexOf("ticker"),
    exchange: response.fields.indexOf("exchange"),
  };

  if (Object.values(indexes).some((index) => index < 0)) {
    throw new Error("SEC ticker/exchange directory is missing required fields.");
  }

  return response.data.flatMap((row) => {
    const cik = Number(row[indexes.cik]);
    const name = String(row[indexes.name] ?? "").trim();
    const ticker = String(row[indexes.ticker] ?? "").trim().toUpperCase();
    const exchange = String(row[indexes.exchange] ?? "").trim();

    if (!Number.isInteger(cik) || cik <= 0 || !name || !ticker || !exchange) {
      return [];
    }

    return [{ cik, name, ticker, exchange }];
  });
}

export class SecCompanyService {
  private readonly client: SecJsonClient;

  constructor(client: SecJsonClient) {
    this.client = client;
  }

  async findCompanyByTickerAndExchange(
    ticker: string,
    exchange: string,
  ): Promise<SecCompanyIdentity | null> {
    const normalizedTicker = ticker.trim().toUpperCase();
    const normalizedExchange = normalizeSecExchange(exchange);

    if (!normalizedTicker) {
      throw new Error("Ticker is required.");
    }
    if (!normalizedExchange) {
      throw new Error("Exchange is required for SEC company resolution.");
    }

    const directory = await this.client.getJson<SecTickerExchangeMap>(
      SEC_TICKER_EXCHANGE_URL,
    );
    const entries = parseTickerExchangeMap(directory);
    const tickerMatches = entries.filter(
      (entry) => entry.ticker === normalizedTicker,
    );
    const matches = tickerMatches.filter(
      (entry) => normalizeSecExchange(entry.exchange) === normalizedExchange,
    );

    if (matches.length === 0) {
      if (tickerMatches.length > 0) {
        const listedExchanges = [...new Set(
          tickerMatches.map((entry) => entry.exchange),
        )].join(", ");
        throw new Error(
          `SEC ticker ${normalizedTicker} exists, but not on exchange ${exchange}. SEC lists it on: ${listedExchanges}.`,
        );
      }
      return null;
    }

    if (matches.length > 1) {
      throw new Error(
        `Ticker ${normalizedTicker} has multiple SEC matches on ${exchange}. A company CIK must be selected explicitly.`,
      );
    }

    const match = matches[0];
    return {
      cik: String(match.cik).padStart(10, "0"),
      ticker: match.ticker,
      name: match.name,
      exchange: normalizeSecExchange(match.exchange),
    };
  }
}
