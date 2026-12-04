import "dotenv/config";
import { isLosslessNumber, parse } from "lossless-json";

const SEC_MINIMUM_REQUEST_INTERVAL_MS = 150;

export interface SecClientOptions {
  userAgent?: string;
  fetchImpl?: typeof fetch;
  minimumRequestIntervalMs?: number;
}

export interface SecClient {
  getJson<T>(url: string): Promise<T>;
}

export function parseSecJson<T>(text: string): T {
  return parse(
    text,
    (_key, value) => {
      if (!isLosslessNumber(value)) return value;

      const exactValue = value.toString();

      if (_key === "val") return exactValue;

      const numericValue = Number(exactValue);

      return Number.isSafeInteger(numericValue)
        ? numericValue
        : exactValue;
    },
  ) as T;
}

export function createSecClient(
  options: SecClientOptions = {}
): SecClient {
  const userAgent =
    options.userAgent ?? process.env.SEC_USER_AGENT;

  if (!userAgent?.trim()) {
    throw new Error(
      "SEC_USER_AGENT is required. Set it to your application name and a real contact email."
    );
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const minimumInterval =
    options.minimumRequestIntervalMs ??
    SEC_MINIMUM_REQUEST_INTERVAL_MS;

  let lastRequestAt = 0;
  let requestQueue: Promise<void> = Promise.resolve();

  async function waitForRequestSlot(): Promise<void> {
    const previous = requestQueue;

    let release!: () => void;

    requestQueue = new Promise<void>((resolve) => {
      release = resolve;
    });

    await previous;

    try {
      const elapsed = Date.now() - lastRequestAt;
      const remaining = minimumInterval - elapsed;

      if (remaining > 0) {
        await new Promise((resolve) =>
          setTimeout(resolve, remaining)
        );
      }

      lastRequestAt = Date.now();
    } finally {
      release();
    }
  }

  return {
    async getJson<T>(url: string): Promise<T> {
      const parsedUrl = new URL(url);

      const allowedHosts = [
        "www.sec.gov",
        "data.sec.gov",
      ];

      if (!allowedHosts.includes(parsedUrl.hostname)) {
        throw new Error(
          `SEC client does not allow requests to ${parsedUrl.hostname}.`
        );
      }

      await waitForRequestSlot();

      const response = await fetchImpl(url, {
        method: "GET",
        headers: {
          "User-Agent": userAgent,
          Accept: "application/json",
          "Accept-Encoding": "gzip, deflate",
        },
      });

      if (!response.ok) {
        throw new Error(
          `SEC request failed: HTTP ${response.status} ${response.statusText}`
        );
      }

      return parseSecJson<T>(await response.text());
    },
  };
}
