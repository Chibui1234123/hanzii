/**
 * 6-character verification code for a prize winner (spec §16):
 * hash(user id + week code). The learner and the owner compute the same code.
 */
const AL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function verifyCode(uid: string, week: string): string {
  let h = 0x811c9dc5;
  let h2 = 0x01000193;
  for (const ch of uid + "|" + week) {
    const c = ch.codePointAt(0)!;
    h = Math.imul(h ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 + c, 2246822519) >>> 0;
  }
  let o = "";
  for (let i = 0; i < 6; i++) {
    const src = i < 3 ? h : h2;
    o += AL[(src >>> (i % 3) * 5) % 32];
  }
  return o;
}
