import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { colors } from "@/theme/colors";

/** Pill button used for filters and option pickers. */
export const Chip = ({
  label,
  on,
  press,
  count,
  icon,
}: {
  label: string;
  on: boolean;
  press: () => void;
  count?: number;
  icon?: any;
}) => (
  <Pressable
    onPress={press}
    style={{
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingVertical: 7,
      paddingHorizontal: 14,
      borderRadius: 18,
      backgroundColor: on ? colors.accent : "transparent",
      borderWidth: 1.5,
      borderColor: on ? colors.accent : colors.line,
    }}
  >
    {icon && <MaterialCommunityIcons name={icon} size={15} color={on ? colors.onAccent : colors.text} />}
    <Text style={{ color: on ? colors.onAccent : colors.text, fontWeight: "800", fontSize: 13 }}>
      {label}
      {count !== undefined ? `  ${count}` : ""}
    </Text>
  </Pressable>
);

/** Small outlined label (access level, role). */
export const Tag = ({ icon, text, color = colors.muted }: { icon: any; text: string; color?: string }) => (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      borderWidth: 1,
      borderColor: color,
      borderRadius: 10,
      paddingHorizontal: 7,
      paddingVertical: 2,
    }}
  >
    <MaterialCommunityIcons name={icon} size={12} color={color} />
    <Text style={{ color, fontSize: 11, fontWeight: "700" }}>{text}</Text>
  </View>
);
