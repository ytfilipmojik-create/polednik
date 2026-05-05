import {
  type FakturoidConfig,
  type FakturoidCreateInvoicePayload,
  type FakturoidInvoice,
  type FakturoidSubject,
  FakturoidError,
} from "./types";

const DEFAULT_RETRY_DELAYS_MS = [1000, 3000, 10000];

export class FakturoidClient {
  private readonly base: string;
  private readonly headers: Headers;
  private readonly retries: number[];

  constructor(cfg: FakturoidConfig, retries: number[] = DEFAULT_RETRY_DELAYS_MS) {
    this.base = `https://app.fakturoid.cz/api/v3/accounts/${cfg.accountSlug}`;
    this.headers = new Headers({
      Authorization: `Bearer ${cfg.apiToken}`,
      "Content-Type": "application/json",
      "User-Agent": cfg.userAgent ?? "Almatrans-Polednik/1.0 (filipmojik@gmail.com)",
    });
    this.retries = retries;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const init: RequestInit = { method, headers: this.headers };
    if (body !== undefined) init.body = JSON.stringify(body);

    for (let attempt = 0; attempt <= this.retries.length; attempt++) {
      const res = await fetch(`${this.base}${path}`, init);

      if (res.ok) {
        if (res.status === 204) return undefined as T;
        const text = await res.text();
        return text ? (JSON.parse(text) as T) : (undefined as T);
      }

      const transient = res.status === 429 || res.status >= 500;
      if (transient && attempt < this.retries.length) {
        await new Promise((r) => setTimeout(r, this.retries[attempt]));
        continue;
      }

      const errBody = await res.text();
      let parsed: unknown = errBody;
      try {
        parsed = JSON.parse(errBody);
      } catch {
        // not JSON — keep raw text
      }
      throw new FakturoidError(
        res.status,
        `Fakturoid ${method} ${path} → ${res.status}`,
        parsed,
      );
    }
    throw new FakturoidError(0, `Fakturoid ${method} ${path}: retries exhausted`);
  }

  findSubjectByIco(ico: string): Promise<FakturoidSubject[]> {
    return this.request<FakturoidSubject[]>(
      "GET",
      `/subjects.json?registration_no=${encodeURIComponent(ico)}`,
    );
  }

  createSubject(payload: { registration_no: string; name?: string }): Promise<FakturoidSubject> {
    return this.request<FakturoidSubject>("POST", "/subjects.json", payload);
  }

  createInvoice(payload: FakturoidCreateInvoicePayload): Promise<FakturoidInvoice> {
    return this.request<FakturoidInvoice>("POST", "/invoices.json", payload);
  }

  async getInvoicePdf(invoiceId: number): Promise<ArrayBuffer> {
    const res = await fetch(`${this.base}/invoices/${invoiceId}/download.pdf`, {
      headers: this.headers,
    });
    if (!res.ok) {
      throw new FakturoidError(res.status, "PDF download failed");
    }
    return res.arrayBuffer();
  }
}
