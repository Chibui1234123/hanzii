/** Joining groups and listing public groups on the Nhà sinh hoạt tables (spec §11.3, §18.4). */
import { usePlayer } from "@/stores/player";
import { usePresence } from "@/stores/presence";
import { toast } from "@/stores/ui";
import { wkId } from "@/lib/helpers";
import { now } from "@/lib/clock";
import { CDT } from "@/game/scenes/geometry-rooms";
import { hasRoom } from "@/services/presence/runtime";
import { GP_MAX, type CommPeer, type GpRow, type HvDoc } from "./types";
import { cuidNow, hasComm } from "./identity";
import { commDocs } from "./sync";
import { GP, gpOwnerDoc, gpSave, gpSet } from "./group";

/** Rows of a group code (presence + shared table). */
export async function gpPeek(code: string): Promise<HvDoc[] | null> {
  if (!hasRoom() || !cuidNow()) return null;
  await new Promise((r) => setTimeout(r, 700));
  return commDocs().filter((d) => d.group_code === code);
}

/** Shared join checks; returns an error text or the owner row. */
function joinCheck(docs: HvDoc[], needPublic: boolean): string | HvDoc | undefined {
  const own = gpOwnerDoc(docs);
  const kick = own?.kicked_members || [];
  const mem = docs.filter((m) => !kick.includes(m.id) && m.id !== cuidNow());
  if (!docs.length) return "Không tìm thấy nhóm với mã này.";
  if (needPublic && (!own || own.group_is_public === 0)) return "Nhóm này đang để riêng tư, cần mã mời của trưởng nhóm.";
  if (kick.includes(cuidNow())) return "Bạn đã được mời ra khỏi nhóm này nên không vào lại được.";
  if (mem.length >= GP_MAX) return `Nhóm đã đủ ${GP_MAX} người.`;
  return own;
}

function joined(code: string, name: string, pub?: boolean): null {
  gpSet({ code, name, owner: false, kick: [], joined: now(), pub });
  gpSave();
  usePlayer.getState().award(`gp:vao:${code}`, 3, "vào nhóm học");
  toast("Đã vào nhóm " + GP.name);
  return null;
}

/** Join by 6-character code → error text, or null on success. */
export async function gpJoinByCode(raw: string): Promise<string | null> {
  const code = String(raw || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) return "Mã gồm 6 chữ hoặc số.";
  if (!hasComm()) return "Nhóm học cần kết nối mạng và đăng nhập.";
  const docs = await gpPeek(code);
  if (!docs) return "Không kết nối được. Thử lại sau nhé.";
  const r = joinCheck(docs, false);
  if (typeof r === "string") return r;
  return joined(code, r?.group_name || "Nhóm học");
}

/** Join a public group shown on a table. */
export async function cdJoin(g: GpRow): Promise<string | null> {
  if (!hasComm()) return "Cần kết nối mạng.";
  const docs = await gpPeek(g.code);
  if (!docs) return "Không kết nối được. Thử lại sau nhé.";
  const r = joinCheck(docs, true);
  if (typeof r === "string") return r;
  return joined(g.code, r?.group_name || g.name, true);
}

export function gpNameOf(code: string): string {
  if (!code) return "";
  if (GP.code === code) return GP.name || "Nhóm học";
  const d = commDocs().find((x) => x.is_group_owner === 1 && x.group_code === code);
  return d?.group_name || "Nhóm học";
}

/** Public groups (and mine) for the round tables, best first. */
export function cdGroups(): GpRow[] {
  const wk = wkId();
  const mine = GP.code;
  const docs = commDocs();
  const others = usePresence.getState().others;
  const rows = docs
    .filter((o) => o.is_group_owner === 1 && o.group_code && (o.group_is_public !== 0 || o.group_code === mine))
    .map((o) => {
      const mem = docs.filter((d) => d.group_code === o.group_code && !o.kicked_members?.includes(d.id));
      const wp = mem.reduce((a, d) => a + (d.week === wk ? Number(d.week_points) || 0 : 0), 0);
      let on = mine === o.group_code ? 1 : 0;
      others.forEach((p) => {
        if ((p as CommPeer).group_code === o.group_code) on++;
      });
      return {
        code: o.group_code,
        name: o.group_name || "Nhóm học",
        member_count: Math.max(1, mem.length),
        week_points: wp,
        online_count: on,
        mine: o.group_code === mine,
        pub: o.group_is_public !== 0,
      };
    });
  rows.sort((a, b) => Number(b.mine) - Number(a.mine) || b.week_points - a.week_points || b.member_count - a.member_count);
  return rows.slice(0, CDT.length);
}
