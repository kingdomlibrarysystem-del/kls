"use client";

import MemberSidebar from "./member-sidebar";
import { useDesktopSidebarHidden } from "./member-sidebar-state";

/** The member sidebar beside the page on tablets and computers (md and up), unless hidden with ☰. */
export function MemberDesktopSidebar() {
  const hidden = useDesktopSidebarHidden();
  if (hidden) return null;
  return (
    <div className="hidden h-full md:flex">
      <MemberSidebar />
    </div>
  );
}
