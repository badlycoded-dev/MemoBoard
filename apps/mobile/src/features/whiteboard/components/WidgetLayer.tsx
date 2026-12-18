import { errorText } from "@/services/errors";
import { WidgetContext } from "@/features/whiteboard/components/widgets/WidgetContext";
import { LayerStack } from "@/features/whiteboard/components/BoardCanvas";

/** All items and strokes, with the live-widget context (saving widget state, atomic widget ops) around them. */
export function WidgetLayer(p: {
  strokes: any;
  objs: any;
  map: any;
  cam: any;
  canEdit: boolean;
  canVote: boolean;
  setWidgetState: (a: { id: any; state: string }) => Promise<unknown>;
  widgetOp: (a: { id: any; op: any }) => Promise<unknown>;
  onError: (message: string) => void;
}) {
  return (
    <WidgetContext.Provider
      value={{
        canEdit: p.canEdit,
        save: (id, state) => p.setWidgetState({ id, state: JSON.stringify(state) }),
        op: (id, op) =>
          p.widgetOp({ id, op }).catch((e) => p.onError(errorText(e, "Could not change the widget."))),
        canVote: p.canVote,
      }}
    >
      <LayerStack strokes={p.strokes} objs={p.objs} map={p.map} cam={p.cam} />
    </WidgetContext.Provider>
  );
}
