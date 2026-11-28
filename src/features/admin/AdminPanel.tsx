/** Admin page (plan 22.5–22.6): payments now; learners, prize review and log come in phase C. */
import { useState } from "react";
import { Tabs } from "../ui-bits";
import { OwnerCodes } from "@/components/dialogs/buy/OwnerCodes";
import { Payments } from "./Payments";

export function AdminPanel() {
  const [t, setT] = useState("pay");
  return (
    <div>
      <Tabs
        tabs={[
          ["pay", "Thanh toán"],
          ["codes", "Tạo mã"],
        ]}
        active={t}
        onPick={setT}
      />
      {t === "pay" && <Payments />}
      {t === "codes" && <OwnerCodes />}
    </div>
  );
}
