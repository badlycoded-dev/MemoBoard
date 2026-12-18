/**
 * Widgets = small live tools placed on a whiteboard (counter, checklist, timer, poll, dice, clock, note).
 *
 * A widget is an ordinary whiteboard object with `kind: "widget"`:
 *   - `text` holds the widget kind (see WidgetKind),
 *   - `code` holds its state as JSON (parsed with `stateOf`),
 * so it moves, resizes, rotates, locks and syncs like every other item.
 * State changes go through `objects.widgetState` (no conflict drafts, last write wins).
 *
 * To add a widget: add it to WIDGETS here and add a branch in `WidgetView.tsx`.
 */
export type WidgetKind = "counter" | "checklist" | "timer" | "poll" | "dice" | "clock" | "note" | "links";

export type WidgetDef = {
  kind: WidgetKind;
  label: string;
  icon: any;
  /** Starting size on the board. */
  w: number;
  h: number;
  /** Starting state. */
  initial: () => any;
};

export const WIDGETS: WidgetDef[] = [
  { kind: "counter", label: "Counter", icon: "counter", w: 220, h: 150, initial: () => ({ n: 0 }) },
  {
    kind: "checklist",
    label: "Checklist",
    icon: "format-list-checks",
    w: 260,
    h: 230,
    initial: () => ({ items: [{ t: "First item", d: false }] }),
  },
  {
    kind: "timer",
    label: "Timer",
    icon: "timer-outline",
    w: 240,
    h: 170,
    // total = seconds to count down from; endAt = ms timestamp while running; left = seconds when paused
    initial: () => ({ total: 300, left: 300, endAt: null }),
  },
  {
    kind: "poll",
    label: "Poll",
    icon: "poll",
    w: 280,
    h: 230,
    initial: () => ({
      q: "Your question?",
      opts: [
        { t: "Yes", v: [] },
        { t: "No", v: [] },
      ],
    }),
  },
  // sides = number of faces; v = last roll (0 = not rolled yet); rolls = how many times it was rolled
  {
    kind: "dice",
    label: "Dice",
    icon: "dice-multiple-outline",
    w: 200,
    h: 190,
    initial: () => ({ sides: 6, v: 0, rolls: 0 }),
  },
  // h24 = 24-hour format; every device shows its own local time
  { kind: "clock", label: "Clock", icon: "clock-outline", w: 220, h: 130, initial: () => ({ h24: true }) },
  { kind: "note", label: "Note card", icon: "note-text-outline", w: 240, h: 200, initial: () => ({ t: "" }) },
  // items = [{ t: title, u: address }]
  {
    kind: "links",
    label: "Link list",
    icon: "link-variant",
    w: 280,
    h: 220,
    initial: () => ({ items: [{ t: "Example", u: "https://example.com" }] }),
  },
];

/** Makes a typed address openable: adds https:// when there is no scheme; only http, https and mailto are allowed (else null). */
export function safeUrl(input: string): string | null {
  const u = input.trim();
  if (!u) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(u) && !/^[^/]+:\d+(\/|$)/.test(u) ? u : `https://${u}`;
  return /^(https?:|mailto:)/i.test(withScheme) ? withScheme : null;
}

export const widgetDef = (kind?: string) => WIDGETS.find((w) => w.kind === kind);

/** Parses a widget's saved state; falls back to the starting state if it is missing or broken. */
export function stateOf(o: { text?: string; code?: string }): any {
  const def = widgetDef(o.text);
  try {
    return o.code ? JSON.parse(o.code) : (def?.initial() ?? {});
  } catch {
    return def?.initial() ?? {};
  }
}
