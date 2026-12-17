import Image from "next/image";
import { useState } from "react";
import { Eye, Package, MessageCircle, MoreHorizontal } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/data-table";
import { getCategoryById } from "@/lib/kcs-taxonomy";
import {
  statusConfig,
  bindingTypeLabels,
  resourceKind,
  type Resource,
  type ResourceKind,
} from "./resources-data";
import { useMediaTypes } from "@/lib/client/use-media-types";
import { mediaTypeName } from "@/lib/media-types-shared";
import { ResourceActionsModal } from "./resource-actions-modal";

interface ResourcesTableProps {
  data: Resource[];
  statusFilter: Resource["status"] | "all";
  typeFilter: string;
  onStatusFilterChange: (value: Resource["status"] | "all") => void;
  onTypeFilterChange: (value: string) => void;
  onEdit: (resource: Resource) => void;
  onArchive: (resource: Resource) => void;
  /** Admin / library:approve — shows "Review" on drafts. */
  canApprove?: boolean;
  onReview?: (resource: Resource) => void;
  /** "Documents / Audio / Video" filter. */
  kindFilter: ResourceKind | "all";
  onKindFilterChange: (value: ResourceKind | "all") => void;
  /** "books" = the live list (no archived); "archive" = the Archive (Trash) tab with Restore. */
  mode?: "books" | "archive";
  onRestore?: (resource: Resource) => void;
  /** Admin only — opens the permanent-delete confirmation. */
  onDeletePermanently?: (resource: Resource) => void;
  /** Turn readers' downloads on / off for this book. */
  onToggleDownload: (resource: Resource) => void;
}

/** DataTable of library resources with View/Edit/Archive row actions and status/type filters. */
export function ResourcesTable({
  data,
  statusFilter,
  typeFilter,
  onStatusFilterChange,
  onTypeFilterChange,
  onEdit,
  onArchive,
  canApprove = false,
  onReview,
  kindFilter,
  onKindFilterChange,
  mode = "books",
  onRestore,
  onDeletePermanently,
  onToggleDownload,
}: ResourcesTableProps) {
  const { mediaTypes } = useMediaTypes();
  const archive = mode === "archive";
  const tableData = data.filter((r) => {
    const matchStatus = archive || statusFilter === "all" || r.status === statusFilter;
    const matchType =
      typeFilter === "all" || r.type.toLowerCase() === typeFilter;
    const matchKind = kindFilter === "all" || resourceKind(r) === kindFilter;
    return matchStatus && matchType && matchKind;
  });
  const [actionsFor, setActionsFor] = useState<Resource | null>(null);

  const types = [
    "all",
    ...Array.from(new Set(data.map((r) => r.type.toLowerCase()))),
  ];

  const columns: Column<Resource>[] = [
    {
      key: "title",
      label: "Resource",
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-12 shrink-0 rounded overflow-hidden bg-w-200 dark:bg-white/10">
            {r.coverImages[0] ? (
              <Image
                src={r.coverImages[0]}
                alt={r.title}
                fill
                sizes="36px"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-0.5">
                <Package size={14} className="text-w-400 dark:text-muted-foreground" />
                <span className="font-lato text-[8px] font-semibold text-w-500 uppercase tracking-wide leading-none">Kingdom Library</span>
              </div>
            )}
          </div>
          <div>
            <p className="font-semibold text-w-950 max-w-45 truncate">
              {r.title}
            </p>
            <p className="text-xs text-w-600">{r.author}</p>
            {r.klpCode && <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{r.klpCode}</p>}
          </div>
        </div>
      ),
    },
    {
      key: "categoryId",
      label: "KCS Section",
      sortable: true,
      render: (r) => {
        const category = getCategoryById(r.categoryId);
        const rootCode = category
          ? getCategoryById(category.parentId ?? "")?.code
          : undefined;
        return (
          <div>
            <p>{category?.name.en ?? "Uncategorized"}</p>
            {rootCode && (
              <span className="inline-block px-1.5 py-0.5 bg-w-100 text-w-700 rounded text-xs font-mono font-semibold mt-0.5">
                {rootCode}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "language",
      label: "Lang",
      sortable: true,
      render: (r) => (
        <span className="px-2 py-0.5 bg-w-100 text-w-950 rounded text-xs font-lato">
          {r.language}
        </span>
      ),
    },
    {
      key: "bindingType",
      label: "Binding / Media",
      sortable: true,
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          <span className="px-1.5 py-0.5 bg-w-100 text-w-700 rounded text-xs font-lato">
            {bindingTypeLabels[r.bindingType]}
          </span>
          <span className="px-1.5 py-0.5 bg-w-100 text-w-700 rounded text-xs font-lato">
            {mediaTypeName(r.mediaType, mediaTypes)}
          </span>
        </div>
      ),
    },
    {
      key: "availableQty",
      label: "Stock",
      sortable: true,
      render: (r) => (
        <div>
          <p
            className={`font-semibold ${r.availableQty === 0 ? "text-red-700" : "text-green-700 dark:text-success"}`}
          >
            {r.availableQty} / {r.totalQty}
          </p>
          <p className="text-xs text-w-600">available / total</p>
        </div>
      ),
    },
    {
      key: "views",
      label: "Views / Reviews",
      sortable: true,
      render: (r) => (
        <div className="flex flex-col gap-0.5 text-xs font-lato text-w-700 dark:text-muted-foreground whitespace-nowrap">
          <span className="inline-flex items-center gap-1" title="Unique viewers"><Eye size={12} /> <span suppressHydrationWarning>{(r.views ?? 0).toLocaleString()}</span></span>
          <span className="inline-flex items-center gap-1" title="Member reviews"><MessageCircle size={12} /> {r.reviewCount}</span>
        </div>
      ),
    },
    {
      key: "price",
      label: "Price",
      sortable: true,
      render: (r) => (
        <span className="font-cinzel text-sm font-semibold text-w-600">
          {r.price.toLocaleString()} RWF
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (r) => (
        <span
          className={`px-2.5 py-0.5 rounded border text-xs font-lato font-semibold ${statusConfig[r.status].cls}`}
        >
          {statusConfig[r.status].label}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      className: "text-right",
      // One ⋯ button per row; every action for the book is in the window it opens (resource-actions-modal.tsx).
      render: (r) => (
        <button
          type="button"
          onClick={() => setActionsFor(r)}
          aria-label={`Actions for ${r.title}`}
          aria-haspopup="dialog"
          className="ml-auto flex size-9 items-center justify-center rounded-full border border-w-300 bg-w-50 text-w-950 transition-colors hover:bg-w-100 dark:border-border dark:bg-white/5 dark:hover:bg-white/10"
        >
          <MoreHorizontal size={18} />
        </button>
      ),
    },
  ];

  return (
    <>
    <ResourceActionsModal
      resource={actionsFor}
      mode={mode}
      canApprove={canApprove}
      onClose={() => setActionsFor(null)}
      onReview={onReview}
      onEdit={onEdit}
      onArchive={onArchive}
      onRestore={onRestore}
      onDeletePermanently={onDeletePermanently}
      onToggleDownload={onToggleDownload}
    />
    <DataTable<Resource>
      data={tableData}
      columns={columns}
      rowKey={(r) => r.id}
      searchPlaceholder="Search title, author, KLP code, ISBN..."
      searchFilter={(r, q) =>
        r.title.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        (r.klpCode?.toLowerCase().includes(q) ?? false) ||
        (r.libraryId?.includes(q.replace(/\s/g, "")) ?? false) ||
        (r.officialIsbn?.includes(q.replace(/[\s-]/g, "")) ?? false) ||
        (getCategoryById(r.categoryId)?.name.en.toLowerCase().includes(q) ??
          false)
      }
      filters={
        <>
          {!archive && <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as Resource["status"] | "all")
            }
            className="px-3 py-2 font-lato text-sm border border-w-400 bg-white dark:bg-card! rounded focus:border-w-600 dark:focus:border-primary focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {(Object.keys(statusConfig) as Resource["status"][]).filter((s) => s !== "archived").map((s) => (
              <option key={s} value={s}>
                {statusConfig[s].label}
              </option>
            ))}
          </select>}
          <select
            value={kindFilter}
            onChange={(e) => onKindFilterChange(e.target.value as ResourceKind | "all")}
            aria-label="Media type"
            className="px-3 py-2 font-lato text-sm border border-w-400 bg-white dark:bg-card! rounded focus:border-w-600 dark:focus:border-primary focus:outline-none"
          >
            <option value="all">All Media</option>
            <option value="document">Documents</option>
            <option value="audio">Audio</option>
            <option value="video">Video</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => onTypeFilterChange(e.target.value)}
            className="px-3 py-2 font-lato text-sm border border-w-400 bg-white dark:bg-card! rounded focus:border-w-600 dark:focus:border-primary focus:outline-none"
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t === "all"
                  ? "All Types"
                  : t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </>
      }
      emptyMessage={archive ? "The Archive is empty." : "No resources match your filters."}
    />
    </>
  );
}
