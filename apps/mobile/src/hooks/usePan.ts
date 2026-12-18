import { useState } from "react";
import { PanResponder } from "react-native";
import { useLatest } from "./useLatest";

/** What a simple drag does: `grant` at the touch point, `move` with the distance moved since, `end` on release. */
export type PanHandlers = {
  grant: (x: number, y: number) => void;
  move: (dx: number, dy: number) => void;
  end?: () => void;
};

/**
 * A drag that claims the touch (nothing else may take it over). The handlers may change on every render:
 * the responder is created once and always calls the latest ones. Spread `pan.panHandlers` on a View.
 */
export function usePan(handlers: PanHandlers) {
  const latest = useLatest(handlers);
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => latest.current.grant(e.nativeEvent.locationX, e.nativeEvent.locationY),
      onPanResponderMove: (_, g) => latest.current.move(g.dx, g.dy),
      onPanResponderRelease: () => latest.current.end?.(),
      onPanResponderTerminate: () => latest.current.end?.(),
    }),
  );
  return pan;
}

/** What a touch-and-drag does on a board: one finger `down` / `move` / `up` (points in view coordinates), two fingers `pinch`. */
export type TouchHandlers = {
  down: (p: { x: number; y: number }) => void;
  move: (p: { x: number; y: number }) => void;
  pinch: (touches: NativeTouch[]) => void;
  up: () => void;
};
type NativeTouch = { locationX: number; locationY: number };

/**
 * Like `usePan`, but also reports two-finger pinches. `origin` remembers where the touch started
 * (view coordinates) so `move` gets absolute points. Handlers are always the latest ones.
 */
export function useTouchPan(handlers: TouchHandlers, origin: { current: { x: number; y: number } }) {
  const latest = useLatest(handlers);
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const t = e.nativeEvent.touches;
        origin.current = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY };
        if (t.length < 2) latest.current.down(origin.current);
        else latest.current.pinch(t as unknown as NativeTouch[]);
      },
      onPanResponderMove: (e, g) => {
        const t = e.nativeEvent.touches;
        if (t.length >= 2) latest.current.pinch(t as unknown as NativeTouch[]);
        else latest.current.move({ x: origin.current.x + g.dx, y: origin.current.y + g.dy });
      },
      onPanResponderRelease: () => latest.current.up(),
      onPanResponderTerminate: () => latest.current.up(),
    }),
  );
  return pan;
}
