import { segD, strip } from "@/components/whiteboard/utils";
import type { Pt } from "@/components/whiteboard/model";
import type { GestureCtx } from "./useGestures";

/** Tools that work on already drawn strokes: eraser, "cut" (splits strokes) and pipette (picks a colour). */
export function useStrokeTools(ctx: GestureCtx) {
  const { addS, board, cfg, del, gone, push, rmS, setCfg, setPend, setTool, strokes, top } = ctx;
  const erase = (p: Pt) => {
    const r = cfg.eraser.width;
    for (const s of strokes) {
      if (s.isS || gone.current.has(s._id)) continue;
      for (let i = 0; i < s.points.length; i += 2)
        if (Math.hypot(s.points[i] - p.x, s.points[i + 1] - p.y) < r + s.width / 2) {
          del(s, true);
          break;
        }
    }
  };
  const cut = async (path: number[], r: number) => {
    const E: Pt[] = [];
    for (let i = 0; i < path.length; i += 2) E.push({ x: path[i], y: path[i + 1] });
    const near = (x: number, y: number) => E.some((e, i) => segD({ x, y }, e, E[i + 1] ?? e) < r);
    const items: any[] = [],
      pieces: any[] = [];
    for (const s of strokes) {
      if (s.isS || gone.current.has(s._id)) continue;
      const runs: number[][] = [[]];
      let hitAny = false;
      for (let i = 0; i < s.points.length; i += 2) {
        if (near(s.points[i], s.points[i + 1])) {
          hitAny = true;
          runs.push([]);
        } else runs[runs.length - 1].push(s.points[i], s.points[i + 1]);
      }
      if (!hitAny) continue;
      gone.current.add(s._id);
      rmS({ id: s._id });
      items.push({ ref: { id: s._id }, op: "del", s: true, data: strip(s) });
      runs.forEach((run) => run.length >= 4 && pieces.push({ ...strip(s), points: run }));
    }
    if (!items.length) return;
    const tmps = pieces.map((d) => ({ _id: "t" + Math.random(), ...d, isS: true }));
    setPend((v: any[]) => [...v, ...tmps]);
    try {
      for (const d of pieces)
        items.push({
          ref: { id: String(await addS({ boardId: board!._id, ...d })) },
          op: "add",
          s: true,
          data: d,
        });
    } finally {
      setPend((v: any[]) => v.filter((x: any) => !tmps.includes(x)));
    }
    push({ op: "batch", items });
  };
  const pipette = (p: Pt) => {
    let best: string | null = null,
      bd = 12;
    for (const s of strokes) {
      if (s.isS) continue;
      for (let i = 0; i < s.points.length - 2; i += 2) {
        const d = segD(p, { x: s.points[i], y: s.points[i + 1] }, { x: s.points[i + 2], y: s.points[i + 3] });
        if (d < bd) {
          bd = d;
          best = s.color;
        }
      }
    }
    const o = top(p);
    if (o && !best) best = o.style.fill && o.style.fill !== "none" ? o.style.fill : o.style.stroke;
    if (best) {
      setCfg({ ...cfg, pen: { ...cfg.pen, color: best } });
      setTool("pen");
    }
  };

  return { erase, cut, pipette };
}
