import { isAndroid } from "@/services/platform";
import { BLUE } from "@/theme/theme";
import { StyleSheet } from "react-native";

const INK = "#1c2b4a";
export const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "#0008" },
  sheet: {
    maxHeight: "90%",
    backgroundColor: "#fff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 16,
  },
  grabber: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D0D5DD",
    marginBottom: 12,
  },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 8 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: "center",
    backgroundColor: "#F2F4F7",
  },
  tabOn: { backgroundColor: BLUE },
  tabText: { color: INK, fontWeight: "600" },
  tabTextOn: { color: "#fff" },
  body: { marginVertical: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#D0D5DD",
    borderRadius: 14,
    padding: 10,
    color: INK,
    marginVertical: 6,
    minHeight: 48,
  },
  mono: { fontFamily: isAndroid ? "monospace" : "Courier", minHeight: 120 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8 },
  label: { color: INK },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  link: { color: BLUE, fontWeight: "700" },
  footer: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8 },
  delete: { color: "#D92D20", fontWeight: "700" },
  ghost: { paddingVertical: 10, paddingHorizontal: 16 },
  primary: { backgroundColor: BLUE, borderRadius: 20, paddingVertical: 10, paddingHorizontal: 22 },
  primaryText: { color: "#fff", fontWeight: "700" },
});
