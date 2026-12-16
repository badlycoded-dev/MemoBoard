import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { useContext, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/services/api";
import { WidgetContext } from "./WidgetContext";
import { stateOf } from "./registry";

const INK = "#12275C";
const BLUE = "#2848E0";
const MUTED = "#667085";

/** Round icon button used by all widgets. */
const Btn = ({ icon, on, off, label }: { icon?: any; on: () => void; off?: boolean; label?: string }) => (
  <Pressable onPress={on} disabled={off} style={[s.btn, off && { opacity: 0.35 }]}>
    {icon ? (
      <MaterialCommunityIcons name={icon} size={22} color="#fff" />
    ) : (
      <Text style={s.btnText}>{label}</Text>
    )}
  </Pressable>
);

/** Text field that keeps a local draft and saves when focus leaves it. */
function Field({ value, onSave, editable, style, placeholder }: any) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <TextInput
      value={v}
      onChangeText={setV}
      onEndEditing={() => v !== value && onSave(v)}
      editable={editable}
      placeholder={placeholder}
      placeholderTextColor={MUTED}
      style={style}
    />
  );
}

/** Draws the content of a widget object. Called from the media overlay layer. */
export function WidgetView({ o }: { o: any }) {
  const { canEdit, save } = useContext(WidgetContext);
  const st = stateOf(o);
  const set = (next: any) => canEdit && save(o._id, next);
  switch (o.text) {
    case "counter":
      return (
        <View style={s.box}>
          <Text style={s.big}>{st.n ?? 0}</Text>
          <View style={s.row}>
            <Btn icon="minus" off={!canEdit} on={() => set({ ...st, n: (st.n ?? 0) - 1 })} />
            <Btn icon="plus" off={!canEdit} on={() => set({ ...st, n: (st.n ?? 0) + 1 })} />
            <Btn icon="restart" off={!canEdit} on={() => set({ ...st, n: 0 })} />
          </View>
        </View>
      );
    case "checklist":
      return <Checklist st={st} set={set} canEdit={canEdit} />;
    case "timer":
      return <Timer st={st} set={set} canEdit={canEdit} />;
    case "poll":
      return <Poll st={st} set={set} canEdit={canEdit} />;
    default:
      return (
        <View style={s.box}>
          <Text style={{ color: MUTED }}>Unknown widget</Text>
        </View>
      );
  }
}

type P = { st: any; set: (next: any) => void; canEdit: boolean };

function Checklist({ st, set, canEdit }: P) {
  const items: { t: string; d: boolean }[] = st.items ?? [];
  const put = (i: number, patch: object) =>
    set({ ...st, items: items.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
  const done = items.filter((x) => x.d).length;
  return (
    <View style={[s.box, { alignItems: "stretch", justifyContent: "flex-start", gap: 4 }]}>
      <Text style={s.small}>
        {done}/{items.length} done
      </Text>
      {items.map((it, i) => (
        <View key={i} style={s.row}>
          <Pressable disabled={!canEdit} onPress={() => put(i, { d: !it.d })}>
            <MaterialCommunityIcons
              name={it.d ? "checkbox-marked" : "checkbox-blank-outline"}
              size={22}
              color={BLUE}
            />
          </Pressable>
          <Field
            value={it.t}
            editable={canEdit}
            onSave={(t: string) => put(i, { t })}
            style={[s.input, it.d && { textDecorationLine: "line-through", color: MUTED }]}
          />
          {canEdit && (
            <Pressable onPress={() => set({ ...st, items: items.filter((_, k) => k !== i) })}>
              <MaterialCommunityIcons name="close" size={18} color={MUTED} />
            </Pressable>
          )}
        </View>
      ))}
      {canEdit && items.length < 12 && (
        <Pressable onPress={() => set({ ...st, items: [...items, { t: "", d: false }] })} style={s.row}>
          <MaterialCommunityIcons name="plus" size={20} color={BLUE} />
          <Text style={{ color: BLUE, fontWeight: "700" }}>Add item</Text>
        </Pressable>
      )}
    </View>
  );
}

const mmss = (sec: number) =>
  `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, "0")}`;

/** Countdown that runs for everyone: the end time is saved, each device counts down to it. */
function Timer({ st, set, canEdit }: P) {
  const running = typeof st.endAt === "number";
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);
  const left = running ? Math.max(0, (st.endAt - now) / 1000) : (st.left ?? st.total);
  const finished = running && left <= 0;
  const addMinutes = (m: number) => {
    const total = Math.max(60, (st.total ?? 300) + m * 60);
    set({ total, left: total, endAt: null });
  };
  return (
    <View style={s.box}>
      <Text style={[s.big, finished && { color: "#D92D20" }]}>{mmss(left)}</Text>
      <View style={s.row}>
        {!running && <Btn icon="minus" off={!canEdit} on={() => addMinutes(-1)} />}
        <Btn
          icon={running && !finished ? "pause" : "play"}
          off={!canEdit}
          on={() =>
            running
              ? set({ ...st, endAt: null, left: Math.max(1, Math.round(left)) })
              : set({ ...st, endAt: Date.now() + (finished ? st.total : (st.left ?? st.total)) * 1000 })
          }
        />
        <Btn icon="restart" off={!canEdit} on={() => set({ ...st, endAt: null, left: st.total })} />
        {!running && <Btn icon="plus" off={!canEdit} on={() => addMinutes(1)} />}
      </View>
    </View>
  );
}

/** Poll: tap an option to vote, tap again to withdraw. One vote per person per option. */
function Poll({ st, set, canEdit }: P) {
  const me: any = useQuery(api.users.me);
  const opts: { t: string; v: string[] }[] = st.opts ?? [];
  const total = opts.reduce((n, x) => n + x.v.length, 0) || 1;
  const toggle = (i: number) => {
    if (!me) return;
    set({
      ...st,
      opts: opts.map((x, k) =>
        k !== i
          ? { ...x, v: x.v.filter((u) => u !== me._id) }
          : { ...x, v: x.v.includes(me._id) ? x.v.filter((u) => u !== me._id) : [...x.v, me._id] },
      ),
    });
  };
  return (
    <View style={[s.box, { alignItems: "stretch", justifyContent: "flex-start", gap: 6 }]}>
      <Field
        value={st.q ?? ""}
        editable={canEdit}
        onSave={(q: string) => set({ ...st, q })}
        style={[s.input, { fontWeight: "800" }]}
      />
      {opts.map((x, i) => {
        const mine = !!me && x.v.includes(me._id);
        return (
          <Pressable
            key={i}
            disabled={!canEdit}
            onPress={() => toggle(i)}
            style={[s.opt, mine && { borderColor: BLUE }]}
          >
            <View
              style={[
                StyleSheet.absoluteFill,
                { width: `${(x.v.length / total) * 100}%`, backgroundColor: "#DCE4FF", borderRadius: 8 },
              ]}
            />
            <Text style={{ color: INK, flex: 1 }} numberOfLines={1}>
              {x.t}
            </Text>
            <Text style={{ color: INK, fontWeight: "700" }}>{x.v.length}</Text>
          </Pressable>
        );
      })}
      {canEdit && opts.length < 6 && (
        <Pressable
          onPress={() => set({ ...st, opts: [...opts, { t: `Option ${opts.length + 1}`, v: [] }] })}
          style={s.row}
        >
          <MaterialCommunityIcons name="plus" size={20} color={BLUE} />
          <Text style={{ color: BLUE, fontWeight: "700" }}>Add option</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 8,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  big: { fontSize: 44, fontWeight: "800", color: INK },
  small: { fontSize: 12, color: MUTED, fontWeight: "700" },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BLUE,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { color: "#fff", fontWeight: "800" },
  input: { flex: 1, color: INK, paddingVertical: 2, paddingHorizontal: 0, fontSize: 14 },
  opt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: "#D0D5DD",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    overflow: "hidden",
  },
});
