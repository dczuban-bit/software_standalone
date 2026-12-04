
export interface SecTickerEntry {
  cik_str: number;
  ticker: string;
  title: string;
}

export type SecTickerMap = Record<string, SecTickerEntry>;

export interface SecCompanyIdentity {
  cik: string;
  ticker: string;
  name: string;
}

export interface SecJsonClient {
  getJson<T>(url: string): Promise<T>;
}
