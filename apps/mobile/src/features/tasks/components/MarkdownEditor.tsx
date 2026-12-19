import { MONO_FONT } from "@/services/platform";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { ext, isAudio, isImg, isTextFile, isVideo } from "@/features/whiteboard/components/utils";
import { errorText } from "@/services/errors";
import { Markdown, mdPalette } from "./Markdown";

type Icon = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
const MONO = MONO_FONT;

/** Write / Preview markdown editor with a formatting + import toolbar. `upload` stores a picked
 *  file and returns its public URL. */
export function MarkdownEditor({
  value,
  onChange,
  upload,
  variant,
  dark = false,
}: {
  value: string;
  onChange: (v: string) => void;
  upload: (a: DocumentPicker.DocumentPickerAsset) => Promise<string>;
  dark?: boolean;
  /** Look of the preview tab (the notebook uses "notebook"). */
  variant?: "plain" | "notebook";
}) {
  const p = mdPalette(dark);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null); // last upload problem (for example storage full)
  const sel = useRef({ start: value.length, end: value.length });

  const put = (text: string, cursorBack = 0) => {
    const { start, end } = sel.current;
    onChange(value.slice(0, start) + text + value.slice(end));
    const pos = start + text.length - cursorBack;
    sel.current = { start: pos, end: pos };
  };
  const wrap = (a: string, b = a, ph = "text") => {
    const { start, end } = sel.current;
    const chosen = value.slice(start, end) || ph;
    onChange(value.slice(0, start) + a + chosen + b + value.slice(end));
  };
  const line = (prefix: string) => {
    const start = value.lastIndexOf("\n", sel.current.start - 1) + 1;
    onChange(value.slice(0, start) + prefix + value.slice(start));
  };

  const pick = async (type: string | string[], multiple: boolean, mode: "file" | "gallery") => {
    const r = await DocumentPicker.getDocumentAsync({ type, multiple, copyToCacheDirectory: true });
    if (r.canceled) return;
    setBusy(true);
    setErr(null);
    try {
      const parts: string[] = [];
      for (const a of r.assets) {
        if (mode === "file" && isTextFile(a.name)) {
          const t = await (await fetch(a.uri)).text();
          parts.push("```" + ext(a.name) + "\n" + t.replace(/\n$/, "") + "\n```");
          continue;
        }
        const url = await upload(a);
        parts.push(
          isImg(a.name) || isVideo(a.name) || isAudio(a.name)
            ? `![${a.name}](${url})`
            : `[📦 ${a.name}](${url})`,
        );
      }
      const md =
        mode === "gallery"
          ? "\n```gallery\n" + parts.join("\n") + "\n```\n"
          : "\n" + parts.join("\n\n") + "\n";
      put(md);
    } catch (e) {
      setErr(errorText(e, "Upload failed."));
    } finally {
      setBusy(false);
    }
  };

  const run = (k: string) => {
    const snippet = {
      "code-braces": "\n```js\ncode\n```\n",
      table: "\n| Column | Column |\n| ------ | ------ |\n| cell   | cell   |\n",
      "play-box-outline": "\n```embed\nhttps://\n```\n",
    } as Record<string, string>;
    switch (k) {
      case "format-bold":
        return wrap("**");
      case "format-italic":
        return wrap("*");
      case "format-strikethrough":
        return wrap("~~");
      case "format-header-2":
        return line("## ");
      case "code-tags":
        return wrap("`", "`", "code");
      case "code-braces":
        return put(snippet[k], 5);
      case "link-variant":
        return wrap("[", "](https://)", "link");
      case "format-list-bulleted":
        return line("- ");
      case "checkbox-marked-outline":
        return line("- [ ] ");
      case "format-quote-close":
        return line("> ");
      case "table":
        return put(snippet[k]);
      case "eye-off-outline":
        return wrap("||", "||", "spoiler");
      case "chevron-down-box-outline":
        return put("\n:::spoiler Title\nHidden text\n:::\n", 5);
      case "message-alert-outline":
        return put("\n> [!NOTE] Title\n> Text\n", 1);
      case "marker":
        return wrap("==", "==", "highlight");
      case "play-box-outline":
        return put(snippet[k], 5);
      case "paperclip":
        return pick("*/*", true, "file");
      case "image-multiple-outline":
        return pick(["image/*", "video/*"], true, "gallery");
    }
  };
  const tools: Icon[] = [
    "format-bold",
    "format-italic",
    "format-strikethrough",
    "format-header-2",
    "code-tags",
    "code-braces",
    "link-variant",
    "format-list-bulleted",
    "checkbox-marked-outline",
    "format-quote-close",
    "message-alert-outline",
    "marker",
    "eye-off-outline",
    "chevron-down-box-outline",
    "table",
    "play-box-outline",
    "paperclip",
    "image-multiple-outline",
  ];

  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: p.border,
        borderRadius: 10,
        overflow: "hidden",
        backgroundColor: p.surface,
      }}
    >
      {err && <Text style={{ color: "#D92D20", padding: 8, fontWeight: "600" }}>{err}</Text>}
      <View
        style={{
          flexDirection: "row",
          backgroundColor: p.head,
          borderBottomWidth: 1,
          borderBottomColor: p.border,
        }}
      >
        {(["write", "preview"] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderBottomWidth: 2,
              borderBottomColor: tab === t ? "#F78166" : "transparent",
            }}
          >
            <Text style={{ color: p.text, fontWeight: tab === t ? "700" : "400" }}>
              {t === "write" ? "Write" : "Preview"}
            </Text>
          </Pressable>
        ))}
        {busy && <ActivityIndicator style={{ marginLeft: 8 }} />}
      </View>
      {tab === "write" ? (
        <>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              borderBottomWidth: 1,
              borderBottomColor: p.border,
            }}
          >
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
              {tools.map((icon) => (
                <Pressable key={icon} onPress={() => run(icon)} style={{ padding: 8 }}>
                  <MaterialCommunityIcons name={icon} size={20} color={p.muted} />
                </Pressable>
              ))}
            </ScrollView>
            {/* Speech-to-text will be added later (it needs a connection); the button is only a placeholder. */}
            <Pressable
              disabled
              accessibilityLabel="Speech to text (coming soon)"
              accessibilityState={{ disabled: true }}
              style={{ padding: 8, opacity: 0.35 }}
            >
              <MaterialCommunityIcons name="microphone-outline" size={20} color={p.muted} />
            </Pressable>
          </View>
          <TextInput
            multiline
            value={value}
            onChangeText={onChange}
            onSelectionChange={(e) => (sel.current = e.nativeEvent.selection)}
            placeholder="Write markdown… tables, links, code, task lists, files, galleries"
            placeholderTextColor={p.muted}
            style={{
              color: p.text,
              minHeight: 220,
              padding: 12,
              fontFamily: MONO,
              fontSize: 14,
              textAlignVertical: "top",
            }}
          />
        </>
      ) : (
        <View style={{ padding: 14, minHeight: 220 }}>
          <Markdown src={value} dark={dark} variant={variant} onChange={onChange} />
        </View>
      )}
    </View>
  );
}
