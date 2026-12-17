import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from "react-native";
import { Avatar } from "@/components/account/Avatar";
import { JoinDialog } from "@/components/collab/JoinDialog";
import { Toast } from "@/components/collab/CollabBar";
import { errorText } from "@/services/errors";
import { BoardCard } from "@/components/dashboard/BoardCard";
import { CreateTiles } from "@/components/dashboard/CreateTiles";
import { TYPE_META, typeOf } from "@/components/dashboard/meta";
import { NewTaskDialog } from "@/components/dashboard/NewTaskDialog";
import { Chip } from "@/components/dashboard/parts";
import { ConfirmDialog, Dialog, HoldToDelete } from "@/components/settings/shared";
import { ActionSheet, Opt } from "@/components/tasks/ui";
import { BoardThemeProvider } from "@/components/whiteboard/BoardTheme";
import { api } from "@/services/api";
import { useChangeAvatar } from "@/services/account";
import { platformName } from "@/services/platform";
import { BoardType, boardPath } from "@/services/routes";
import { colors } from "@/theme/colors";
import { TASK_THEMES } from "@/theme/taskThemes";

type Scope = "all" | "mine" | "shared";
const SCOPES: [Scope, string][] = [
  ["all", "All"],
  ["mine", "Mine"],
  ["shared", "Shared with me"],
];

/** Splits a list into rows of `n` so cards form a grid (1 column on phones, 2–3 on wide screens). */
const rowsOf = <T,>(list: T[], n: number) =>
  Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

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
  const outlineBtn = {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
  } as const;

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

      {/* search + filters */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.panel,
          borderRadius: 14,
          paddingHorizontal: 12,
          marginBottom: 14,
        }}
      >
        <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search boards"
          placeholderTextColor={colors.muted}
          style={{ flex: 1, color: colors.text, paddingVertical: 11 }}
        />
        {!!q && (
          <Pressable onPress={() => setQ("")} hitSlop={8}>
            <MaterialCommunityIcons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, marginBottom: 18 }}
      >
        {SCOPES.map(([k, label]) => (
          <Chip key={k} label={label} on={scope === k} press={() => setScope(k)} count={counts[k]} />
        ))}
        <View style={{ width: 1, backgroundColor: colors.line, marginHorizontal: 4 }} />
        <Chip label="Any type" on={type === "all"} press={() => setType("all")} />
        {(Object.keys(TYPE_META) as BoardType[]).map((t) => (
          <Chip
            key={t}
            label={TYPE_META[t].plural}
            icon={TYPE_META[t].icon}
            on={type === t}
            press={() => setType(t)}
          />
        ))}
      </ScrollView>

      {/* board grid */}
      {boards === undefined && <Text style={{ color: colors.muted }}>Loading…</Text>}
      {boards && shown.length === 0 && (
        <View style={{ alignItems: "center", paddingVertical: 36, gap: 8 }}>
          <MaterialCommunityIcons name="folder-open-outline" size={40} color={colors.muted} />
          <Text style={{ color: colors.muted, textAlign: "center" }}>
            {all.length === 0
              ? "No boards yet. Create one above, or join with an invite."
              : "No boards match these filters."}
          </Text>
        </View>
      )}
      {rowsOf(shown, columns).map((row, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
          {row.map((b) => (
            <BoardCard key={b._id} b={b} onOpen={() => open(b)} onMenu={() => boardMenu(b)} />
          ))}
          {row.length < columns &&
            Array.from({ length: columns - row.length }, (_, k) => (
              <View key={`pad${k}`} style={{ flex: 1 }} />
            ))}
        </View>
      ))}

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

      <Dialog visible={!!ren} onClose={() => setRen(null)}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: "800" }}>Rename board</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          autoFocus
          onSubmitEditing={saveName}
          placeholder="Board title"
          placeholderTextColor={colors.muted}
          style={{
            color: colors.text,
            borderColor: colors.line,
            borderWidth: 1,
            borderRadius: 10,
            padding: 10,
          }}
        />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable onPress={() => setRen(null)} style={outlineBtn}>
            <Text style={{ color: colors.text, fontWeight: "700" }}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={saveName}
            style={{ ...outlineBtn, backgroundColor: colors.accent, borderColor: colors.accent }}
          >
            <Text style={{ color: colors.onAccent, fontWeight: "800" }}>Save</Text>
          </Pressable>
        </View>
      </Dialog>
      <Dialog visible={!!del} onClose={() => setDel(null)}>
        {del && (
          <>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: "800" }}>Delete “{del.name}”?</Text>
            <Text style={{ color: colors.muted }}>
              The board and everything on it will be permanently deleted for everyone.
            </Text>
            <HoldToDelete
              key={del._id}
              onDone={() => {
                const id = del._id;
                setDel(null);
                remove({ id }).catch(() => {});
              }}
            />
            <Pressable onPress={() => setDel(null)} style={outlineBtn}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>Cancel</Text>
            </Pressable>
          </>
        )}
      </Dialog>
      <ConfirmDialog
        visible={!!leaving}
        title={`Leave “${leaving?.name ?? ""}”?`}
        body="You will lose access unless you are invited again."
        confirm="Leave"
        onConfirm={() => me && leave({ boardId: leaving._id, userId: me._id }).catch(() => {})}
        onClose={() => setLeaving(null)}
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
