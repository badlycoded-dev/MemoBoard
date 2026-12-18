import type { Dispatch, SetStateAction } from "react";
import { strip } from "@/features/whiteboard/components/utils";
import type { Gone } from "./useGone";
import type { HistoryEntry } from "./useHistory";

type Write = (a: any) => Promise<unknown>;

/** A new item or stroke that is still being saved; it is drawn at once and dropped when the server list has it. */
const tmpId = () => "t" + Math.random();

type Deps = {
  board?: { _id: string } | null;
  addS: Write;
  addO: Write;
  rmS: Write;
  rmO: Write;
  push: (e: HistoryEntry) => void;
  gone: Gone;
  sel: string | null;
  setSel: (v: string | null) => void;
  setPend: Dispatch<SetStateAction<any[]>>;
};

/** Creating and deleting board items and strokes, with undo history and instant on-screen feedback. */
export function useBoardWrites({ board, addS, addO, rmS, rmO, push, gone, sel, setSel, setPend }: Deps) {
  const create = async (isS: boolean, data: any) => {
    const tmp = { _id: tmpId(), ...data, isS };
    setPend((v) => [...v, tmp]);
    try {
      const ref = { id: String(await (isS ? addS : addO)({ boardId: board!._id, ...data })) };
      push({ ref, op: "add", s: isS, data });
      return ref;
    } finally {
      setPend((v) => v.filter((x) => x !== tmp));
    }
  };
  const del = (o: any, isS: boolean) => {
    gone.add(o._id);
    push({ ref: { id: o._id }, op: "del", s: isS, data: strip(o) });
    (isS ? rmS : rmO)({ id: o._id });
    if (sel === o._id) setSel(null);
  };

  return { create, del };
}
