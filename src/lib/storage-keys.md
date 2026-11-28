# Saved data keys (localStorage) — spec §20

Learning progress is kept in the browser. Switching to a different account on
the same browser clears these (except the device settings marked *device*),
see `services/auth/switch.ts`.

| Key | Content | Spec |
| --- | --- | --- |
| `nh:n`, `nh:c`, `nh:h` | name (= username), shirt colour *device*, hair style *device* | §2 |
| `nh:pts` | total points | §14 |
| `nh:ledger` | award keys already paid (never paid twice) | §14.1 |
| `nh:wk`, `nh:lw` | this week's base, last week's `{wk, wp}` | §14.6, §16 |
| `nh:lv`, `nh:max1–3`, `nh:start…`, `nh:first` | current class, words opened, study day, first day | §15.3 |
| `nh:gt`, `nh:ch`, `nh:ms`, `nh:fr` | lesson progress, Thử thách done, missions done, friendship hearts | §7 |
| `nh:gates` | Thầy Vương gates won | §7.7 |
| `nh:rp` | roleplay stars | §8.3 |
| `nh:wm`, `nh:srs` | "Từ của tôi" boxes, spaced review schedule | §9.1, §15.3 |
| `nh:q:rev`, `nh:q:chat`, `nh:q:gt`, `nh:q:fin` | today's goals done | §15.2 |
| `nh:gm` | streak, freezes, chests, bonus coins, items owned/worn, titles | §15 |
| `nh:cards`, `nh:blitz` | word cards, 60-second challenge record | §15.4 |
| `nh:stats` | days studied, badges, games played, greetings | §14.5 |
| `nh:arcbest`, `nh:arcwk`, `nh:tix`, `nh:spin:<date>` | arcade best, weekly record, tickets, spins used | §13 |
| `nh:arcopen` | arcade opened by the 10.000 rule | §6.4 |
| `nh:gp` | study group | §18.4 |
| `nh:tok`, `nh:greeted` | "bạn mới" token, new learners already greeted | §18.3 |
| `nh:ent` | rights (card, website pass) | §17.2 |
| `nh:fbc`, `nh:fbp`, `nh:fbdisc` | Fanpage clicks by source, invites shown, CAMPUS20 chosen | §17.3 |
| `nh:asl` | owner "view as learner" | §21 |
| `nh:mspy`, `nh:sfx`, `nh:tab`, `nh:acc`, `nh:strokes`, `nh:pstart`, `nh:warm` | mission pinyin *device*, sound *device*, open tab, game accuracy, writing, week start, warm-up | §20 |
| `nh:uid`, `nh:acct` | account id (row id in `hv`), last account on this browser | §18.6 |
| `nh:tuan`, `nh:vipfrz`, `nh:prizeRemind` | school weekly +20 given, card weekly freeze given, prize reminder shown today | §14.6, §15.1, §16 |
| `nh:fl:*`, `nh:gtview` | floor (HSK/Giao tiếp, fixed by GT_ONLY), lesson view | §7.1 |
| `nh:qa`, `nh:qaclock` | test only: no score writes, fake clock (dev) | – |
| `nh:devusers`, `nh:devsession` | dev-only local accounts (solo mode) | – |
