/**
 * Admin page (plan NowHanzi-admin-analysis-2026-11-29.md, step 1): statistics,
 * learners (read-only), payments, prize review, codes, admin log.
 */
import { useState } from "react";
import { Tabs } from "../ui-bits";
import { OwnerCodes } from "@/components/dialogs/buy/OwnerCodes";
import { Overview } from "./Overview";
import { Users } from "./Users";
import { UserDetail } from "./UserDetail";
import { Payments } from "./Payments";
import { PrizeReview } from "./PrizeReview";
import { AdminLog } from "./AdminLog";

export function AdminPanel() {
  const [t, setT] = useState("stats");
  const [user, setUser] = useState<string | null>(null); // learner opened from the prize tab
  return (
    <div>
      <Tabs
        tabs={[
          ["stats", "Tổng quan"],
          ["users", "Học viên"],
          ["pay", "Thanh toán"],
          ["prize", "Giải tuần"],
          ["codes", "Tạo mã"],
          ["log", "Nhật ký"],
        ]}
        active={t}
        onPick={(k) => {
          setUser(null);
          setT(k);
        }}
      />
      {t === "stats" && <Overview />}
      {t === "users" && <Users />}
      {t === "pay" && <Payments />}
      {t === "prize" && (user ? <UserDetail uid={user} onBack={() => setUser(null)} /> : <PrizeReview onOpenUser={setUser} />)}
      {t === "codes" && <OwnerCodes />}
      {t === "log" && <AdminLog />}
    </div>
  );
}
