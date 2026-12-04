export interface SecTickerExchangeMap {
  fields: string[];
  data: Array<[number, string, string, string]>;
}

export interface SecCompanyIdentity {
  cik: string;
  ticker: string;
  name: string;
  exchange: string;
}

export interface SecJsonClient {
  getJson<T>(url: string): Promise<T>;
}
