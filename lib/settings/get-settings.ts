import { createServerSupabase } from "@/lib/supabase/server";
import { decryptToken } from "@/lib/crypto/aes";
import type { FakturoidConfig } from "@/lib/fakturoid/types";

export class SettingsMissingError extends Error {
  constructor(field: string) {
    super(`Settings field is missing: ${field}. Vyplň v sekci Nastavení.`);
    this.name = "SettingsMissingError";
  }
}

export async function getFakturoidConfig(): Promise<FakturoidConfig> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("settings")
    .select("fakturoid_account_slug, fakturoid_api_token")
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data?.fakturoid_account_slug) throw new SettingsMissingError("fakturoid_account_slug");
  if (!data?.fakturoid_api_token) throw new SettingsMissingError("fakturoid_api_token");

  const apiToken = decryptToken(data.fakturoid_api_token, process.env.ENCRYPTION_KEY!);

  return {
    accountSlug: data.fakturoid_account_slug,
    apiToken,
  };
}
