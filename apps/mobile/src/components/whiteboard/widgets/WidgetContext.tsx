import { createContext } from "react";

/** What a widget may do: change its state (only when the user can edit the board). */
export type WidgetEnv = {
  canEdit: boolean;
  /** Saves a widget's new state (any JSON-able value). */
  save: (id: string, state: unknown) => void;
  /** Atomic change on the server (counter +1, poll vote): never loses a simultaneous change by someone else. */
  op: (id: string, op: { t: "inc"; key: string; by: number } | { t: "vote"; option: number }) => void;
  /** Whether the person may vote in polls (viewers may, even though they cannot edit). */
  canVote: boolean;
};

export const WidgetContext = createContext<WidgetEnv>({
  canEdit: false,
  save: () => {},
  op: () => {},
  canVote: false,
});
