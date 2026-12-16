/**
 * The ONLY place that asks "which platform are we on?".
 * Screens and components import these flags/values instead of calling Platform.OS themselves,
 * so platform differences stay easy to find (and to replace with *.web.tsx / *.native.tsx files).
 */
import { Platform } from "react-native";

export const isWeb = Platform.OS === "web";
export const isAndroid = Platform.OS === "android";
export const isIOS = Platform.OS === "ios";
export const platformName = isWeb ? "web" : isAndroid ? "android" : Platform.OS;

/** Monospace font family that exists on the current platform (code blocks, editors). */
export const MONO_FONT = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "ui-monospace, SFMono-Regular, Consolas, monospace",
});
