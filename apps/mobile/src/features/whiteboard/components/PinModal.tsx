import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { PIN_KINDS, type PinKind } from "./constants";

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Choose files from the device (several at once). */
  pickFiles: (kind: PinKind) => void;
  /** Camera: take a photo / record a video. */
  capture: (kind: "image" | "video") => void;
  /** Open the microphone recorder. */
  recordAudio: () => void;
  addLink: () => void;
  addWidget: () => void;
  /** Present on a whiteboard that belongs to a task board: link one of its tasks. */
  addTask?: () => void;
};

const ACCENT = "#2848E0";
const INK = "#12275C";

function Tile({
  icon,
  name,
  hint,
  on,
  small,
}: {
  icon: any;
  name: string;
  hint?: string;
  on: () => void;
  small?: boolean;
}) {
  return (
    <Pressable
      onPress={on}
      style={{
        width: small ? "31%" : "47%",
        flexGrow: 1,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#D0D5DD",
        backgroundColor: "#F8FAFF",
        paddingVertical: small ? 10 : 14,
        alignItems: "center",
        gap: 4,
      }}
    >
      <MaterialCommunityIcons name={icon} size={small ? 22 : 28} color={ACCENT} />
      <Text style={{ color: INK, fontWeight: "700" }}>{name}</Text>
      {!!hint && !small && <Text style={{ color: "#667085", fontSize: 11 }}>{hint}</Text>}
    </Pressable>
  );
}

/**
 * The single attach button's dialog. Image / audio / video first ask "record or choose"; text and other files go
 * straight to the device's file picker, which allows choosing several files at once.
 */
export function PinModal({
  visible,
  onClose,
  pickFiles,
  capture,
  recordAudio,
  addLink,
  addWidget,
  addTask,
}: Props) {
  const [step, setStep] = useState<PinKind | null>(null);
  const [was, setWas] = useState(visible);
  if (was !== visible) {
    setWas(visible);
    if (visible) setStep(null);
  }
  const done = (run: () => void) => () => {
    onClose();
    run();
  };
  const sub = PIN_KINDS.find((k) => k.kind === step);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "#0008",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Pressable
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            padding: 18,
            width: "100%",
            maxWidth: 380,
            gap: 14,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {sub && (
              <Pressable onPress={() => setStep(null)} hitSlop={10}>
                <MaterialCommunityIcons name="arrow-left" size={22} color={INK} />
              </Pressable>
            )}
            <Text style={{ fontSize: 18, fontWeight: "800", color: INK, flex: 1 }}>
              {sub ? sub.name : "Add to the board"}
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <MaterialCommunityIcons name="close" size={22} color="#667085" />
            </Pressable>
          </View>

          {!sub && (
            <>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                {PIN_KINDS.map((k) => (
                  <Tile
                    key={k.kind}
                    icon={k.icon}
                    name={k.name}
                    hint={k.hint}
                    on={() =>
                      k.kind === "text" || k.kind === "file"
                        ? (onClose(), pickFiles(k.kind))
                        : setStep(k.kind)
                    }
                  />
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Tile small icon="link-variant" name="Link" on={done(addLink)} />
                <Tile small icon="widgets-outline" name="Widget" on={done(addWidget)} />
                {addTask && <Tile small icon="format-list-checks" name="Task" on={done(addTask)} />}
              </View>
            </>
          )}

          {sub && (
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Tile
                icon={
                  step === "audio" ? "microphone" : step === "video" ? "video-plus-outline" : "camera-outline"
                }
                name={step === "audio" ? "Record" : step === "video" ? "Record video" : "Take photo"}
                on={done(() =>
                  step === "audio" ? recordAudio() : capture(step === "video" ? "video" : "image"),
                )}
              />
              <Tile
                icon="folder-open-outline"
                name="From device"
                hint="Choose one or more"
                on={done(() => pickFiles(sub.kind))}
              />
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
