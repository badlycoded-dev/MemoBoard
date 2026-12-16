import { createContext } from "react";

/** What a widget may do: change its state (only when the user can edit the board). */
export type WidgetEnv = {
  canEdit: boolean;
  /** Saves a widget's new state (any JSON-able value). */
  save: (id: string, state: unknown) => void;
};

export const WidgetContext = createContext<WidgetEnv>({ canEdit: false, save: () => {} });
