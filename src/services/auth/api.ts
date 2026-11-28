/**
 * Accounts: sign up with email + username + password, log in with email OR
 * username, log out. Supabase Auth when configured; dev-only local accounts
 * in solo mode. Email confirmation is off (Supabase setting), so a new
 * account can play right away.
 */
import { getSupabase } from "../supabase";
import { ls } from "@/lib/storage";
import { checkOwner } from "../entitlement/owner";
import { pullEnt } from "../entitlement/pull";
import { pullPoints } from "../points";
import { pullProgress, pushProgress } from "../sync";
import { useAuth, type Account } from "./store";
import { switchAccount } from "./switch";
import { devSession, devSignIn, devSignOut, devSignUp } from "./dev-accounts";

const MSG = {
  bad: "Sai email/tên đăng nhập hoặc mật khẩu.",
  taken: "Tên đăng nhập đã có người dùng.",
  emailUsed: "Email này đã có tài khoản.",
  many: "Sai quá nhiều lần. Thử lại sau 15 phút.",
  offline: "Chưa kết nối được máy chủ. Kiểm tra mạng rồi thử lại.",
  confirm: "Tài khoản cần xác nhận email. Hãy tắt “Confirm email” trong Supabase.",
};

const solo = () => !getSupabase() && import.meta.env.DEV;

async function setUser(a: Account | null): Promise<void> {
  if (!a) return useAuth.getState().set({ user: null, ready: true });
  switchAccount(a.id);
  ls.set("nh:uid", a.id); // row id in `hv` and presence = account id
  useAuth.getState().set({ user: a, ready: false });
  // same account on another device: load / merge its saved progress first
  if (await pullProgress(a.id)) return location.reload();
  ls.set("nh:n", a.username); // in-game name = username
  useAuth.getState().set({ ready: true });
  void checkOwner();
  void pullEnt(a.id); // card bought on another device
  void pullPoints(a.id); // points counted on the server (plan 22.2)
}

async function profileOf(id: string, email: string, fallback?: string): Promise<Account> {
  const db = getSupabase()!;
  const { data } = await db.from("profiles").select("username").eq("id", id).maybeSingle();
  return { id, email, username: (data?.username as string) || fallback || email.split("@")[0] };
}

/** Restore the session on page load and follow later changes. */
export async function initAuth(): Promise<void> {
  if (solo()) return void (await setUser(devSession()));
  const db = getSupabase();
  if (!db) return useAuth.getState().set({ ready: true });
  const { data } = await db.auth.getSession();
  const u = data.session?.user;
  await setUser(u && !u.is_anonymous ? await profileOf(u.id, u.email || "") : null);
  db.auth.onAuthStateChange((ev) => {
    if (ev === "SIGNED_OUT") useAuth.getState().set({ user: null });
  });
}

export async function signUp(email: string, username: string, password: string): Promise<void> {
  const em = email.trim().toLowerCase();
  const un = username.trim();
  if (solo()) return setUser(await devSignUp(em, un, password));
  const db = getSupabase();
  if (!db) throw new Error(MSG.offline);
  const free = await db.rpc("username_available", { p_username: un });
  if (!free.error && free.data === false) throw new Error(MSG.taken);
  const { data, error } = await db.auth.signUp({ email: em, password, options: { data: { username: un } } });
  if (error) throw new Error(/registered|exists/i.test(error.message) ? MSG.emailUsed : error.message);
  if (!data.session || !data.user) throw new Error(MSG.confirm);
  await setUser({ id: data.user.id, email: em, username: un });
}

export async function signIn(ident: string, password: string): Promise<void> {
  if (solo()) return setUser(await devSignIn(ident, password));
  const db = getSupabase();
  if (!db) throw new Error(MSG.offline);
  let email = ident.trim().toLowerCase();
  if (!email.includes("@")) {
    const r = await db.rpc("login_email", { p_ident: email, p_password: password });
    if (r.error) throw new Error(/too_many/.test(r.error.message) ? MSG.many : MSG.offline);
    if (!r.data) throw new Error(MSG.bad);
    email = r.data as string;
  }
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw new Error(MSG.bad);
  await setUser(await profileOf(data.user.id, email));
}

/**
 * Log out and reload, so no game state of this account stays in memory.
 * Unsaved progress is uploaded first (while the session still exists), so
 * nothing is lost on another device or when another account logs in here.
 */
export async function signOut(): Promise<void> {
  if (localStorage.getItem("nh:syncDirty") === "1") await Promise.race([pushProgress(), new Promise((r) => setTimeout(r, 5000))]);
  if (solo()) devSignOut();
  else await getSupabase()?.auth.signOut();
  location.reload();
}
