import { useInsertionEffect } from "react";

/** Attribute a zone carries to pick up its native `cursor` rule. */
export const ZONE_ATTRIBUTE = "data-react-cursor-zone";

const rules = new Map<string, { element: HTMLStyleElement; users: number }>();

function ruleFor(key: string, depth: number, cursor: string): string {
  const escaped = key.replace(/["\\]/g, "\\$&");
  // Repeating the attribute raises specificity, so nested zones beat outer ones
  // no matter which rule was inserted first.
  const selector = `[${ZONE_ATTRIBUTE}="${escaped}"]`.repeat(depth);
  return `${selector}, ${selector} * { cursor: ${cursor} !important; }`;
}

/**
 * Adds one stylesheet rule per distinct (depth, cursor) pair and returns the
 * attribute value that selects it. Rules live as long as a zone needs them, so
 * hovering never touches a stylesheet and never restyles the whole page.
 */
export function useZoneStyle(depth: number, cursor: string | undefined): string | undefined {
  const key = cursor === undefined ? undefined : `${depth}:${cursor}`;

  useInsertionEffect(() => {
    if (key === undefined || cursor === undefined) return;
    let rule = rules.get(key);
    if (rule === undefined) {
      const element = document.createElement("style");
      element.textContent = ruleFor(key, depth, cursor);
      document.head.appendChild(element);
      rule = { element, users: 0 };
      rules.set(key, rule);
    }
    rule.users++;
    return () => {
      if (--rule.users === 0) {
        rule.element.remove();
        rules.delete(key);
      }
    };
  }, [key, depth, cursor]);

  return key;
}
