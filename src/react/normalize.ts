import type { CursorStyle, NativeCursorValue } from "../core/types";

export type CursorInput = NativeCursorValue | CursorStyle;

/**
 * Comparable identity for a cursor input, so inline objects don't count as a
 * change. React elements can't be stringified (circular), so `render` is
 * compared separately by identity.
 */
export function cursorKeys(input: CursorInput): [render: unknown, style: string | undefined] {
  if (typeof input === "object" && input !== null && "render" in input) {
    const { render, ...rest } = input;
    return [render, JSON.stringify(rest)];
  }
  return [null, JSON.stringify(input)];
}

export function normalizeCursor(input: CursorInput): CursorStyle {
  return typeof input === "string" ? { native: input } : (input as CursorStyle);
}
