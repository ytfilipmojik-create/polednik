export interface FakturoidSubject {
  id: number;
  custom_id: string | null;
  name: string;
  registration_no: string; // IČO
  vat_no: string | null;   // DIČ
  street: string | null;
  city: string | null;
  zip: string | null;
  country: string | null;
}

export interface FakturoidInvoiceLine {
  name: string;
  quantity: number;
  unit_price: string; // Fakturoid akceptuje string i number; držíme string pro přesnost
  vat_rate: number;   // 0 / 12 / 21
}

export interface FakturoidCreateInvoicePayload {
  subject_id: number;
  issued_on: string;                  // YYYY-MM-DD
  taxable_fulfillment_due: string;   // YYYY-MM-DD
  due_on: string;                     // YYYY-MM-DD
  lines: FakturoidInvoiceLine[];
}

export interface FakturoidInvoice {
  id: number;
  number: string;
  status: "open" | "sent" | "overdue" | "paid" | "cancelled";
  total: string;
  subtotal: string;
  due_on: string;
  issued_on: string;
  taxable_fulfillment_due: string;
  pdf_url: string;
}

export interface FakturoidConfig {
  accountSlug: string;
  apiToken: string;
  /** Volitelný UA pro Fakturoid logy. */
  userAgent?: string;
}

export class FakturoidError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "FakturoidError";
  }
}
