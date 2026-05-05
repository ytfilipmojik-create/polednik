import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { FakturoidClient } from "./client";
import { FakturoidError } from "./types";

const cfg = { accountSlug: "almatrans", apiToken: "tok_123" };

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function fetchMock(): ReturnType<typeof vi.fn> {
  return globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
}

describe("FakturoidClient", () => {
  it("uses correct base URL and Bearer auth", async () => {
    fetchMock().mockResolvedValueOnce(
      new Response(JSON.stringify([]), { status: 200 }),
    );
    const client = new FakturoidClient(cfg);
    await client.findSubjectByIco("12345678");
    const call = fetchMock().mock.calls[0]!;
    const url = call[0] as string;
    const init = call[1] as RequestInit;
    expect(url).toBe(
      "https://app.fakturoid.cz/api/v3/accounts/almatrans/subjects.json?registration_no=12345678",
    );
    const headers = init.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer tok_123");
  });

  it("retries on 429 with backoff", async () => {
    fetchMock()
      .mockResolvedValueOnce(new Response("rate", { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }));
    // krátké backoffy ať test neběží 1 s
    const client = new FakturoidClient(cfg, [10]);
    const result = await client.findSubjectByIco("12345678");
    expect(result).toEqual([]);
    expect(fetchMock()).toHaveBeenCalledTimes(2);
  });

  it("throws FakturoidError on 422", async () => {
    fetchMock().mockResolvedValueOnce(
      new Response(JSON.stringify({ errors: { lines: ["invalid"] } }), { status: 422 }),
    );
    const client = new FakturoidClient(cfg);
    await expect(
      client.createInvoice({
        subject_id: 1,
        issued_on: "2026-05-05",
        taxable_fulfillment_due: "2026-05-05",
        due_on: "2026-06-14",
        lines: [],
      }),
    ).rejects.toBeInstanceOf(FakturoidError);
  });
});
