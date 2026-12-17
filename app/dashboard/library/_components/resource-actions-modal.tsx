"use client";

import Link from "next/link";
import { Archive, BookOpenCheck, Download, DownloadCloud, Eye, Pencil, RotateCcw, ShieldCheck, Trash2, type LucideIcon } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useMediaTypes } from "@/lib/client/use-media-types";
import { mediaCapabilities } from "@/lib/media-types-shared";
import { isResourceReadable, statusConfig, type Resource } from "./resources-data";

interface ResourceActionsModalProps {
  resource: Resource | null;
  /** "archive" = the Archive (Trash) tab: View, Restore, Delete Permanently. */
  mode: "books" | "archive";
  canApprove: boolean;
  onClose: () => void;
  onReview?: (resource: Resource) => void;
  onEdit: (resource: Resource) => void;
  onArchive: (resource: Resource) => void;
  onRestore?: (resource: Resource) => void;
  /** Admin only. */
  onDeletePermanently?: (resource: Resource) => void;
  onToggleDownload: (resource: Resource) => void;
}

interface Action {
  key: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
  tone?: "default" | "primary" | "success" | "danger";
}

const TONES: Record<NonNullable<Action["tone"]>, string> = {
  default: "border-w-300 bg-w-50 text-w-950 hover:bg-w-100 dark:border-border dark:bg-white/5 dark:hover:bg-white/10",
  primary: "border-primary/40 bg-primary/10 text-w-950 hover:bg-primary/20",
  success: "border-green-200 bg-green-50 text-green-800 hover:bg-green-100 dark:border-success/30 dark:bg-success/10 dark:text-success",
  danger: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-destructive/30 dark:bg-destructive/10 dark:text-destructive",
};

/** Every action for one book, opened from its ⋯ button in the Book Inventory table. */
export function ResourceActionsModal({ resource: r, mode, canApprove, onClose, onReview, onEdit, onArchive, onRestore, onDeletePermanently, onToggleDownload }: ResourceActionsModalProps) {
  const { mediaTypes } = useMediaTypes();
  if (!r) return <Modal open={false} onClose={onClose} title="">{null}</Modal>;

  // Run the action and close the window.
  const run = (fn: (res: Resource) => void) => () => { onClose(); fn(r); };
  const readable = isResourceReadable(r);
  const hasFile = !!(r.documentUrl || r.audioUrl || r.videoUrl);
  const actions: Action[] = [];

  if (mode === "archive") {
    actions.push({ key: "view", label: "View details", icon: Eye, href: `/dashboard/library/${r.id}` });
    if (onRestore) actions.push({ key: "restore", label: "Restore", hint: "Back in the library for readers", icon: RotateCcw, onClick: run(onRestore), tone: "success" });
  } else {
    if (r.status === "draft" && canApprove && onReview) actions.push({ key: "review", label: "Review draft", hint: "Approve or send back", icon: ShieldCheck, onClick: run(onReview), tone: "primary" });
    if (readable) actions.push({ key: "read", label: "Read", icon: BookOpenCheck, href: `/dashboard/library/read/${r.id}` });
    if (readable && r.price > 0) actions.push({ key: "preview", label: "Preview as a member", hint: "See the paywall readers see", icon: Eye, href: `/dashboard/library/read/${r.id}?preview=1` });
    actions.push({ key: "view", label: "View details", icon: Eye, href: `/dashboard/library/${r.id}` });
    actions.push({ key: "edit", label: "Edit", icon: Pencil, onClick: run(onEdit) });
    if (hasFile) {
      actions.push(
        r.allowDownload
          ? { key: "download", label: "Stop downloads", hint: "Readers can download now — turn it off", icon: Download, onClick: run(onToggleDownload) }
          : { key: "download", label: "Allow download", hint: "Readers cannot download now — turn it on", icon: DownloadCloud, onClick: run(onToggleDownload), tone: "primary" },
      );
    }
    if (r.status !== "archived" && r.status !== "draft") actions.push({ key: "archive", label: "Archive", hint: "Hide from readers (restorable)", icon: Archive, onClick: run(onArchive) });
  }
  if (onDeletePermanently) actions.push({ key: "delete", label: "Delete permanently", hint: "Cannot be undone", icon: Trash2, onClick: run(onDeletePermanently), tone: "danger" });

  const noChapters = !readable && mediaCapabilities(r.mediaType, mediaTypes).allowsChapters;

  return (
    <Modal open onClose={onClose} title={r.title} size="sm">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 font-lato text-xs text-w-700">
          <span className={`rounded border px-2 py-0.5 font-semibold ${statusConfig[r.status].cls}`}>{statusConfig[r.status].label}</span>
          {r.author && <span>by {r.author}</span>}
          {hasFile && (
            <span className={`rounded px-2 py-0.5 font-semibold ${r.allowDownload ? "bg-green-50 text-green-800 dark:bg-success/10 dark:text-success" : "bg-w-100 text-w-700 dark:bg-white/10"}`}>
              {r.allowDownload ? "Downloads allowed" : "No downloads"}
            </span>
          )}
        </div>
        {noChapters && <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 font-lato text-xs text-amber-800 dark:border-warning/30 dark:bg-warning/10 dark:text-warning">No chapters yet — edit this book and add chapters to make it readable.</p>}

        <ul className="grid gap-2">
          {actions.map((a) => {
            const body = (
              <>
                <a.icon size={16} className="shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{a.label}</span>
                  {a.hint && <span className="block text-xs font-normal opacity-75">{a.hint}</span>}
                </span>
              </>
            );
            const cls = `flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left font-lato text-sm transition-colors ${TONES[a.tone ?? "default"]}`;
            return (
              <li key={a.key}>
                {a.href ? (
                  <Link href={a.href} onClick={onClose} className={cls}>{body}</Link>
                ) : (
                  <button type="button" onClick={a.onClick} className={cls}>{body}</button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}
