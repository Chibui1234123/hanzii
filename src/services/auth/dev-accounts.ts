/**
 * Dev-only local accounts for solo mode (no Supabase): lets the login and
 * sign-up screens be tested on localhost. Never used in production builds.
 * Passwords are stored hashed (SHA-256) in localStorage under `nh:devusers`.
 */
import { ls } from "@/lib/storage";
import type { Account } from "./store";

interface DevUser extends Account {
  hash: string;
}

const KEY = "nh:devusers";
const SESSION = "nh:devsession";

async function sha(p: string): Promise<string> {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(p));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
}

const all = () => ls.getJSON<DevUser[]>(KEY, []) || [];
const strip = ({ hash: _h, ...a }: DevUser): Account => (void _h, a);

export async function devSignUp(email: string, username: string, password: string): Promise<Account> {
  const users = all();
  if (users.some((u) => u.email === email.toLowerCase())) throw new Error("Email này đã có tài khoản.");
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) throw new Error("Tên đăng nhập đã có người dùng.");
  const u: DevUser = { id: crypto.randomUUID(), email: email.toLowerCase(), username, hash: await sha(password) };
  ls.setJSON(KEY, [...users, u]);
  ls.set(SESSION, u.id);
  return strip(u);
}

export async function devSignIn(ident: string, password: string): Promise<Account> {
  const key = ident.trim().toLowerCase();
  const u = all().find((x) => x.email === key || x.username.toLowerCase() === key);
  if (!u || u.hash !== (await sha(password))) throw new Error("Sai email/tên đăng nhập hoặc mật khẩu.");
  ls.set(SESSION, u.id);
  return strip(u);
}

export function devSession(): Account | null {
  const id = ls.get(SESSION);
  const u = id ? all().find((x) => x.id === id) : undefined;
  return u ? strip(u) : null;
}

export const devSignOut = () => ls.remove(SESSION);
