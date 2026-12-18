import { Text as SText, TSpan, Rect } from "react-native-svg";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { box } from "./model";
import type { WbItem } from "./types";
import { actionsOf, isChip, isImg } from "./utils";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];
export const dashOf = (d?: string) => (d === "dashed" ? "10 8" : d === "dotted" ? "2 8" : undefined);

/** Material icon drawn inside the SVG canvas (the icon font is loaded by any rendered icon). */
export function SIcon({
  name,
  x,
  y,
  size = 16,
  fill,
}: {
  name: IconName;
  x: number;
  y: number;
  size?: number;
  fill: string;
}) {
  const code = MaterialCommunityIcons.glyphMap[name] as unknown as number;
  if (!code) return null;
  return (
    <SText x={x} y={y} fontFamily="material-community" fontSize={size} fill={fill} textAnchor="middle">
      {String.fromCodePoint(code)}
    </SText>
  );
}

const ACTION_ICON: Record<string, IconName> = {
  delete: "close",
  open: "open-in-new",
  edit: "pencil",
  download: "download",
  copy: "content-copy",
};
const ACTION_COLOR: Record<string, string> = {
  delete: "#F04438",
  open: "#2848E0",
  edit: "#F79009",
  download: "#2848E0",
  copy: "#667085",
};

/** Row of small action buttons (copy / download / edit / delete) in the top-right of a chip or viewer. */
export function ActionStrip({ o, b }: { o: WbItem; b: ReturnType<typeof box> }) {
  const acts = actionsOf(o);
  const cy = isChip(o) ? b.y + b.h / 2 : b.y + 14;
  return (
    <>
      {o.kind === "image" || (o.kind === "pin" && !isChip(o) && isImg(o.file?.name ?? "")) ? (
        <Rect
          x={b.x + b.w - 26 * acts.length - 6}
          y={b.y + 2}
          width={26 * acts.length + 4}
          height={24}
          rx={12}
          fill="#fff"
          opacity={0.85}
        />
      ) : null}
      {acts.map((act, i) => (
        <SIcon
          key={act}
          name={ACTION_ICON[act]}
          x={b.x + b.w - 13 - 26 * i}
          y={cy + 6}
          size={17}
          fill={ACTION_COLOR[act]}
        />
      ))}
    </>
  );
}

export const STYLE_TOKENS = /(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*]+\*|\{#[0-9a-fA-F]{3,8}\|[^}]+\})/;

/** Inline text syntax: **bold**, *italic*, __underline__, ~~strike~~ and {#e4572e|colored}. */
export function styledSpans(text: string) {
  return text
    .split(STYLE_TOKENS)
    .filter(Boolean)
    .map((part, i) => {
      let props: Record<string, string> = {};
      let body = part;
      if (/^\*\*[^*]+\*\*$/.test(part)) {
        props = { fontWeight: "700" };
        body = part.slice(2, -2);
      } else if (/^__[^_]+__$/.test(part)) {
        props = { textDecoration: "underline" };
        body = part.slice(2, -2);
      } else if (/^~~[^~]+~~$/.test(part)) {
        props = { textDecoration: "line-through" };
        body = part.slice(2, -2);
      } else if (/^\*[^*]+\*$/.test(part)) {
        props = { fontStyle: "italic" };
        body = part.slice(1, -1);
      } else {
        const m = part.match(/^\{(#[0-9a-fA-F]{3,8})\|([^}]+)\}$/);
        if (m) {
          props = { fill: m[1] };
          body = m[2];
        }
      }
      return (
        <TSpan key={i} {...props}>
          {body}
        </TSpan>
      );
    });
}
