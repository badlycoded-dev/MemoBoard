import { Image as SvgImage, Rect, Text as SText } from "react-native-svg";
import { useBoardTheme } from "./BoardTheme";
import { box } from "./model";
import type { WbItem } from "./types";
import { ActionStrip, SIcon } from "./ShapeParts";
import { widgetDef } from "./widgets/registry";
import { hostOf, isAudio, isPdf, isVideo, fileIcon, isChip, isImg, isTextFile } from "./utils";

/** Widgets, links, file chips, media frames, images and code snippets (everything that is a pin-like card). */
export function PinShape({ o }: { o: WbItem }) {
  const T = useBoardTheme();
  const s = { ...o.style, stroke: T.vis(o.style.stroke), tc: T.vis(o.style.tc) },
    b = box(o);
  if (o.kind === "widget") {
    // Card frame + title; the live content is drawn by the media overlay (see MediaLayer).
    const def = widgetDef(o.text);
    return (
      <>
        <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={14} fill="#fff" stroke="#D0D5DD" />
        <SIcon name={def?.icon ?? "widgets-outline"} x={b.x + 18} y={b.y + 14 + 7} size={20} fill="#2848E0" />
        <SText x={b.x + 38} y={b.y + 14 + 5} fontSize={13} fill="#344054">
          {`| ${def?.label ?? "Widget"}`}
        </SText>
      </>
    );
  }
  if (o.kind === "task") {
    // a link to a task of the task board: shows its current title and whether it is done
    const done = o.taskStatus === "done",
      gone = o.taskStatus === "gone",
      my = b.y + b.h / 2,
      max = Math.max(6, Math.floor((b.w - 120) / 7)),
      title: string = gone ? "Task removed" : (o.taskTitle ?? o.text ?? "Task");
    return (
      <>
        <Rect
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={b.h / 2}
          fill={done ? "#E7F6EC" : "#F2F4F7"}
          stroke={done ? "#2DA44E" : "#D0D5DD"}
        />
        <SIcon
          name={done ? "check-circle" : "format-list-checks"}
          x={b.x + 18}
          y={my + 7}
          size={20}
          fill={done ? "#2DA44E" : "#2848E0"}
        />
        <SText x={b.x + 42} y={my + 5} fontSize={13} fill={gone ? "#98A2B3" : "#344054"}>
          {title.length > max ? title.slice(0, max - 1) + "…" : title}
        </SText>
        <ActionStrip o={o} b={b} />
      </>
    );
  }
  if (o.kind === "link") {
    const chip = isChip(o);
    const my = chip ? b.y + b.h / 2 : b.y + 14;
    return (
      <>
        <Rect
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={s.r ?? (chip ? b.h / 2 : 14)}
          fill={chip ? "#F2F4F7" : "#fff"}
          stroke="#D0D5DD"
        />
        <SIcon name="link-variant" x={b.x + 18} y={my + 7} size={20} fill="#2848E0" />
        <SText x={b.x + 38} y={my + 5} fontSize={13} fill="#344054">
          {`| ${hostOf(o.url).slice(0, Math.max(6, Math.floor((b.w - 130) / 7)))}`}
        </SText>
        <ActionStrip o={o} b={b} />
      </>
    );
  }
  if (isChip(o)) {
    const name: string = o.file?.name ?? "file";
    const my = b.y + b.h / 2;
    const maxChars = Math.max(6, Math.floor((b.w - 120) / 7));
    return (
      <>
        <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={s.r ?? b.h / 2} fill="#F2F4F7" stroke="#D0D5DD" />
        <SText x={b.x + 14} y={my + 7} fontSize={20}>
          {fileIcon(name)}
        </SText>
        <SText x={b.x + 42} y={my + 5} fontSize={13} fill="#344054">
          {`| ${name.length > maxChars ? name.slice(0, maxChars - 1) + "…" : name}`}
        </SText>
        <ActionStrip o={o} b={b} />
      </>
    );
  }
  if (
    o.kind === "pin" &&
    (isAudio(o.file?.name ?? "") || isVideo(o.file?.name ?? "") || isPdf(o.file?.name ?? ""))
  ) {
    const audio = isAudio(o.file?.name ?? "") || isPdf(o.file?.name ?? "");
    const name: string = o.file?.name ?? "";
    return (
      <>
        <Rect
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={s.r ?? 14}
          fill={audio ? "#F2F4F7" : "#101828"}
          stroke="#D0D5DD"
        />
        <SText x={b.x + 10} y={b.y + 17} fontSize={12} fill={audio ? "#344054" : "#fff"}>
          {name.length > 24 ? name.slice(0, 23) + "…" : name}
        </SText>
        <ActionStrip o={o} b={b} />
      </>
    );
  }
  if (o.kind === "image" || (o.kind === "pin" && isImg(o.file?.name ?? "")))
    return (
      <>
        <SText x={b.x} y={b.y - 6} fontSize={11} fill="#667085">
          {o.file?.name}
        </SText>
        {o.fileUrl ? (
          <SvgImage
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            href={{ uri: o.fileUrl }}
            preserveAspectRatio="xMidYMid slice"
          />
        ) : (
          <Rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#F2F4F7" />
        )}
        <Rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke="#D0D5DD" />
        <ActionStrip o={o} b={b} />
      </>
    );
  if (o.kind === "code" || (o.kind === "pin" && isTextFile(o.file?.name ?? ""))) {
    const lines = String(o.code ?? "").split("\n"),
      n = Math.max(1, Math.floor((b.h - 30) / 14)),
      mc = Math.max(4, Math.floor((b.w - 40) / 6.6));
    return (
      <>
        <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill="#F9FAFB" stroke="#98A2B3" />
        <Rect x={b.x} y={b.y} width={b.w} height={24} rx={8} fill="#E4E7EC" />
        <SText x={b.x + 10} y={b.y + 16} fontSize={11} fill={T.text}>
          {o.kind === "pin" ? o.file?.name : (o.text ?? "snippet")}
        </SText>
        <ActionStrip o={o} b={b} />
        {lines.slice(0, n).map((l: string, i: number) => (
          <SText
            key={i}
            x={b.x + 8}
            y={b.y + 40 + i * 14}
            fontSize={11}
            fontFamily="monospace"
            fill="#1D2939"
          >{`${i + 1}  ${l.slice(0, mc)}`}</SText>
        ))}
      </>
    );
  }
  return null;
}
