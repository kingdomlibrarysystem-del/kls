"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the member sidebar is hidden on wide screens. It is SHOWN by
 * default (owner's choice); the ☰ button in the topbar hides / shows it.
 * Kept for the visit only (a new visit starts with the sidebar showing).
 * Phones never show it fixed — there ☰ opens it as a drawer (mobile-menu.tsx).
 */
let hidden = false;
const listeners = new Set<() => void>();

export function toggleDesktopSidebar() {
  hidden = !hidden;
  listeners.forEach((l) => l());
}

export function useDesktopSidebarHidden(): boolean {
  return useSyncExternalStore(
    (onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; },
    () => hidden,
    () => false,
  );
}
