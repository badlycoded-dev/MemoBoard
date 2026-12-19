import { useRef, useState } from "react";
import { useGone } from "./hooks/useGone";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSettings } from "@/services/settings";
import { BoardThemeProvider, useBoardTheme } from "@/features/whiteboard/components/BoardTheme";
import { INITIAL_TOOL_CONFIG } from "@/features/whiteboard/components/constants";
import { Tool, isArrow, hit, Pt, ghostOf, selectionBox } from "@/features/whiteboard/components/model";
import { BoardHeader } from "@/features/whiteboard/components/BoardHeader";
import { CollabBar, Toast } from "@/features/collab/components/CollabBar";
import { LockOverlay, lockedByOther } from "@/features/collab/components/LockOverlay";
import { errorText } from "@/services/errors";
import { useWhiteboard } from "@/features/whiteboard/hooks/useWhiteboard";
import { useLock } from "@/hooks/useLock";
import { Toolbar } from "@/features/whiteboard/components/Toolbar";
import { BoardCanvas, TopOverlay } from "@/features/whiteboard/components/BoardCanvas";
import { SelectionBar } from "@/features/whiteboard/components/SelectionBar";
import { useCamera } from "@/features/whiteboard/hooks/useCamera";
import { useGestures } from "@/features/whiteboard/hooks/useGestures";
import { useBoardWrites } from "@/features/whiteboard/hooks/useBoardWrites";
import { useHistory } from "@/features/whiteboard/hooks/useHistory";
import { useItemActions } from "@/features/whiteboard/hooks/useItemActions";
import { BoardDialogs } from "@/features/whiteboard/components/BoardDialogs";
import { EditSheet } from "@/features/whiteboard/components/EditSheet";
import { WidgetLayer } from "@/features/whiteboard/components/WidgetLayer";
import type { Live, WbItem, WbStroke } from "@/features/whiteboard/components/types";
import type { EditForm } from "@/features/whiteboard/components/EditSheet";

function BoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter(),
    ins = useSafeAreaInsets(),
    st = useSettings();
  const hz = st.toolbar === "horizontal";
  const T = useBoardTheme();
  const card = T.panel;
  const {
    board,
    strokesRaw,
    objsRaw,
    addS,
    rmS,
    addO,
    rmO,
    patchO,
    lockO,
    unlockO,
    setWidgetState,
    widgetOp,
    upload,
    me,
    presence,
    note,
    setNote,
    ro,
  } = useWhiteboard(id);
  const [tool, setTool] = useState<Tool>("select"),
    [, setCtl] = useState(false),
    [cfg, setCfg] = useState(INITIAL_TOOL_CONFIG);
  const [sel, setSelRaw] = useState<string | null>(null),
    [form, setForm] = useState<EditForm | null>(null);
  const [draft, setDraft] = useState<Live | null>(null),
    [over, setOver] = useState<Record<string, any>>({}),
    [pend, setPend] = useState<any[]>([]);
  const [open, setOpen] = useState(false),
    [grp, setGrp] = useState<any>(null),
    [sheet, setSheet] = useState<null | "size" | "scale" | "color">(null);
  const [linkPrompt, setLinkPrompt] = useState(false);
  const [emojiPicker, setEmojiPicker] = useState(false);
  const [widgetPicker, setWidgetPicker] = useState(false);
  const [recorderOpen, setRecorderOpen] = useState(false);
  const dropPoint = useRef<Pt | null>(null);
  const emojiAt = useRef<Pt | null>(null);
  const linkAt = useRef<Pt | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [taskPickerOpen, setTaskPickerOpen] = useState(false);
  const dim = useRef({ w: 360, h: 640 });
  const {
    cam,
    setCam,
    pinch,
    setZoom,
    toWorld: W,
    pinchTo: pinchFn,
    wheel,
  } = useCamera(dim, () => {
    live.current = null;
    setDraft(null);
    setOver({});
  });
  const live = useRef<Live | null>(null),
    gone = useGone();
  const origin = useRef({ x: 0, y: 0 }),
    lastTap = useRef({ id: "", t: 0 });

  const strokes: WbStroke[] = [
    ...strokesRaw.filter((s: WbStroke) => !gone.ids.has(s._id)),
    ...pend.filter((p) => p.isS),
  ];
  const objs: WbItem[] = [
    ...objsRaw.filter((o: WbItem) => !gone.ids.has(o._id)).map((o: WbItem) => ({ ...o, ...over[o._id] })),
    ...pend.filter((p) => !p.isS),
  ];
  const map = new Map(objs.map((o) => [o._id, o]));
  const c = cfg[tool],
    selO = sel ? map.get(sel) : null,
    fo = form ? map.get(form.id) : null;
  const setSel = (v: string | null) => {
    const o = typeof v === "string" ? map.get(v) : undefined;
    if (o && lockedByOther(o, me?._id)) return setNote(`${o.lockedName ?? "Someone"} is editing this item`);
    setSelRaw(v);
  };
  useLock(!ro && selO && !String(selO._id).startsWith("t0") ? selO._id : null, lockO, unlockO, (by) => {
    setSelRaw(null);
    setNote(`${by} is editing this item`);
  });
  const top = (p: Pt, noArrow = false) =>
    [...objs].reverse().find((o) => !(noArrow && isArrow(o.kind)) && hit(o, p, map));
  const history = useHistory({ addS, rmS, addO, rmO, patchO, boardId: board?._id, markGone: gone.add });
  const { push } = history;

  const { create, del } = useBoardWrites({ board, addS, addO, rmS, rmO, push, gone, sel, setSel, setPend });
  const {
    addEmoji,
    openEdit,
    save,
    attach,
    addText,
    addTip,
    addCode,
    addLink,
    pickFiles,
    capture,
    addTaskLink,
    pinAsset,
    loadText,
    mid,
    place,
  } = useItemActions({
    dropPoint,
    linkAt,
    board,
    upload,
    onError: (e: unknown) => setNote(errorText(e, "Upload failed.")),
    patchO,
    form,
    setForm,
    fo,
    push,
    create,
    setSel,
    setTool,
    setGrp,
    setSheet,
    setLinkPrompt,
    dim,
    W,
  });
  const { setColor, change, pan } = useGestures({
    W,
    addCode,
    addS,
    addText,
    addTip,
    board,
    c,
    cam,
    cfg,
    create,
    del,
    dropPoint,
    emojiAt,
    form,
    gone,
    lastTap,
    live,
    map,
    openEdit,
    origin,
    over,
    patchO,
    pinch,
    pinchFn,
    push,
    rmS,
    selO,
    setCam,
    setCfg,
    setCtl,
    setDraft,
    setEmojiPicker,
    setGrp,
    setOver,
    setPend,
    setSel,
    setSheet,
    setTool,
    strokes,
    tool,
    top,
  });
  const ghost = ghostOf(draft, tool, c);
  const sb = selO ? selectionBox(selO, map) : null;
  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => {
        dim.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
      }}
    >
      <BoardCanvas pan={pan} wheel={wheel} />
      <WidgetLayer
        strokes={strokes}
        objs={objs}
        map={map}
        cam={cam}
        canEdit={!ro}
        canVote={!!me && !!board}
        setWidgetState={setWidgetState}
        widgetOp={widgetOp}
        onError={setNote}
      />
      <TopOverlay
        tool={tool}
        draft={draft}
        c={c}
        objs={objs}
        map={map}
        ghost={ghost}
        sb={sb}
        selO={selO}
        cam={cam}
      />

      <LockOverlay objs={objs} cam={cam} meId={me?._id} presence={presence} />
      <BoardHeader
        title={board?.name ?? "Loading..."}
        accent={st.accent}
        variant={st.headerStyle}
        topInset={ins.top}
        onBack={() => router.replace(board?.parentPublicId ? (`/task/${board.parentPublicId}` as any) : "/")}
        onSettings={() => router.push("/settings?from=whiteboards" as any)}
        right={
          board ? (
            <CollabBar
              boardId={board._id}
              publicId={board.parentPublicId ?? board.publicId}
              ownerId={board.ownerId}
              role={board.role}
              editing={selO?.kind}
              drafts
              onNote={setNote}
            />
          ) : undefined
        }
      />
      <Toast note={note} onNote={setNote} />

      {!ro && (
        <Toolbar
          tool={tool}
          cfg={cfg}
          zoomPct={Math.round(cam.k * 100)}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
          top0={ins.top + 60}
          safe={{ left: ins.left, right: ins.right, bottom: ins.bottom }}
          anchor={st.toolbarAnchor}
          horizontal={hz}
          showFull={st.showFullToolbar}
          menu={{ open, setOpen, group: grp, setGroup: setGrp, sheet, setSheet }}
          actions={{
            setTool,
            undo: history.undo,
            redo: history.redo,
            addText,
            addTip,
            addCode,
            openEmoji: () => setEmojiPicker(true),
            openPin: () => setPinOpen(true),
            setZoom,
            setColor,
            setWidth: (width: number) => setCfg({ ...cfg, [tool]: { ...c, width } }),
          }}
        />
      )}

      {!ro && (
        <SelectionBar
          visible={!!selO && tool === "select" && !form}
          selO={selO}
          card={card}
          hz={hz}
          st={st}
          change={change}
          openEdit={openEdit}
          del={del}
          patchO={patchO}
        />
      )}

      <BoardDialogs
        recorder={[recorderOpen, setRecorderOpen]}
        widgets={[widgetPicker, setWidgetPicker]}
        emoji={[emojiPicker, setEmojiPicker]}
        link={[linkPrompt, setLinkPrompt]}
        pin={[pinOpen, setPinOpen]}
        taskPicker={[taskPickerOpen, setTaskPickerOpen]}
        taskBoardId={board?.parentId}
        pickFiles={pickFiles}
        capture={capture}
        addTaskLink={addTaskLink}
        pinAsset={pinAsset}
        place={place}
        mid={mid}
        addEmoji={addEmoji}
        addLink={addLink}
        dropPoint={dropPoint}
        emojiAt={emojiAt}
      />
      {!ro && (
        <EditSheet
          form={form}
          setForm={setForm}
          file={fo?.file}
          onSave={save}
          onDelete={() => {
            if (form) del(form.o, false);
            setForm(null);
          }}
          onAttach={attach}
          onLoadText={loadText}
        />
      )}
    </View>
  );
}

export default function Whiteboard() {
  const { theme } = useSettings();
  return (
    <BoardThemeProvider mode={theme}>
      <BoardScreen />
    </BoardThemeProvider>
  );
}
