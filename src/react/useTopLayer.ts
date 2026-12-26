import { useCallback } from "react";

/**
 * Keeps an overlay in the browser's top layer, above modal dialogs and open
 * popovers. Where the Popover API is missing, the overlay relies on z-index.
 */
export function useTopLayer(): (node: HTMLElement | null) => (() => void) | void {
  return useCallback((node: HTMLElement | null) => {
    if (node === null || typeof node.showPopover !== "function") return;
    node.setAttribute("popover", "manual");
    // Already open when React re-attaches the ref (Strict Mode).
    if (!node.matches(":popover-open")) node.showPopover();

    // The top layer stacks in the order elements enter it, so re-enter after
    // anything else opens.
    const raise = () => {
      node.hidePopover();
      node.showPopover();
    };
    const isOverlay = (target: EventTarget | null) =>
      target instanceof Element && target.closest("[data-react-cursor-overlay]") !== null;
    const onToggle = (event: Event) => {
      if (!isOverlay(event.target) && (event as ToggleEvent).newState === "open") raise();
    };
    const observer = new MutationObserver((records) => {
      if (records.some((r) => r.target instanceof HTMLDialogElement && r.target.open)) raise();
    });
    observer.observe(document.documentElement, { subtree: true, attributeFilter: ["open"] });
    document.addEventListener("toggle", onToggle, true);

    return () => {
      observer.disconnect();
      document.removeEventListener("toggle", onToggle, true);
    };
  }, []);
}
