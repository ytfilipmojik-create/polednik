// Sign in to Supabase as a given user and print the SSR cookie value.
// Used for end-to-end smoke tests against a running `npm run dev`.
//
// Usage: node scripts/auth-probe.mjs <email> <password>
// Then:  curl -H "Cookie: $(node scripts/auth-probe.mjs $EMAIL $PWD)" http://localhost:3000/
//
// Reads NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY from .env.local.

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const [, , email, password] = process.argv;
if (!email || !password) {
  console.error("Usage: node scripts/auth-probe.mjs <email> <password>");
  process.exit(1);
}

const env = Object.fromEntries(
  readFileSync(resolve(process.cwd(), ".env.local"), "utf8")
    .split("\n")
    .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);
const { data, error } = await supabase.auth.signInWithPassword({ email, password });
if (error) {
  console.error("Sign-in failed:", error.message);
  process.exit(1);
}

const ref = new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(".")[0];
const cookieName = `sb-${ref}-auth-token`;
const cookieValue =
  "base64-" +
  Buffer.from(
    JSON.stringify({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_in: data.session.expires_in,
      expires_at: data.session.expires_at,
      token_type: data.session.token_type,
      user: data.user,
    }),
  ).toString("base64");
console.log(`${cookieName}=${cookieValue}`);
