/**
 * Live checks against the real Supabase project, as a browser would do them:
 * public key + the two QA test accounts (never the service key).
 *   node --env-file=.env supabase/tests/live/run.mjs 005
 * Each step file exports `checks(ctx)` → list of [name, async fn] (throw = fail).
 */
import { createClient } from "@supabase/supabase-js";

const URL = process.env.VITE_SUPABASE_URL;
const KEY = process.env.VITE_SUPABASE_ANON_KEY;
const step = process.argv[2] || "005";

const client = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
async function login(email) {
  const c = client();
  const { data, error } = await c.auth.signInWithPassword({ email, password: process.env.QA_PASSWORD });
  if (error) throw new Error(`login ${email}: ${error.message}`);
  return { c, uid: data.user.id };
}

export const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

const ctx = { anon: client(), qa1: await login(process.env.QA1_EMAIL), qa2: await login(process.env.QA2_EMAIL), expect };
const { checks } = await import(`./${step}.mjs`);
let fail = 0;
for (const [name, fn] of checks(ctx)) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
  } catch (e) {
    fail++;
    console.log(`  ✗ ${name}\n      ${e.message}`);
  }
}
console.log(fail ? `\n${fail} FAILED` : "\nall passed");
process.exit(fail ? 1 : 0);
