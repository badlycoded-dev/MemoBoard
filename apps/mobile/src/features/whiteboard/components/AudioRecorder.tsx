import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { isWeb } from "@/services/platform";
import { allowPlayback } from "@/services/audio";

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Called with the finished recording (a local file) when the user presses Done. */
  onDone: (file: { uri: string; name: string; mimeType: string }) => void;
};

/** Small dialog: Record / Stop / Done. The recording is uploaded and placed on the board by the caller. */
export function AudioRecorder({ visible, onClose, onDone }: Props) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 250);
  const [error, setError] = useState<string | null>(null);
  const [taken, setTaken] = useState(false); // a finished recording is ready

  // Reset every time the dialog opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) {
      setError(null);
      setTaken(false);
    }
  }

  const start = async () => {
    setError(null);
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) return setError("Microphone permission is needed to record.");
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setTaken(false);
    } catch (e: any) {
      setError(e?.message ?? "Could not start recording.");
    }
  };
  const stop = async () => {
    await recorder.stop();
    await allowPlayback();
    setTaken(!!recorder.uri);
  };
  const close = async () => {
    if (state.isRecording) await stop();
    onClose();
  };
  const finish = () => {
    if (!recorder.uri) return;
    // Browsers record WebM/Opus ("weba"); phones record AAC in an .m4a file.
    const ext = isWeb ? "weba" : "m4a";
    onDone({
      uri: recorder.uri,
      name: `recording-${Date.now()}.${ext}`,
      mimeType: isWeb ? "audio/webm" : "audio/mp4",
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable
        onPress={close}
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
            padding: 20,
            width: "100%",
            maxWidth: 320,
            gap: 14,
            alignItems: "center",
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "800", color: "#12275C" }}>Record audio</Text>
          <Text style={{ fontSize: 40, fontWeight: "800", color: state.isRecording ? "#D92D20" : "#12275C" }}>
            {clock(state.durationMillis)}
          </Text>
          {error && <Text style={{ color: "#D92D20", textAlign: "center" }}>{error}</Text>}
          <View style={{ flexDirection: "row", gap: 14 }}>
            {state.isRecording ? (
              <Pressable
                onPress={stop}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: "#D92D20",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialCommunityIcons name="stop" size={32} color="#fff" />
              </Pressable>
            ) : (
              <Pressable
                onPress={start}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: "#2848E0",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialCommunityIcons name="microphone" size={32} color="#fff" />
              </Pressable>
            )}
            {taken && !state.isRecording && (
              <Pressable
                onPress={finish}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: "#12B76A",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialCommunityIcons name="check" size={32} color="#fff" />
              </Pressable>
            )}
          </View>
          <Text style={{ color: "#667085", fontSize: 12 }}>
            {state.isRecording
              ? "Recording… press stop when finished"
              : taken
                ? "Press ✓ to add it to the board, or the mic to record again"
                : "Press the mic to start"}
          </Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
