/**
 * Local Supabase-like Postgres for SQL tests (PGlite, no Docker):
 * - stand-in for Supabase auth: schema `auth`, `auth.users`, `auth.uid()`;
 * - roles `anon`, `authenticated`, `service_role` with Supabase's default grants;
 * - pgcrypto in schema `extensions` (as on Supabase).
 * `freshDb(n)` runs migrations 001…n in order; `db.as(uid)` runs a query as
 * that signed-in user (row-level security on), `db.anon` as a logged-out visitor.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const DIR = join(__dirname, "..", "migrations");

const STUB = `
create schema if not exists auth;
create schema if not exists extensions;
create extension if not exists pgcrypto schema extensions;
do $$ begin
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
exception when duplicate_object then null; end $$;
grant usage on schema public, auth, extensions to anon, authenticated, service_role;
create table auth.users (
  id uuid primary key default gen_random_uuid(), email text unique, encrypted_password text,
  raw_user_meta_data jsonb default '{}'::jsonb, is_anonymous boolean default false,
  created_at timestamptz default now(), last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to public;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
set search_path = public, extensions;
`;

export type Row = Record<string, unknown>;

export interface Db {
  pg: PGlite;
  /** run as the database owner (like the SQL editor) */
  su(sql: string, params?: unknown[]): Promise<Row[]>;
  /** run as a signed-in user */
  as(uid: string, sql: string, params?: unknown[]): Promise<Row[]>;
  /** run as a logged-out visitor */
  anon(sql: string, params?: unknown[]): Promise<Row[]>;
  /** create an account (profile row is made by the 001 trigger) */
  user(username: string, password?: string): Promise<string>;
  /** the error message a query throws, or "" */
  err(p: Promise<unknown>): Promise<string>;
}

/** Migration files 001…`upTo` (e.g. "005"). */
export function migrations(upTo: string): string[] {
  return readdirSync(DIR)
    .filter((f) => /^\d{3}_.*\.sql$/.test(f) && f.slice(0, 3) <= upTo)
    .sort();
}

export async function freshDb(upTo: string): Promise<Db> {
  const pg = new PGlite({ extensions: { pgcrypto } });
  await pg.exec(STUB);
  for (const f of migrations(upTo)) {
    try {
      await pg.exec(readFileSync(join(DIR, f), "utf8"));
    } catch (e) {
      throw new Error(`${f}: ${(e as Error).message}`);
    }
  }
  const run = async (role: string, uid: string, sql: string, params?: unknown[]) => {
    await pg.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role ${role};`);
    try {
      return (await pg.query<Row>(sql, params)).rows;
    } finally {
      await pg.exec("reset role; select set_config('request.jwt.claim.sub', '', false);");
    }
  };
  const db: Db = {
    pg,
    su: async (sql, params) => (await pg.query<Row>(sql, params)).rows,
    as: (uid, sql, params) => run("authenticated", uid, sql, params),
    anon: (sql, params) => run("anon", "", sql, params),
    user: async (username, password = "local-fake-pass") => {
      const r = await pg.query<{ id: string }>(
        `insert into auth.users (email, encrypted_password, raw_user_meta_data)
         values ($1, extensions.crypt($2, extensions.gen_salt('bf')), jsonb_build_object('username', $3::text)) returning id`,
        [`${username.toLowerCase()}@test.local`, password, username],
      );
      return r.rows[0].id;
    },
    err: async (p) => {
      try {
        await p;
        return "";
      } catch (e) {
        return (e as Error).message;
      }
    },
  };
  return db;
}
