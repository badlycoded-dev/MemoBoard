import { MONO_FONT } from "@/services/platform";
import * as Clipboard from "expo-clipboard";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ReactNode, useState } from "react";
import { Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AudioPlayer, LinkEmbed, VideoPlayer } from "@/features/whiteboard/components/MediaLayer";
import { embedHtml, youtubeId } from "@/features/whiteboard/components/utils";
import { parse, mediaKind, type CalloutKind } from "./markdownParse";

export { parse, mediaKind };

/** GitHub-flavoured markdown: headings, lists, task lists, tables, code, quotes, images, plus
 *  media (video/audio), embeds (```embed), and ```gallery carousels. */

export const mdPalette = (dark: boolean) =>
  dark
    ? {
        text: "#E6EDF3",
        muted: "#8D96A0",
        border: "#30363D",
        code: "#161B22",
        link: "#4493F8",
        head: "#21262D",
        surface: "#0D1117",
      }
    : {
        text: "#1F2328",
        muted: "#59636E",
        border: "#D1D9E0",
        code: "#F6F8FA",
        link: "#0969DA",
        head: "#F6F8FA",
        surface: "#FFFFFF",
      };
type P = ReturnType<typeof mdPalette>;

const MONO = MONO_FONT;

/** `||text||` stays hidden until it is tapped (tap again to hide it). */
function InlineSpoiler({ text, p }: { text: string; p: P }) {
  const [shown, setShown] = useState(false);
  return (
    <Text
      onPress={() => setShown((v) => !v)}
      style={{
        backgroundColor: shown ? p.code : p.text,
        color: shown ? p.text : "transparent",
        borderRadius: 3,
      }}
    >
      {` ${text} `}
    </Text>
  );
}

// groups: 1 code, 2 bold, 3 strike, 4 italic, 5 image, 6 link, 7 url, 8 spoiler, 9 highlight
const INLINE =
  /(`[^`]+`)|(\*\*[^*]+\*\*)|(~~[^~]+~~)|(\*[^*\n]+\*)|(!\[[^\]]*\]\([^)]+\))|(\[[^\]]+\]\([^)]+\))|(https?:\/\/[^\s<)]+)|(\|\|[^|\n]+\|\|)|(==[^=\n]+==)/g;
export function inline(src: string, p: P, base: any = {}): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0,
    k = 0,
    m: RegExpExecArray | null;
  const re = new RegExp(INLINE.source, "g"); // own regex per call: inline() recurses, a shared one resets lastIndex
  while ((m = re.exec(src))) {
    if (m.index > last) out.push(src.slice(last, m.index));
    const t = m[0];
    if (m[1])
      out.push(
        <Text key={k++} style={{ fontFamily: MONO, backgroundColor: p.code, fontSize: 13 }}>
          {" "}
          {t.slice(1, -1)}{" "}
        </Text>,
      );
    else if (m[2])
      out.push(
        <Text key={k++} style={{ fontWeight: "700" }}>
          {inline(t.slice(2, -2), p)}
        </Text>,
      );
    else if (m[3])
      out.push(
        <Text key={k++} style={{ textDecorationLine: "line-through" }}>
          {inline(t.slice(2, -2), p)}
        </Text>,
      );
    else if (m[4])
      out.push(
        <Text key={k++} style={{ fontStyle: "italic" }}>
          {inline(t.slice(1, -1), p)}
        </Text>,
      );
    else if (m[8]) out.push(<InlineSpoiler key={k++} text={t.slice(2, -2)} p={p} />);
    else if (m[9])
      out.push(
        <Text key={k++} style={{ backgroundColor: "#FFE06680", color: p.text }}>
          {inline(t.slice(2, -2), p)}
        </Text>,
      );
    else if (m[5] || m[6]) {
      const mm = t.match(/!?\[([^\]]*)\]\(([^)\s]+)[^)]*\)/)!;
      out.push(
        <Text key={k++} style={{ color: p.link }} onPress={() => Linking.openURL(mm[2])}>
          {m[5] ? `🖼 ${mm[1] || "image"}` : mm[1]}
        </Text>,
      );
    } else
      out.push(
        <Text key={k++} style={{ color: p.link }} onPress={() => Linking.openURL(t)}>
          {t}
        </Text>,
      );
    last = m.index + t.length;
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}

function Media({ alt, url, p }: { alt: string; url: string; p: P }) {
  const kind = mediaKind(alt, url);
  const [ratio, setRatio] = useState(16 / 9);
  if (kind === "video")
    return (
      <View style={{ aspectRatio: 16 / 9, borderRadius: 8, overflow: "hidden", backgroundColor: "#000" }}>
        <VideoPlayer uri={url} />
      </View>
    );
  if (kind === "audio")
    return (
      <View style={{ height: 44, maxWidth: 420 }}>
        <AudioPlayer uri={url} width={360} />
      </View>
    );
  return (
    <Image
      source={{ uri: url }}
      accessibilityLabel={alt}
      onLoad={(e: { nativeEvent?: { source?: { width?: number; height?: number } } }) => {
        const s = e.nativeEvent?.source;
        if (s?.width && s?.height) setRatio(s.width / s.height);
      }}
      style={{ width: "100%", aspectRatio: ratio, borderRadius: 8, backgroundColor: p.code }}
      resizeMode="contain"
    />
  );
}

/** Paged carousel for photos and videos. */
function Gallery({ items, p }: { items: { alt: string; url: string }[]; p: P }) {
  const [w, setW] = useState(0),
    [i, setI] = useState(0);
  if (!items.length) return null;
  const go = (n: number) => setI(Math.max(0, Math.min(items.length - 1, n)));
  const cur = items[i];
  const kind = mediaKind(cur.alt, cur.url);
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{
        borderWidth: 1,
        borderColor: p.border,
        borderRadius: 10,
        overflow: "hidden",
        backgroundColor: "#000",
      }}
    >
      <View style={{ width: w || "100%", aspectRatio: 16 / 9 }}>
        {kind === "video" ? (
          <VideoPlayer key={cur.url} uri={cur.url} />
        ) : (
          <Image source={{ uri: cur.url }} style={StyleSheet.absoluteFill} resizeMode="contain" />
        )}
      </View>
      {items.length > 1 && (
        <>
          <Pressable onPress={() => go(i - 1)} style={[nav, { left: 6 }]}>
            <MaterialCommunityIcons name="chevron-left" size={26} color="#fff" />
          </Pressable>
          <Pressable onPress={() => go(i + 1)} style={[nav, { right: 6 }]}>
            <MaterialCommunityIcons name="chevron-right" size={26} color="#fff" />
          </Pressable>
          <View
            style={{
              position: "absolute",
              bottom: 8,
              alignSelf: "center",
              flexDirection: "row",
              gap: 6,
              backgroundColor: "#0008",
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 10,
            }}
          >
            {items.map((_, n) => (
              <Pressable
                key={n}
                onPress={() => go(n)}
                style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: n === i ? "#fff" : "#fff6" }}
              />
            ))}
          </View>
          <Text
            style={{
              position: "absolute",
              top: 8,
              right: 10,
              color: "#fff",
              backgroundColor: "#0008",
              paddingHorizontal: 8,
              borderRadius: 8,
              fontSize: 12,
            }}
          >
            {i + 1} / {items.length}
          </Text>
        </>
      )}
    </View>
  );
}
const nav = {
  position: "absolute",
  top: "42%",
  width: 34,
  height: 34,
  borderRadius: 17,
  backgroundColor: "#0008",
  alignItems: "center",
  justifyContent: "center",
} as const;

function Code({ text, lang, p }: { text: string; lang: string; p: P }) {
  const [copied, setCopied] = useState(false);
  return (
    <View style={{ backgroundColor: p.code, borderRadius: 8, borderWidth: 1, borderColor: p.border }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: 10,
          paddingTop: 6,
        }}
      >
        <Text style={{ color: p.muted, fontSize: 11 }}>{lang}</Text>
        <Pressable
          onPress={() => {
            Clipboard.setStringAsync(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
        >
          <MaterialCommunityIcons name={copied ? "check" : "content-copy"} size={15} color={p.muted} />
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Text
          selectable
          style={{ fontFamily: MONO, fontSize: 13, color: p.text, padding: 10, paddingTop: 4 }}
        >
          {text}
        </Text>
      </ScrollView>
    </View>
  );
}

const SERIF = Platform.select({ ios: "Georgia", android: "serif", default: "Georgia, serif" });

const CALLOUTS: Record<CalloutKind, { color: string; icon: any; label: string }> = {
  NOTE: { color: "#4493F8", icon: "information-outline", label: "Note" },
  TIP: { color: "#2DA44E", icon: "lightbulb-on-outline", label: "Tip" },
  IMPORTANT: { color: "#A371F7", icon: "alert-decagram-outline", label: "Important" },
  WARNING: { color: "#D29922", icon: "alert-outline", label: "Warning" },
  DANGER: { color: "#F85149", icon: "alert-octagon-outline", label: "Danger" },
  SUCCESS: { color: "#3FB950", icon: "check-circle-outline", label: "Done" },
};

/** A tinted box with an icon and a title, made from `> [!TIP] Title` followed by quoted lines. */
function Callout({
  kind,
  title,
  text,
  p,
  font,
}: {
  kind: CalloutKind;
  title: string;
  text: string;
  p: P;
  font: object;
}) {
  const c = CALLOUTS[kind];
  return (
    <View
      style={{
        backgroundColor: c.color + "1F",
        borderLeftWidth: 4,
        borderLeftColor: c.color,
        borderRadius: 8,
        padding: 12,
        gap: 6,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <MaterialCommunityIcons name={c.icon} size={18} color={c.color} />
        <Text style={{ color: c.color, fontWeight: "800", ...font }}>{title || c.label}</Text>
      </View>
      {!!text && (
        <Text style={{ color: p.text, lineHeight: 22, fontSize: 15, ...font }}>{inline(text, p)}</Text>
      )}
    </View>
  );
}

/** A folded block (`:::spoiler Title`): tap the title to open or close it. */
function SpoilerBlock({
  title,
  p,
  font,
  children,
}: {
  title: string;
  p: P;
  font: object;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderWidth: 1, borderColor: p.border, borderRadius: 8, overflow: "hidden" }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 10, backgroundColor: p.head }}
      >
        <MaterialCommunityIcons name={open ? "eye-outline" : "eye-off-outline"} size={18} color={p.muted} />
        <Text style={{ color: p.text, fontWeight: "700", flex: 1, ...font }}>{title || "Spoiler"}</Text>
        <MaterialCommunityIcons name={open ? "chevron-up" : "chevron-down"} size={20} color={p.muted} />
      </Pressable>
      {open && <View style={{ padding: 12 }}>{children}</View>}
    </View>
  );
}

/** Colours of the notebook look: cream paper (dark: ink-blue), a red margin line, an ink-blue / gold accent. */
const paperOf = (dark: boolean) =>
  dark
    ? { paper: "#14181F", margin: "#B4545C", accent: "#8AB4F8", rule: "#2A3140" }
    : { paper: "#FFFCF2", margin: "#E57373", accent: "#1F3A8A", rule: "#E9E2CC" };

export function Markdown({
  src,
  dark = false,
  variant = "plain",
  onChange,
}: {
  src: string;
  dark?: boolean;
  /** "notebook" adds paper, a margin line, a serif font and decorated headings, quotes and dividers. */
  variant?: "plain" | "notebook";
  onChange?: (next: string) => void;
}) {
  const nb = variant === "notebook";
  const paper = paperOf(dark);
  const font = nb ? { fontFamily: SERIF } : {};
  const p = mdPalette(dark);
  const blocks = parse(src || "");
  if (!blocks.length) return <Text style={{ color: p.muted }}>Nothing to preview.</Text>;
  const toggle = (line: number) => {
    if (!onChange) return;
    const ls = src.split("\n");
    ls[line] = ls[line].replace(/\[( |x|X)\]/, (m) => (m === "[ ]" ? "[x]" : "[ ]"));
    onChange(ls.join("\n"));
  };
  return (
    <View
      style={
        nb
          ? {
              gap: 14,
              backgroundColor: paper.paper,
              borderLeftWidth: 3,
              borderLeftColor: paper.margin,
              paddingLeft: 14,
              paddingVertical: 4,
              borderRadius: 4,
            }
          : { gap: 12 }
      }
    >
      {blocks.map((b, i) => {
        switch (b.t) {
          case "h":
            return (
              <View
                key={i}
                style={
                  nb
                    ? b.n === 1
                      ? {
                          borderBottomWidth: 3,
                          borderBottomColor: paper.accent,
                          paddingBottom: 6,
                        }
                      : b.n === 2
                        ? { borderLeftWidth: 5, borderLeftColor: paper.accent, paddingLeft: 10 }
                        : undefined
                    : b.n <= 2
                      ? { borderBottomWidth: 1, borderBottomColor: p.border, paddingBottom: 6 }
                      : undefined
                }
              >
                <Text
                  style={{
                    color: nb ? paper.accent : p.text,
                    fontWeight: "700",
                    fontSize: [0, nb ? 30 : 28, 22, 18, 16, 14, 13][b.n],
                    letterSpacing: nb && b.n >= 4 ? 1 : 0,
                    textTransform: nb && b.n >= 5 ? "uppercase" : "none",
                    ...font,
                  }}
                >
                  {inline(b.text, p)}
                </Text>
              </View>
            );
          case "p":
            return (
              <Text
                key={i}
                style={{ color: p.text, lineHeight: nb ? 26 : 22, fontSize: nb ? 16 : 15, ...font }}
              >
                {inline(b.text, p)}
              </Text>
            );
          case "quote":
            return (
              <View
                key={i}
                style={{
                  borderLeftWidth: 4,
                  borderLeftColor: nb ? paper.margin : p.border,
                  paddingLeft: 12,
                  ...(nb ? { backgroundColor: paper.rule + "80", paddingVertical: 8, borderRadius: 4 } : {}),
                }}
              >
                <Text
                  style={{
                    color: p.muted,
                    lineHeight: 22,
                    fontSize: 15,
                    fontStyle: nb ? "italic" : "normal",
                    ...font,
                  }}
                >
                  {nb ? "“" : ""}
                  {inline(b.text, p)}
                  {nb ? "”" : ""}
                </Text>
              </View>
            );
          case "callout":
            return <Callout key={i} kind={b.kind} title={b.title} text={b.text} p={p} font={font} />;
          case "spoiler":
            return (
              <SpoilerBlock key={i} title={b.title} p={p} font={font}>
                <Markdown src={b.text} dark={dark} variant={variant} />
              </SpoilerBlock>
            );
          case "hr":
            return nb ? (
              <Text
                key={i}
                style={{ color: paper.margin, textAlign: "center", letterSpacing: 8, fontSize: 16 }}
              >
                ✦ ✦ ✦
              </Text>
            ) : (
              <View key={i} style={{ height: 2, backgroundColor: p.border }} />
            );
          case "code":
            return <Code key={i} text={b.text} lang={b.lang} p={p} />;
          case "list":
            return (
              <View key={i} style={{ gap: 4 }}>
                {b.items.map((it, n) => (
                  <View key={n} style={{ flexDirection: "row", gap: 8, paddingLeft: it.depth * 18 }}>
                    {it.task ? (
                      <Pressable onPress={() => toggle(it.line)} style={{ marginTop: 2 }}>
                        <MaterialCommunityIcons
                          name={it.done ? "checkbox-marked" : "checkbox-blank-outline"}
                          size={18}
                          color={it.done ? p.link : p.muted}
                        />
                      </Pressable>
                    ) : (
                      <Text
                        style={{
                          color: nb ? paper.accent : p.text,
                          width: 18,
                          textAlign: "right",
                          fontWeight: nb ? "700" : "400",
                        }}
                      >
                        {it.ord ?? (nb ? (it.depth ? "◦" : "❖") : "•")}
                      </Text>
                    )}
                    <Text
                      style={{
                        color: p.text,
                        flex: 1,
                        lineHeight: nb ? 26 : 22,
                        fontSize: nb ? 16 : 15,
                        ...font,
                        textDecorationLine: it.done ? "line-through" : "none",
                        opacity: it.done ? 0.65 : 1,
                      }}
                    >
                      {inline(it.text, p)}
                    </Text>
                  </View>
                ))}
              </View>
            );
          case "table":
            return (
              <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ borderWidth: 1, borderColor: p.border, borderRadius: 6, overflow: "hidden" }}>
                  {[b.head, ...b.rows].map((r, ri) => (
                    <View
                      key={ri}
                      style={{
                        flexDirection: "row",
                        backgroundColor: ri === 0 ? p.head : ri % 2 ? p.surface : p.code,
                      }}
                    >
                      {b.head.map((_, ci) => (
                        <Text
                          key={ci}
                          style={{
                            minWidth: 100,
                            padding: 8,
                            color: p.text,
                            fontWeight: ri === 0 ? "700" : "400",
                            textAlign: b.align[ci] as "left" | "center" | "right",
                            borderLeftWidth: ci ? 1 : 0,
                            borderTopWidth: ri ? 1 : 0,
                            borderColor: p.border,
                          }}
                        >
                          {inline(r[ci] ?? "", p)}
                        </Text>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>
            );
          case "media":
            return <Media key={i} alt={b.alt} url={b.url} p={p} />;
          case "embed": {
            const tall = !youtubeId(b.url) && !!embedHtml(b.url);
            return (
              <View
                key={i}
                style={{
                  height: tall ? 560 : undefined,
                  aspectRatio: tall ? undefined : 16 / 9,
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                <LinkEmbed url={b.url} />
              </View>
            );
          }
          case "gallery":
            return <Gallery key={i} items={b.items} p={p} />;
        }
      })}
    </View>
  );
}
