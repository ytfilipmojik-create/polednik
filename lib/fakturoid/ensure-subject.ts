import type { FakturoidClient } from "./client";
import { createServerSupabase } from "@/lib/supabase/server";

interface Result {
  fakturoidSubjectId: number;
  customerId: string; // uuid v naší DB
  name: string;
}

export async function ensureSubjectByIco(
  client: FakturoidClient,
  ico: string,
  fallbackName?: string,
): Promise<Result> {
  const supabase = await createServerSupabase();

  // 1) lokální cache
  const cached = await supabase
    .from("customers")
    .select("id, name, fakturoid_subject_id")
    .eq("ico", ico)
    .maybeSingle();

  if (cached.data?.fakturoid_subject_id) {
    return {
      fakturoidSubjectId: cached.data.fakturoid_subject_id,
      customerId: cached.data.id,
      name: cached.data.name,
    };
  }

  // 2) Fakturoid lookup
  const subjects = await client.findSubjectByIco(ico);
  let subject = subjects[0] ?? null;

  // 3) neexistuje → vytvoř
  if (!subject) {
    const createPayload: { registration_no: string; name?: string } = {
      registration_no: ico,
    };
    if (fallbackName !== undefined) createPayload.name = fallbackName;
    subject = await client.createSubject(createPayload);
  }

  // 4) upsert do customers
  const upsert = await supabase
    .from("customers")
    .upsert(
      {
        ico,
        fakturoid_subject_id: subject.id,
        name: subject.name,
        last_synced_at: new Date().toISOString(),
      },
      { onConflict: "ico" },
    )
    .select("id")
    .single();
  if (upsert.error || !upsert.data) {
    throw new Error(`Customer cache upsert failed: ${upsert.error?.message}`);
  }

  return {
    fakturoidSubjectId: subject.id,
    customerId: upsert.data.id,
    name: subject.name,
  };
}
