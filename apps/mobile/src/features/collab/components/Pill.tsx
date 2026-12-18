import { Pressable, Text } from "react-native";
import { useBoardTheme } from "@/features/whiteboard/components/BoardTheme";
import { useSettings } from "@/services/settings";

/** Rounded choice button used for roles, expiry and access levels. */
export function Pill({ label, active, on }: { label: string; active: boolean; on: () => void }) {
  const T = useBoardTheme();
  const st = useSettings();
  return (
    <Pressable
      onPress={on}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 14,
        backgroundColor: active ? st.accent : T.card,
        borderWidth: 1,
        borderColor: active ? st.accent : T.border,
      }}
    >
      <Text style={{ color: active ? "#fff" : T.text, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );
}

/** `<Pill>` as a function call, so lists of choices read as one line each. */
export const pill = (label: string, active: boolean, on: () => void) => (
  <Pill key={label} label={label} active={active} on={on} />
);
