import { Box, Column, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, paddingAll } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";

export type MemoBoardTasksProps = {
  title: string;
  /** Small line under the title (for example "3 open · 1 doing"). */
  subtitle?: string;
  lines: string[];
};

/** Shows one task board: counts and the open tasks (see widgets/README.md for the rules of the widget runtime). */
const MemoBoardTasks = (props: MemoBoardTasksProps) => {
  "widget";
  return (
    <Box modifiers={[fillMaxSize(), background("#12275C"), cornerRadius(20), paddingAll(12)]}>
      <Column>
        <Text color="#FFFFFF" style={{ fontSize: 16, fontWeight: "bold" }} maxLines={1} overflow="ellipsis">
          {props.title}
        </Text>
        {props.subtitle ? (
          <Text color="#B8C4E8" style={{ fontSize: 12 }} maxLines={1}>
            {props.subtitle}
          </Text>
        ) : null}
        <Spacer />
        {props.lines.slice(0, 8).map((line, i) => (
          <Text key={i} color="#FFFFFF" style={{ fontSize: 13 }} maxLines={2} overflow="ellipsis">
            {line}
          </Text>
        ))}
      </Column>
    </Box>
  );
};

export default createWidget("MemoBoardTasks", MemoBoardTasks, {
  title: "MemoBoard tasks",
  lines: ["Open MemoBoard → Settings → Widgets to choose what to show."],
} as MemoBoardTasksProps);
