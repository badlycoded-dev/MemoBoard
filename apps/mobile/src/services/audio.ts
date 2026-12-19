import { setAudioModeAsync } from "expo-audio";
import { isWeb } from "@/services/platform";

/**
 * Lets the app play sound: also with the phone's silent switch / ringer on silent, never muted, and not stuck in
 * "recording" mode after a recording. Called when the app starts, after a recording, and before a player starts.
 */
export async function allowPlayback() {
  if (isWeb) return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: false,
      interruptionMode: "duckOthers",
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    });
  } catch {
    // an audio mode that cannot be set must never stop the board from opening
  }
}
