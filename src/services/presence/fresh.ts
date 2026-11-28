/**
 * One-off events (emote, speech, greeting, cheer) arrive twice — broadcast and
 * presence — and presence can lag or briefly drop/re-add a player. Remember the
 * newest time per sender + kind (outside the player object) so each event plays
 * once. The first sight of a sender only records, so old events never replay.
 */
const last = new Map<string, number>();

export function isFresh(sender: string, kind: string, t: unknown): boolean {
  const k = `${sender}|${kind}`;
  const v = Number(t) || 0;
  const prev = last.get(k);
  if (prev === undefined) {
    last.set(k, v);
    return false;
  }
  if (v <= prev) return false;
  last.set(k, v);
  return true;
}
