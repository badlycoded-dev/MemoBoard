import type { Id } from "@/convex/_generated/dataModel";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Avatar } from "@/features/account/components/Avatar";
import { JoinDialog } from "@/features/collab/components/JoinDialog";
import { Toast } from "@/features/collab/components/CollabBar";
import { errorText } from "@/services/errors";
import { CreateTiles } from "@/features/dashboard/components/CreateTiles";
import { TYPE_META, typeOf } from "@/features/dashboard/components/meta";
import { NewTaskDialog } from "@/features/dashboard/components/NewTaskDialog";
import { BoardActionDialogs } from "@/features/dashboard/components/BoardActionDialogs";
import { BoardFilters, type Scope } from "@/features/dashboard/components/BoardFilters";
import { BoardGrid } from "@/features/dashboard/components/BoardGrid";
import { ActionSheet, Opt } from "@/features/tasks/components/ui";
import { BoardThemeProvider } from "@/features/whiteboard/components/BoardTheme";
import { api } from "@/services/api";
import { useChangeAvatar } from "@/services/account";
import { platformName } from "@/services/platform";
import { BoardType, boardPath } from "@/services/routes";
import { colors } from "@/theme/colors";
import { TASK_THEMES } from "@/theme/taskThemes";

function DashboardBody() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const columns = width >= 1000 ? 3 : width >= 640 ? 2 : 1;

  // ---- data ----
  const me: any = useQuery(api.users.me);
  const boards: any[] | undefined = useQuery(api.boards.list);
  const pending = (useQuery(api.members.myInvites) ?? []).length;
  const { signOut } = useAuthActions();
  const changeAvatar = useChangeAvatar();
  const create = useMutation(api.boards.create);
  const rename = useMutation(api.boards.rename);
  const remove = useMutation(api.boards.remove);
  const leave = useMutation(api.members.remove);

  // ---- ui state ----
  const [scope, setScope] = useState<Scope>("all");
  const [type, setType] = useState<"all" | BoardType>("all");
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState<{ title?: string; options: Opt[] } | null>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [newTask, setNewTask] = useState(false);
  const [ren, setRen] = useState<any>(null);
  const [name, setName] = useState("");
  const [del, setDel] = useState<any>(null);
  const [leaving, setLeaving] = useState<any>(null);

  // ---- derived ----
  const all = boards ?? [];
  const mineCount = all.filter((b) => b.role === "owner").length;
  const counts: Record<Scope, number> = { all: all.length, mine: mineCount, shared: all.length - mineCount };
  const shown = useMemo(
    () =>
      all
        .filter((b) => scope === "all" || (scope === "mine") === (b.role === "owner"))
        .filter((b) => type === "all" || typeOf(b) === type)
        .filter((b) => b.name.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => b.createdAt - a.createdAt),
    [boards, scope, type, q],
  );

  // ---- actions ----
  const open = (b: any) => router.push(boardPath(b.type, b.publicId));
  const nextName = (t: BoardType) =>
    `${TYPE_META[t].label} ${all.filter((b) => typeOf(b) === t && b.role === "owner").length + 1}`;
  const createSimple = async (t: "whiteboard" | "note") => {
    try {
      router.push(boardPath(t, await create({ name: nextName(t), type: t })));
    } catch (e) {
      setNote(errorText(e, "Could not create the board."));
    }
  };
  const createTask = async (n: string, mode: "progress" | "multi", columnNames?: string[]) => {
    setNewTask(false);
    try {
      router.push(
        boardPath(
          "task",
          await create({ name: n || nextName("task"), type: "task", mode, columns: columnNames }),
        ),
      );
    } catch (e) {
      setNote(errorText(e, "Could not create the board."));
    }
  };
  const onCreate = (t: BoardType) => (t === "task" ? setNewTask(true) : createSimple(t));
  const saveName = async () => {
    if (name.trim()) await rename({ id: ren._id, name: name.trim() }).catch(() => {});
    setRen(null);
  };
  const boardMenu = (b: any) =>
    setMenu({
      title: b.name,
      options:
        b.role === "owner"
          ? [
              { label: "Open", icon: "open-in-new", on: () => open(b) },
              {
                label: "Rename",
                icon: "pencil-outline",
                on: () => {
                  setName(b.name);
                  setRen(b);
                },
              },
              {
                label: "Share & access",
                icon: "account-multiple-plus-outline",
                on: () => router.push(`/share/${b.publicId}` as any),
              },
              { label: "Delete", icon: "trash-can-outline", danger: true, on: () => setDel(b) },
            ]
          : [
              { label: "Open", icon: "open-in-new", on: () => open(b) },
              {
                label: "People on this board",
                icon: "account-multiple-outline",
                on: () => router.push(`/share/${b.publicId}` as any),
              },
              { label: "Leave board", icon: "exit-run", danger: true, on: () => setLeaving(b) },
            ],
    });

  const iconBtn = (icon: any, on: () => void, badge = 0) => (
    <Pressable
      onPress={on}
      hitSlop={8}
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.panel,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <MaterialCommunityIcons name={icon} size={22} color={colors.text} />
      {badge > 0 && (
        <View
          style={{
            position: "absolute",
            top: -2,
            right: -2,
            minWidth: 16,
            height: 16,
            borderRadius: 8,
            backgroundColor: "#F04438",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
  return (
    <ScrollView
      contentContainerStyle={{
        padding: 24,
        paddingTop: 56,
        paddingBottom: 60,
        maxWidth: 1040,
        width: "100%",
        alignSelf: "center",
      }}
      keyboardShouldPersistTaps="handled"
    >
      {/* header */}
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 22, gap: 10 }}>
        <Pressable
          hitSlop={8}
          onPress={() =>
            setMenu({
              title: me?.email,
              options: [
                {
                  label: "Account settings",
                  icon: "cog-outline",
                  on: () => router.push("/settings/accounts" as any),
                },
                { label: "Change photo", icon: "camera-outline", on: () => changeAvatar() },
                { label: "Sign out", icon: "logout", danger: true, on: () => signOut() },
              ],
            })
          }
        >
          <Avatar uri={me?.image} name={me?.name ?? me?.email} size={46} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: 22, fontWeight: "800" }}>
            {me?.name ? `Hi, ${me.name}` : "Welcome"}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {counts.all} boards · running on {platformName}
          </Text>
        </View>
        {iconBtn("account-plus-outline", () => setJoinOpen(true), pending)}
        {iconBtn("cog-outline", () => router.push("/settings"))}
      </View>

      {/* create */}
      <Text
        style={{ color: colors.muted, fontWeight: "800", fontSize: 12, marginBottom: 10, letterSpacing: 1 }}
      >
        CREATE NEW
      </Text>
      <CreateTiles onCreate={onCreate} />

      <BoardFilters
        q={q}
        setQ={setQ}
        scope={scope}
        setScope={setScope}
        type={type}
        setType={setType}
        counts={counts}
      />
      <BoardGrid
        boards={boards}
        shown={shown}
        total={all.length}
        columns={columns}
        onOpen={open}
        onMenu={boardMenu}
      />

      {/* dialogs */}
      <NewTaskDialog visible={newTask} onClose={() => setNewTask(false)} onCreate={createTask} />
      <Toast note={note} onNote={setNote} />
      <JoinDialog visible={joinOpen} onClose={() => setJoinOpen(false)} />
      <ActionSheet
        th={TASK_THEMES.paper}
        title={menu?.title}
        options={menu?.options ?? null}
        onClose={() => setMenu(null)}
      />

      <BoardActionDialogs
        ren={ren}
        setRen={setRen}
        name={name}
        setName={setName}
        onSaveName={saveName}
        del={del}
        setDel={setDel}
        onDelete={(id) => remove({ id: id as Id<"boards"> }).catch(() => {})}
        leaving={leaving}
        setLeaving={setLeaving}
        onLeave={() => me && leave({ boardId: leaving._id, userId: me._id }).catch(() => {})}
      />
    </ScrollView>
  );
}

export default function Dashboard() {
  // The shared dialogs read the board theme; the dashboard itself uses the app palette.
  return (
    <BoardThemeProvider mode="dark">
      <DashboardBody />
    </BoardThemeProvider>
  );
}
