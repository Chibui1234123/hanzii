/**
 * Entry screen (spec §2, account required): logo, turning avatar preview,
 * tagline; logged out → Đăng nhập / Đăng ký; logged in → hair pick +
 * "Vào trung tâm" with the username as the in-game name.
 */
import { useEffect, useState } from "react";
import { COLORS } from "@/types/player";
import { usePlayer } from "@/stores/player";
import { ls } from "@/lib/storage";
import { speak } from "@/services/tts";
import { asset } from "@/lib/utils";
import { C } from "@/config/campus";
import { initAuth, signOut, useAuth } from "@/services/auth";
import { AvatarPreview } from "./AvatarPreview";
import { AuthForm } from "./AuthForm";

const HAIRS = ["Tóc ngắn", "Tóc dài", "Tóc xoăn", "Tóc buộc"];

export function Gate() {
  const entered = usePlayer((s) => s.entered);
  const join = usePlayer((s) => s.join);
  const { ready, user } = useAuth();
  const [hair, setHair] = useState(() => {
    const h = Number(ls.get("nh:h"));
    return [0, 1, 2, 3].includes(h) ? h : Math.floor(Math.random() * 4);
  });
  const [color] = useState(ls.get("nh:c") || COLORS[Math.floor(Math.random() * COLORS.length)]);

  useEffect(() => {
    void initAuth();
  }, []);

  if (entered) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#3F6B33]/95 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[360px] rounded-2xl border-2 border-[#E2B14A]/60 bg-[#FFF8EC] p-6 text-center shadow-2xl">
        <div className="mb-3 flex items-center justify-center gap-2">
          <img src={asset("assets/logo.png")} alt="" className="h-10 w-10" />
          <img src={asset("assets/chu-nowhanzi-nen-sang.png")} alt="NowHanzi" className="h-7" />
        </div>
        <AvatarPreview hair={hair} name={user?.username || ""} />
        <p className="mb-3 text-[13px] font-medium text-[#5C5E80]">{C.tagline}</p>
        {!ready ? (
          <p className="py-6 text-[13px] text-[#8A8FA8]">Đang tải…</p>
        ) : !user ? (
          <AuthForm />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ls.set("nh:h", String(hair));
              join(user.username.slice(0, 20), color, hair);
              speak("你好");
            }}
          >
            <p className="mb-3 text-[14px] text-[#050349]">
              Xin chào <b>{user.username}</b>
            </p>
            <span className="mb-1 block text-left text-[13px] font-semibold text-[#050349]">Kiểu tóc</span>
            <div className="mb-4 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Kiểu tóc">
              {HAIRS.map((t, i) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={i === hair}
                  onClick={() => setHair(i)}
                  className={`min-h-[44px] rounded-lg border-2 px-1 py-1.5 text-[12px] font-medium ${
                    i === hair ? "border-[#EA0000] bg-[#EA0000]/10 text-[#A61E22]" : "border-[#E4E5F0] bg-white text-[#5C5E80]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#EA0000] py-2.5 text-[15px] font-bold text-white shadow-md transition hover:bg-[#C80000]">
              Vào trung tâm
            </button>
            <button type="button" onClick={() => void signOut()} className="mt-2 text-[12px] font-semibold text-[#5C5E80] underline">
              Đăng xuất ({user.email})
            </button>
          </form>
        )}
        <p className="mt-3 text-[11px] text-[#8A8FA8]">Mọi người trong khuôn viên sẽ thấy tên và nhân vật của bạn.</p>
      </div>
    </div>
  );
}
