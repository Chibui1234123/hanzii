/**
 * When the learner returns to this tab, check whether the same account saved
 * progress on another device meanwhile; if so (and nothing here is waiting to
 * upload, and no lesson/game dialog is open) load it and reload once.
 */
import { toast } from "@/stores/ui";
import { currentUser } from "../auth/store";
import { pullProgress, remoteIsNewer } from "./index";
import { dialogOpen } from "./reload";

let hiddenAt = 0;

async function check(): Promise<void> {
  const user = currentUser();
  if (!user || localStorage.getItem("nh:syncDirty") === "1") return;
  if (dialogOpen()) return;
  if (!(await remoteIsNewer(user.id))) return;
  toast("Đang tải tiến độ mới từ thiết bị khác…");
  if (await pullProgress(user.id)) setTimeout(() => location.reload(), 600);
}

if (typeof document !== "undefined")
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") hiddenAt = Date.now();
    else if (Date.now() - hiddenAt > 5000) void check();
  });
