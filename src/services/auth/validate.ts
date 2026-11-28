/** Sign-up / login field rules (same rules as the database in 001_accounts_hv.sql). */

/** 3–20 characters, no "@", no space at the start or end. */
export const USERNAME_RE = /^[^@\s][^@]{1,18}[^@\s]$/u;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 6;

export function checkUsername(u: string): string {
  const v = u.trim();
  if (v.length < 3 || v.length > 20) return "Tên đăng nhập gồm 3–20 ký tự.";
  if (!USERNAME_RE.test(v)) return "Tên đăng nhập không được có dấu @.";
  return "";
}

export function checkEmail(e: string): string {
  return EMAIL_RE.test(e.trim()) ? "" : "Email chưa đúng.";
}

export function checkPassword(p: string): string {
  return p.length >= PASSWORD_MIN ? "" : `Mật khẩu ít nhất ${PASSWORD_MIN} ký tự.`;
}
