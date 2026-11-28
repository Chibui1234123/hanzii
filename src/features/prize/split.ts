/**
 * Prize ranking and tie split (spec §16): rows are ranked by weekly points.
 * A tied group shares the sum of the prize ranks it covers equally, rounded
 * to 1.000đ. Example: two tied first → 250.000đ each, next is third 100.000đ.
 */
import { PRIZE } from "./state";

export interface PrizeRow {
  id: string;
  name: string;
  wp: number;
  vip?: boolean;
}

export interface Ranked extends PrizeRow {
  /** 1-based rank (ties share the best rank of their group) */
  rank: number;
  /** money for this row in đồng (0 if outside the prizes) */
  money: number;
}

const round1000 = (n: number) => Math.round(n / 1000) * 1000;

export function rankPrize(rows: PrizeRow[], amounts = PRIZE.amounts): Ranked[] {
  const sorted = rows.filter((r) => r.wp > 0).sort((a, b) => b.wp - a.wp);
  const out: Ranked[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j < sorted.length && sorted[j].wp === sorted[i].wp) j++;
    const covered = amounts.slice(i, j).reduce((a, b) => a + b, 0);
    const each = covered ? round1000(covered / (j - i)) : 0;
    for (let k = i; k < j; k++) out.push({ ...sorted[k], rank: i + 1, money: each });
    i = j;
  }
  return out;
}
