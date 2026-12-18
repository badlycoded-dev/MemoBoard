import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { AudioRecorder } from "./AudioRecorder";
import { EmojiPicker } from "./EmojiPicker";
import { LinkPrompt } from "./LinkPrompt";
import { WidgetPicker } from "./WidgetPicker";
import { defStyle, type Pt } from "./model";

type Flag = [boolean, Dispatch<SetStateAction<boolean>>];

type Props = {
  recorder: Flag;
  widgets: Flag;
  emoji: Flag;
  link: Flag;
  pinAsset: (
    a: { uri: string; name: string; mimeType?: string | null },
    at?: Pt | null,
    recorded?: boolean,
  ) => Promise<void>;
  place: (data: Record<string, unknown>, edit: boolean) => Promise<void>;
  mid: () => Pt;
  addEmoji: (emoji: string) => void;
  addLink: (url: string) => void;
  dropPoint: MutableRefObject<Pt | null>;
  emojiAt: MutableRefObject<Pt | null>;
};

/** The pop-ups of the board: audio recorder, widget picker, emoji picker and link prompt. */
/** Writes a ref passed in as a prop (event handlers only). */
const setRef = <T,>(ref: MutableRefObject<T>, value: T) => {
  ref.current = value;
};

export function BoardDialogs({
  recorder: [recorderOpen, setRecorderOpen],
  widgets: [widgetPicker, setWidgetPicker],
  emoji: [emojiPicker, setEmojiPicker],
  link: [linkPrompt, setLinkPrompt],
  pinAsset,
  place,
  mid,
  addEmoji,
  addLink,
  dropPoint,
  emojiAt,
}: Props) {
  return (
    <>
      <AudioRecorder
        visible={recorderOpen}
        onClose={() => setRecorderOpen(false)}
        onDone={(f) => pinAsset(f, undefined, true)}
      />
      <WidgetPicker
        visible={widgetPicker}
        onClose={() => setWidgetPicker(false)}
        onPick={(w) => {
          setWidgetPicker(false);
          const m = mid();
          place(
            {
              kind: "widget",
              text: w.kind,
              code: JSON.stringify(w.initial()),
              x: m.x - w.w / 2,
              y: m.y - w.h / 2,
              w: w.w,
              h: w.h,
              style: { ...defStyle, fill: "none" },
            },
            false,
          );
        }}
      />
      <EmojiPicker
        visible={emojiPicker}
        onClose={() => setEmojiPicker(false)}
        onPick={(e) => {
          setEmojiPicker(false);
          setRef(dropPoint, emojiAt.current);
          addEmoji(e);
          setRef(dropPoint, null);
          setRef(emojiAt, null);
        }}
      />
      <LinkPrompt
        visible={linkPrompt}
        onClose={() => setLinkPrompt(false)}
        onAdd={(url) => {
          setLinkPrompt(false);
          addLink(url);
        }}
      />
    </>
  );
}
