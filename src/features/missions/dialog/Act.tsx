/** Per-step action switch for the mission dialog. */
import { type ReactNode } from "react";
import type { MsStep } from "../data";
import { BuildAct } from "./BuildAct";
import { ChooseAct } from "./ChooseAct";
import { ListenAct } from "./ListenAct";
import { LwAct } from "./LwAct";
import { PayAct } from "./PayAct";
import { SayAct } from "./SayAct";
import { CHECK } from "./styles";
import { type Api } from "./types";

/* ---------- per-step action UIs (msNext branches) ---------- */

export function Act({ s, api, nopy }: { s: MsStep; api: Api; nopy: boolean }) {
  switch (s.k) {
    case "story":
      return (
        <button type="button" autoFocus onClick={api.next} className={CHECK}>
          Tiếp tục
        </button>
      );
    case "lw":
      return <LwAct s={s} api={api} />;
    case "choose":
      return <ChooseAct s={s} api={api} nopy={nopy} />;
    case "build":
      return <BuildAct s={s} api={api} />;
    case "listen":
      return <ListenAct s={s} api={api} />;
    case "pay":
      return <PayAct s={s} api={api} />;
    case "say":
      return <SayAct s={s} api={api} nopy={nopy} />;
    default:
      return null;
  }
}

export const Task = ({ children }: { children: ReactNode }) => <p className="m-0 font-extrabold text-[#3D3E5C]">{children}</p>;
