/**
 * Đăng nhập / Đăng ký (account required to enter).
 * Sign up: email + username + password. Log in: email OR username + password.
 */
import { useState, type FormEvent } from "react";
import { signIn, signUp, checkEmail, checkPassword, checkUsername } from "@/services/auth";

type Mode = "login" | "signup";

const field =
  "mb-2.5 w-full rounded-xl border-2 border-[#E4E5F0] bg-white px-3 py-2 text-[15px] outline-none focus:border-[#EA0000]";
const label = "mb-1 block text-left text-[13px] font-semibold text-[#050349]";

export function AuthForm() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [ident, setIdent] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const bad = mode === "signup" ? checkEmail(email) || checkUsername(username) || checkPassword(pw) : !ident.trim() ? "Nhập email hoặc tên đăng nhập." : "";
    if (bad) return setErr(bad);
    setBusy(true);
    setErr("");
    try {
      if (mode === "signup") await signUp(email, username, pw);
      else await signIn(ident, pw);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const tab = (m: Mode, t: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => {
        setMode(m);
        setErr("");
      }}
      className={`flex-1 rounded-full py-1.5 text-[13px] font-bold ${mode === m ? "bg-[#050349] text-white" : "text-[#5C5E80]"}`}
    >
      {t}
    </button>
  );

  return (
    <form onSubmit={submit} noValidate>
      <div role="tablist" className="mb-3 flex gap-1 rounded-full border-2 border-[#E4E5F0] bg-white p-1">
        {tab("login", "Đăng nhập")}
        {tab("signup", "Đăng ký")}
      </div>
      {mode === "signup" ? (
        <>
          <label htmlFor="su-email" className={label}>Email</label>
          <input id="su-email" type="email" autoComplete="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ban@email.com" />
          <label htmlFor="su-user" className={label}>Tên đăng nhập (hiện trong khuôn viên)</label>
          <input id="su-user" autoComplete="username" maxLength={20} className={field} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Ví dụ: Lan Anh" />
        </>
      ) : (
        <>
          <label htmlFor="li-ident" className={label}>Email hoặc tên đăng nhập</label>
          <input id="li-ident" autoComplete="username" className={field} value={ident} onChange={(e) => setIdent(e.target.value)} placeholder="ban@email.com hoặc Lan Anh" />
        </>
      )}
      <label htmlFor="pw" className={label}>Mật khẩu</label>
      <input id="pw" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} className={field} value={pw} onChange={(e) => setPw(e.target.value)} />
      {err && <p role="alert" className="mb-2 text-left text-[13px] font-medium text-[#C8102E]">{err}</p>}
      <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#EA0000] py-2.5 text-[15px] font-bold text-white shadow-md transition hover:bg-[#C80000] disabled:opacity-60">
        {busy ? "Đang xử lý…" : mode === "signup" ? "Tạo tài khoản" : "Đăng nhập"}
      </button>
    </form>
  );
}
