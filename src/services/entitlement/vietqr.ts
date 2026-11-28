/** VietQR payload (EMV TLV + CRC16) and bank-transfer note (spec §17.1). */
const tlv = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;

function crc16(t: string): string {
  let c = 65535;
  for (const ch of t) {
    c ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) c = c & 32768 ? ((c << 1) ^ 4129) & 65535 : (c << 1) & 65535;
  }
  return c.toString(16).toUpperCase().padStart(4, "0");
}

export function vietQR(opts: { bin: string; account: string; amount?: number; note?: string }): string {
  const { bin, account, amount, note } = opts;
  const g = tlv("00", "A000000727") + tlv("01", tlv("00", bin) + tlv("01", account)) + tlv("02", "QRIBFTTA");
  let r = tlv("00", "01") + tlv("01", amount ? "12" : "11") + tlv("38", g) + tlv("53", "704");
  if (amount) r += tlv("54", String(Math.round(amount)));
  r += tlv("58", "VN");
  if (note) r += tlv("62", tlv("08", note));
  r += "6304";
  return r + crc16(r);
}

/**
 * Transfer note "NowHanzi + <course name> + <payment code>" (26/11 request; code
 * added 28/11 so the admin can match the bank line to the account, plan 22.5).
 * Bank-safe: no accents, A–Z 0–9, ≤ 50 chars.
 */
export function payNote(course: string, ref = ""): string {
  return ("NowHanzi " + course + (ref ? " " + ref : ""))
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, 50);
}
