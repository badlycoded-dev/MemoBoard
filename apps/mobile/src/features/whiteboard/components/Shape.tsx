import { G, Ellipse, Line, Polygon, Rect, Text as SText } from "react-native-svg";
import { useBoardTheme } from "./BoardTheme";
import { box, ends, isArrow } from "./model";
import type { WbItem } from "./types";
import { PinShape } from "./PinShape";
import { SIcon, dashOf, styledSpans } from "./ShapeParts";

type ShapeProps = { o: WbItem; m: Map<string, WbItem> };

function ShapeBody({ o, m }: ShapeProps) {
  const T = useBoardTheme();
  const s = { ...o.style, stroke: T.vis(o.style.stroke), tc: T.vis(o.style.tc) },
    b = box(o);
  if (o.kind === "line") {
    const { a, b: e } = ends(o, m);
    return (
      <>
        <Line
          strokeDasharray={dashOf(s.dash)}
          x1={a.x}
          y1={a.y}
          x2={e.x}
          y2={e.y}
          stroke={s.stroke}
          strokeWidth={s.sw}
          strokeLinecap="round"
        />
        {o.text ? (
          <SText
            x={(a.x + e.x) / 2}
            y={(a.y + e.y) / 2 - s.fs}
            fontSize={s.fs}
            fontWeight={s.bold ? "700" : "400"}
            fill={s.tc}
            textAnchor="middle"
          >
            {styledSpans(String(o.text))}
          </SText>
        ) : null}
      </>
    );
  }
  if (o.kind === "tip") {
    const an = { x: o.x + o.w, y: o.y + o.h };
    if (o.hidden) {
      return (
        <>
          <Ellipse cx={an.x} cy={an.y} rx={16} ry={16} fill="#FFF4CC" stroke="#F5B301" strokeWidth={2} />
          <SIcon name="lightbulb-on-outline" x={an.x} y={an.y + 6} size={18} fill="#B7791F" />
        </>
      );
    }
    return (
      <>
        <Line
          x1={an.x}
          y1={an.y}
          x2={o.x + 24}
          y2={o.y + 38}
          stroke="#F5B301"
          strokeWidth={2}
          strokeDasharray="4 4"
        />
        <Ellipse cx={an.x} cy={an.y} rx={7} ry={7} fill="#fff" stroke="#F5B301" strokeWidth={3} />
        <Rect
          x={o.x}
          y={o.y}
          width={190}
          height={44}
          rx={16}
          fill="#FFF4CC"
          stroke="#F5B301"
          strokeWidth={1.5}
        />
        <SIcon name="lightbulb-on-outline" x={o.x + 22} y={o.y + 28} size={18} fill="#B7791F" />
        <SText x={o.x + 40} y={o.y + 27} fontSize={s.fs} fill={s.tc} fontWeight={s.bold ? "700" : "400"}>
          {styledSpans(String(o.text ?? "").slice(0, 22))}
        </SText>
      </>
    );
  }
  if (
    o.kind === "widget" ||
    o.kind === "task" ||
    o.kind === "link" ||
    o.kind === "pin" ||
    o.kind === "image" ||
    o.kind === "code"
  )
    return <PinShape o={o} />;
  const tx = (x: number, y: number) =>
    String(o.text ?? "")
      .split("\n")
      .map((l: string, i: number, a: string[]) => (
        <SText
          key={i}
          x={x}
          y={y + (i - (a.length - 1) / 2) * s.fs * 1.2 + s.fs * 0.35}
          fontSize={s.fs}
          fontWeight={s.bold ? "700" : "400"}
          fill={s.tc}
          textAnchor="middle"
        >
          {styledSpans(l)}
        </SText>
      ));
  if (isArrow(o.kind)) {
    const { a, b: e } = ends(o, m),
      ang = Math.atan2(e.y - a.y, e.x - a.x),
      hl = 8 + s.sw * 2.5,
      head = o.kind !== "line";
    const p = (d: number) => `${e.x - hl * Math.cos(ang + d)},${e.y - hl * Math.sin(ang + d)}`;
    return (
      <>
        <Line
          strokeDasharray={dashOf(s.dash)}
          x1={a.x}
          y1={a.y}
          x2={head ? e.x - hl * 0.6 * Math.cos(ang) : e.x}
          y2={head ? e.y - hl * 0.6 * Math.sin(ang) : e.y}
          stroke={s.stroke}
          strokeWidth={s.sw}
          strokeLinecap="round"
        />
        {head && <Polygon points={`${e.x},${e.y} ${p(-0.45)} ${p(0.45)}`} fill={s.stroke} />}
        {o.text ? tx((a.x + e.x) / 2, (a.y + e.y) / 2 - s.fs) : null}
      </>
    );
  }
  const cp = { stroke: s.stroke, strokeWidth: s.sw, fill: s.fill };
  return (
    <>
      {o.kind === "ellipse" ? (
        <Ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2} rx={b.w / 2} ry={b.h / 2} {...cp} />
      ) : o.kind === "triangle" ? (
        <Polygon points={`${b.x + b.w / 2},${b.y} ${b.x + b.w},${b.y + b.h} ${b.x},${b.y + b.h}`} {...cp} />
      ) : (
        <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={s.r ?? (o.kind === "round" ? 18 : 0)} {...cp} />
      )}
      {o.text ? tx(b.x + b.w / 2, b.y + b.h / 2) : null}
      {o.code ? <SIcon name="code-tags" x={b.x + b.w - 20} y={b.y - 6} size={15} fill="#2848E0" /> : null}
      {o.fileUrl ? <SIcon name="paperclip" x={b.x + b.w - 6} y={b.y - 6} size={15} fill="#667085" /> : null}
    </>
  );
}

/** Draws an item, applying its rotation and mirroring around the box center. */
export function Shape({ o, m }: ShapeProps) {
  const body = <ShapeBody o={o} m={m} />;
  if (isArrow(o.kind) || o.kind === "tip" || !(o.rot || o.flipX || o.flipY)) return body;
  const b = box(o),
    cx = b.x + b.w / 2,
    cy = b.y + b.h / 2;
  const transform = `translate(${cx} ${cy}) rotate(${o.rot ?? 0}) scale(${o.flipX ? -1 : 1} ${o.flipY ? -1 : 1}) translate(${-cx} ${-cy})`;
  return <G transform={transform}>{body}</G>;
}
