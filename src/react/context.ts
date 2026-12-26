import { createContext } from "react";
import type { ClickEffectConfig, CursorStyle } from "../core/types";

export interface CursorRegistry {
  /** Adds or updates in place. The highest `order` (latest mounted) wins. */
  setGlobal(id: string, style: CursorStyle, order: number): void;
  removeGlobal(id: string): void;
  enterZone(
    id: string,
    style: CursorStyle,
    clickEffect?: false | ClickEffectConfig,
  ): void;
  /** Updates a hovered zone without changing its place in the stack. */
  updateZone(
    id: string,
    style: CursorStyle,
    clickEffect?: false | ClickEffectConfig,
  ): void;
  leaveZone(id: string): void;
}

export const CursorContext = createContext<CursorRegistry | null>(null);

/** How many `CursorZone`s enclose the current component. */
export const ZoneDepthContext = createContext(0);
