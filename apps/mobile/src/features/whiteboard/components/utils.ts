import { box, toLocal } from "./model";
import type { Pt } from "./model";

export const ext = (n: string) => (n.split(".").pop() || "").toLowerCase();
export const isImg = (n: string) => /^(png|jpe?g|gif|webp|bmp|heic|heif)$/.test(ext(n));
export const fileIcon = (n: string) => {
  const e = ext(n);
  return /^(txt|md|log|json|csv|pdf|docx?)$/.test(e)
    ? "📄"
    : /^(mp3|wav|ogg|flac|m4a)$/.test(e)
      ? "🔊"
      : /^(mp4|mov|mkv|avi|webm)$/.test(e)
        ? "📼"
        : /^(zip|rar|7z|tar|gz)$/.test(e)
          ? "🗃️"
          : "📦";
};
export const pathOf = (p: number[]) => {
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length; i += 2) d += ` L${p[i]} ${p[i + 1]}`;
  return d;
};
export const strip = ({ _id, _creationTime, boardId, fileUrl, userId, createdAt, ...d }: any) => d;
export const segD = (p: Pt, a: Pt, b: Pt) => {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    l = dx * dx + dy * dy || 1,
    t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
};

/** File extensions that are plain text (shown as code / read as text). */
export const TEXT_EXTENSIONS = [
  // documents and data
  "txt",
  "text",
  "md",
  "markdown",
  "rst",
  "log",
  "csv",
  "tsv",
  "json",
  "jsonc",
  "json5",
  "xml",
  "yml",
  "yaml",
  "toml",
  "ini",
  "cfg",
  "conf",
  "properties",
  "env",
  "tex",
  "srt",
  "vtt",
  "ics",
  "vcf",
  "sql",
  "diff",
  "patch",
  // web
  "html",
  "htm",
  "css",
  "scss",
  "sass",
  "less",
  "svg",
  "vue",
  "svelte",
  // code
  "js",
  "mjs",
  "cjs",
  "ts",
  "tsx",
  "jsx",
  "py",
  "pyw",
  "ipynb",
  "java",
  "kt",
  "kts",
  "scala",
  "groovy",
  "c",
  "h",
  "cc",
  "cpp",
  "cxx",
  "hpp",
  "cs",
  "go",
  "rs",
  "rb",
  "php",
  "swift",
  "m",
  "mm",
  "dart",
  "lua",
  "pl",
  "r",
  "jl",
  "hs",
  "ex",
  "exs",
  "erl",
  "clj",
  "sh",
  "bash",
  "zsh",
  "fish",
  "bat",
  "cmd",
  "ps1",
  "gradle",
  "make",
  "mk",
  "cmake",
  "dockerfile",
  "gitignore",
  "lock",
  "proto",
  "graphql",
  "gql",
  "tf",
  "asm",
  "s",
  "vb",
  "fs",
  "ml",
  "nim",
  "zig",
];
export const isTextFile = (n: string) =>
  TEXT_EXTENSIONS.includes(ext(n)) || /^(dockerfile|makefile|readme|license)$/i.test(n);

/** What the file picker should offer for "text file": plain text, but also the types Android labels as application/*. */
export const TEXT_PICKER_TYPES = [
  "text/*",
  "application/json",
  "application/xml",
  "application/javascript",
  "application/x-javascript",
  "application/typescript",
  "application/x-yaml",
  "application/yaml",
  "application/toml",
  "application/x-sh",
  "application/x-python",
  "application/sql",
  "application/x-httpd-php",
  "application/x-ipynb+json",
  "application/x-tex",
  "application/x-subrip",
  "application/octet-stream", // many code files (.py, .ts, .kt ...) arrive like this; the name is checked afterwards
];

/** MIME type for a file name (used when the picker gives none, so players and browsers still get the right type). */
export const mimeOf = (n: string): string => {
  const e = ext(n);
  const map: Record<string, string> = {
    mp3: "audio/mpeg",
    wav: "audio/wav",
    ogg: "audio/ogg",
    oga: "audio/ogg",
    opus: "audio/ogg",
    m4a: "audio/mp4",
    aac: "audio/aac",
    flac: "audio/flac",
    weba: "audio/webm",
    amr: "audio/amr",
    "3ga": "audio/3gpp",
    mp4: "video/mp4",
    m4v: "video/mp4",
    mov: "video/quicktime",
    mkv: "video/x-matroska",
    webm: "video/webm",
    avi: "video/x-msvideo",
    "3gp": "video/3gpp",
    "3gpp": "video/3gpp",
    ogv: "video/ogg",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    bmp: "image/bmp",
    heic: "image/heic",
    pdf: "application/pdf",
    json: "application/json",
    svg: "image/svg+xml",
    html: "text/html",
    css: "text/css",
    csv: "text/csv",
    xml: "application/xml",
  };
  return map[e] ?? (isTextFileName(e) ? "text/plain" : "application/octet-stream");
};
const isTextFileName = (e: string) => TEXT_EXTENSIONS.includes(e);

/** True while a pin is drawn as a compact file chip (its content is hidden). */
export const isAudio = (n: string) => /^(mp3|wav|ogg|oga|opus|m4a|aac|flac|weba|amr|3ga)$/.test(ext(n));
export const isVideo = (n: string) => /^(mp4|mov|mkv|webm|avi|m4v|3gp|3gpp|ogv)$/.test(ext(n));
export const hostOf = (u?: string) => (u ?? "").replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
export const youtubeId = (u: string) =>
  u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)?.[1];

/** True while an item is drawn as a compact chip (its content is hidden). */
export const isChip = (o: any) => {
  const name = o.file?.name ?? "";
  if (o.kind === "task") return true;
  if (o.kind === "link") return !o.showContent;
  if (o.kind !== "pin" || isAudio(name)) return false;
  return !(o.showContent && (isImg(name) || isTextFile(name) || isVideo(name) || isPdf(name)));
};

export type Act = "delete" | "edit" | "download" | "copy" | "open";
const isCodeLike = (o: any) =>
  o.kind === "code" || (o.kind === "pin" && !isChip(o) && isTextFile(o.file?.name ?? ""));
const isViewer = (o: any) =>
  o.kind === "code" || o.kind === "image" || ((o.kind === "pin" || o.kind === "link") && !isChip(o));

/** Buttons shown on a file chip or media/code view, listed from the right edge inwards. */
export const actionsOf = (o: any): Act[] => {
  if (o.kind === "task") return ["delete", "open"];
  const acts: Act[] = ["delete", "edit"];
  if (o.kind === "link") acts.push("open");
  if (o.fileUrl) acts.push("download");
  if (isCodeLike(o)) acts.push("copy");
  return acts;
};

/** Which button (if any) sits under world point `p`: the whole chip, or the top strip of a viewer. */
export const actionAt = (o: any, p: Pt): Act | null => {
  if (!isChip(o) && !isViewer(o)) return null;
  const b = box(o),
    q = toLocal(o, p),
    dx = b.x + b.w - q.x;
  if (dx < 0 || q.y < b.y || q.y > b.y + (isChip(o) ? b.h : Math.min(28, b.h))) return null;
  return actionsOf(o)[Math.floor(dx / 26)] ?? null;
};

export const isPdf = (n: string) => ext(n) === "pdf";
export const isGif = (n: string) => ext(n) === "gif";

/** HTML for the official TikTok / Instagram / X embed scripts, or null for other links. */
export const embedHtml = (url: string): string | null => {
  const page = (body: string) =>
    `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;display:flex;justify-content:center}</style></head><body>${body}</body></html>`;
  const host = hostOf(url);
  if (/(^|\.)(x|twitter)\.com$/.test(host)) {
    const href = url.replace("//x.com", "//twitter.com").replace("//www.x.com", "//twitter.com");
    return page(
      `<blockquote class="twitter-tweet"><a href="${href}"></a></blockquote><script async src="https://platform.twitter.com/widgets.js"></script>`,
    );
  }
  if (host.endsWith("instagram.com")) {
    return page(
      `<blockquote class="instagram-media" data-instgrm-permalink="${url}" data-instgrm-version="14" style="width:100%"></blockquote><script async src="https://www.instagram.com/embed.js"></script>`,
    );
  }
  const tiktok = url.match(/tiktok\.com\/.*\/video\/(\d+)/);
  if (host.endsWith("tiktok.com") && tiktok) {
    return page(
      `<blockquote class="tiktok-embed" cite="${url}" data-video-id="${tiktok[1]}" style="max-width:605px;min-width:325px"><section></section></blockquote><script async src="https://www.tiktok.com/embed.js"></script>`,
    );
  }
  return null;
};

/** Page for native web views: renders every PDF page to a canvas with pdf.js (web uses the browser's own viewer). */
export const pdfHtml = (url: string) => {
  const lib = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const worker = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=yes"><style>html,body{margin:0;background:#E4E7EC}canvas{display:block;width:100%;margin:0 0 6px;background:#fff}#m{font:13px sans-serif;color:#667085;padding:16px}</style><script src="${lib}"></script></head><body><div id="m">Loading PDF…</div><script>
(async () => {
  const m = document.getElementById("m");
  try {
    const wb = await (await fetch(${JSON.stringify(worker)})).blob();
    pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(wb);
    const pdf = await pdfjsLib.getDocument(${JSON.stringify(url)}).promise;
    m.remove();
    const scale = Math.min(window.devicePixelRatio || 1, 2) * 1.5;
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale: scale * (window.innerWidth / page.getViewport({ scale: 1 }).width) / 1.5 });
      const c = document.createElement("canvas");
      c.width = vp.width; c.height = vp.height;
      document.body.appendChild(c);
      await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    }
  } catch (e) { m.textContent = "Could not load this PDF."; }
})();
</script></body></html>`;
};

/** Item size (incl. 36px header) that fits the embed without cropping. */
export const embedSize = (url: string) =>
  youtubeId(url) ? { w: 560, h: 352 } : embedHtml(url) ? { w: 420, h: 720 } : { w: 520, h: 460 };
