import { embedHtml, isAudio, isVideo, youtubeId } from "@/features/whiteboard/components/utils";

/** Media kind from the alt text (file name) first, then the URL. */
export const mediaKind = (alt: string, url: string): "video" | "audio" | "image" =>
  isVideo(alt) || isVideo(url.split("?")[0])
    ? "video"
    : isAudio(alt) || isAudio(url.split("?")[0])
      ? "audio"
      : "image";

/** `> [!NOTE]` style boxes. */
export type CalloutKind = "NOTE" | "TIP" | "IMPORTANT" | "WARNING" | "DANGER" | "SUCCESS";
const CALLOUT_ALIAS: Record<string, CalloutKind> = { INFO: "NOTE", CAUTION: "DANGER" };
const CALLOUT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|DANGER|INFO|SUCCESS)\]\s*(.*)$/i;

export type Block =
  | { t: "h"; n: number; text: string }
  | { t: "p"; text: string }
  | { t: "quote"; text: string }
  | { t: "callout"; kind: CalloutKind; title: string; text: string }
  | { t: "spoiler"; title: string; text: string }
  | { t: "code"; lang: string; text: string }
  | { t: "hr" }
  | { t: "table"; head: string[]; rows: string[][]; align: string[] }
  | {
      t: "list";
      items: { depth: number; ord?: string; text: string; task?: boolean; done?: boolean; line: number }[];
    }
  | { t: "media"; alt: string; url: string }
  | { t: "embed"; url: string }
  | { t: "gallery"; items: { alt: string; url: string }[] };

const cells = (l: string) =>
  l
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());
const isSep = (l?: string) => !!l && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l) && l.includes("-");
const IMG = /^!\[([^\]]*)\]\(([^)\s]+)[^)]*\)$/;
const isBlockStart = (l: string, n?: string) =>
  /^(#{1,6})\s/.test(l) ||
  l.startsWith("```") ||
  l.startsWith(">") ||
  l.startsWith(":::") ||
  /^\s*([-*+]|\d+\.)\s/.test(l) ||
  /^(-{3,}|\*{3,}|_{3,})$/.test(l.trim()) ||
  (l.includes("|") && isSep(n));

export function parse(src: string): Block[] {
  const lines = src.replace(/\r/g, "").split("\n"),
    out: Block[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim()) continue;
    const fence = l.match(/^```\s*(\S*)/);
    if (fence) {
      const body: string[] = [];
      while (++i < lines.length && !lines[i].startsWith("```")) body.push(lines[i]);
      const lang = fence[1].toLowerCase();
      if (lang === "gallery")
        out.push({
          t: "gallery",
          items: body
            .map((b) => b.trim())
            .filter(Boolean)
            .map((b) => {
              const m = b.match(IMG);
              return m ? { alt: m[1], url: m[2] } : { alt: "", url: b };
            }),
        });
      else if (lang === "embed") out.push({ t: "embed", url: body.join("").trim() });
      else out.push({ t: "code", lang, text: body.join("\n") });
      continue;
    }
    // :::spoiler Title ... ::: is a block that stays folded until it is tapped
    const sp = l.match(/^:::\s*spoiler\s*(.*)$/i);
    if (sp) {
      const body: string[] = [];
      while (++i < lines.length && !/^:::\s*$/.test(lines[i])) body.push(lines[i]);
      out.push({ t: "spoiler", title: sp[1].trim(), text: body.join("\n") });
      continue;
    }
    const h = l.match(/^(#{1,6})\s+(.*)/);
    if (h) {
      out.push({ t: "h", n: h[1].length, text: h[2] });
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(l.trim())) {
      out.push({ t: "hr" });
      continue;
    }
    if (l.includes("|") && isSep(lines[i + 1])) {
      const head = cells(l),
        align = cells(lines[i + 1]).map((c) =>
          c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "right" : "left",
        );
      const rows: string[][] = [];
      i++;
      while (i + 1 < lines.length && lines[i + 1].includes("|") && lines[i + 1].trim())
        rows.push(cells(lines[++i]));
      out.push({ t: "table", head, rows, align });
      continue;
    }
    if (l.startsWith(">")) {
      const q = [l.replace(/^>\s?/, "")];
      while (i + 1 < lines.length && lines[i + 1].startsWith(">")) q.push(lines[++i].replace(/^>\s?/, ""));
      const c = q[0].match(CALLOUT);
      if (c) {
        const k = c[1].toUpperCase();
        out.push({
          t: "callout",
          kind: CALLOUT_ALIAS[k] ?? (k as CalloutKind),
          title: c[2].trim(),
          text: q.slice(1).join("\n"),
        });
      } else out.push({ t: "quote", text: q.join("\n") });
      continue;
    }
    if (/^\s*([-*+]|\d+\.)\s/.test(l)) {
      const items: any[] = [];
      for (; i < lines.length && /^\s*([-*+]|\d+\.)\s/.test(lines[i]); i++) {
        const m = lines[i].match(/^(\s*)([-*+]|\d+\.)\s+(.*)/)!;
        const t = m[3].match(/^\[( |x|X)\]\s+(.*)/);
        items.push({
          depth: Math.floor(m[1].length / 2),
          ord: /\d/.test(m[2]) ? m[2] : undefined,
          text: t ? t[2] : m[3],
          task: !!t,
          done: !!t && t[1] !== " ",
          line: i,
        });
      }
      i--;
      out.push({ t: "list", items });
      continue;
    }
    const img = l.trim().match(IMG);
    if (img) {
      out.push({ t: "media", alt: img[1], url: img[2] });
      continue;
    }
    if (/^https?:\/\/\S+$/.test(l.trim()) && (youtubeId(l.trim()) || embedHtml(l.trim()))) {
      out.push({ t: "embed", url: l.trim() });
      continue;
    }
    const para = [l];
    while (i + 1 < lines.length && lines[i + 1].trim() && !isBlockStart(lines[i + 1], lines[i + 2]))
      para.push(lines[++i]);
    out.push({ t: "p", text: para.join("\n") });
  }
  return out;
}
