import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { Pressable, Text } from "react-native";
import { typeOf } from "@/features/dashboard/components/meta";
import { Heading, SettingsScreen } from "@/features/settings/components/shared";
import { useBoardTheme } from "@/features/whiteboard/components/BoardTheme";
import { api } from "@/services/api";
import { setSettings, useSettings } from "@/services/settings";

/** Radio list of boards of one kind; tapping the selected one clears the choice. */
function Picker({
  kind,
  value,
  onPick,
}: {
  kind: "note" | "task";
  value?: string;
  onPick: (id?: string) => void;
}) {
  const T = useBoardTheme();
  const boards: any[] = (useQuery(api.boards.list) ?? []).filter((b: any) => typeOf(b) === kind);
  if (!boards.length)
    return (
      <Text style={{ color: T.text, opacity: 0.6 }}>
        You have no {kind === "note" ? "notebooks" : "task boards"} yet.
      </Text>
    );
  return (
    <>
      {boards.map((b) => {
        const on = b._id === value;
        return (
          <Pressable
            key={b._id}
            onPress={() => onPick(on ? undefined : b._id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              padding: 14,
              marginBottom: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: on ? "#2848E0" : T.border,
              backgroundColor: T.card,
            }}
          >
            <MaterialCommunityIcons
              name={on ? "radiobox-marked" : "radiobox-blank"}
              size={22}
              color={T.text}
            />
            <Text style={{ color: T.text, fontWeight: "700", flex: 1 }}>{b.name}</Text>
          </Pressable>
        );
      })}
    </>
  );
}

function Body() {
  const st = useSettings();
  const T = useBoardTheme();
  return (
    <>
      <Text style={{ color: T.text, marginBottom: 6 }}>
        Add MemoBoard widgets to your Android home screen: touch and hold an empty spot, choose Widgets, then
        MemoBoard. Pick below what the Notebook and Tasks widgets show. The Boards widget lists all your
        boards.
      </Text>
      <Text style={{ color: T.text, opacity: 0.6, marginBottom: 6 }}>
        Widgets update whenever MemoBoard is open; between runs they show the last data they received.
      </Text>
      <Heading text="Notebook widget shows (first page)" />
      <Picker kind="note" value={st.widgetNoteId} onPick={(widgetNoteId) => setSettings({ widgetNoteId })} />
      <Heading text="Tasks widget shows" />
      <Picker kind="task" value={st.widgetTaskId} onPick={(widgetTaskId) => setSettings({ widgetTaskId })} />
    </>
  );
}
export default function WidgetSettings() {
  return (
    <SettingsScreen title="Home screen widgets">
      <Body />
    </SettingsScreen>
  );
}
