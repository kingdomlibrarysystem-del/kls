/** Binding type per the canonical Book shape — physical books are soft or hard cover. */
export type BindingType = 'SOFT' | 'HARD'

/**
 * Code of an admin-managed media type (ResourceMediaType.code, managed at
 * /dashboard/library/media-types). A plain string on purpose: the list is
 * DATA, so there is no union and no label map here — read names and
 * capabilities with useMediaTypes() / <MediaTypeName>.
 */
export type MediaType = string

/** Digital library resource — a "scroll" categorized under a KCS section. Also the canonical Book shape read by the public library browse/detail pages. */
export interface Resource {
  id: string
  title: string
  author: string
  publisher: string
  /** FK into the canonical KCS taxonomy (`lib/kcs-taxonomy`) — the category/scroll this resource is filed under. Replaces the old free-text `category: string`. */
  categoryId: string
  type: string
  format: string
  language: string
  year: number
  pages: number
  isbn: string
  /** Reserve (SALE/"Buy") price only — Borrow uses borrowPrice instead. */
  price: number
  /** Real Borrow (RENTAL) charge, independent from `price`. */
  borrowPrice: number
  /** Days from borrowDate to dueDate for a Borrow of this resource — see Resource.borrowDurationDays's schema docstring. */
  borrowDurationDays: number
  /** How many of this resource's chapters are readable for free before the reader shows a real paywall (see /api/chapters). Ignored while price is 0. */
  freePreviewChapterCount: number
  /** Renamed conceptually to "quantity" per the canonical shape; totalQty/availableQty split is kept since it's strictly more useful than one combined count. */
  totalQty: number
  availableQty: number
  /** 'draft' = added but not yet approved — never returned to readers. */
  status: 'draft' | 'available' | 'out_of_stock' | 'archived'
  /** One or more cover images — a physical book may have front/back/spine shots. */
  coverImages: string[]
  bindingType: BindingType
  mediaType: MediaType
  description: string
  tags: string[]
  /** The actual document/PDF file for this resource, when mediaType includes text content. Optional — physical-only scrolls have none. */
  documentUrl?: string
  /** Admin choice: readers may download the file (see lib/data/resource-download.ts). */
  allowDownload?: boolean
  /** The actual audio file for this resource, when mediaType includes an audio component. */
  audioUrl?: string
  /** The actual video file for this resource, when mediaType includes a video component. */
  videoUrl?: string
  /** Denormalized from real Review rows (see /api/reviews) — 0 when reviewCount is 0, not a placeholder. */
  avgRating: number
  reviewCount: number
  /** How many real Chapter rows this resource has — the readable content of a TEXT book (see /api/chapters). A resource is readable online when this is > 0 OR documentUrl is set, which is what gates the Read button. */
  chapterCount: number
  /** Unique viewers of this book (ResourceView rows) — server-derived, like chapterCount. */
  views?: number
  /** Official ISBN from the ISBN agency; null while pending. Never self-generated. */
  officialIsbn?: string | null
  /** KLP-SS-YY-NNN-EE-F, assigned when the record is published (lib/klp-code.ts). */
  klpCode?: string | null
  /** 13-digit Kingdom Library ID (internal, not an ISBN). */
  libraryId?: string | null
  /** PublicationCollection code, "01"–"99". */
  klpCollection?: string | null
  klpEdition?: number | null
  /** KLP format letter. */
  klpFormat?: string | null
  /** Why an approver sent a draft back. */
  reviewNote?: string | null
  approvedAt?: string | null
}

export const statusConfig: Record<Resource['status'], { label: string; cls: string }> = {
  draft: { label: 'Draft · awaiting approval', cls: 'bg-amber-50 dark:bg-warning/10 text-amber-800 dark:text-warning border-amber-200 dark:border-warning/30' },
  available: { label: 'Available', cls: 'bg-green-50 dark:bg-success/10 text-green-800 dark:text-success border-green-200 dark:border-success/30' },
  out_of_stock: { label: 'Out of Stock', cls: 'bg-red-50 dark:bg-destructive/10   text-red-800 dark:text-destructive   border-red-200 dark:border-destructive/30' },
  archived: { label: 'Archived', cls: 'bg-w-100    text-w-600     border-w-300' },
}

export const bindingTypeLabels: Record<BindingType, string> = {
  SOFT: 'Softcover',
  HARD: 'Hardcover',
}

/**
 * Whether a resource has anything at all to read online — an uploaded PDF
 * (documentUrl) or real authored chapters (chapterCount). This is the single
 * definition of "readable" shared by the admin inventory table, the public
 * publication page and the member detail pages, so a Read button can never
 * appear for a book the reader would then refuse to open.
 *
 * Both branches matter: gating on documentUrl alone hid Read on every TEXT
 * book (chapters, no PDF), and gating on chapterCount alone would have hidden
 * it on every uploaded-PDF book, which is the majority of the catalog.
 */
export function isResourceReadable(r: Pick<Resource, 'documentUrl' | 'chapterCount'>): boolean {
  return !!r.documentUrl || r.chapterCount > 0
}

/** What kind of media a library item is, for the "Documents / Audio / Video" filters in every library. */
export type ResourceKind = 'document' | 'audio' | 'video'

/** Video or audio when it has one (a recording), else document when it can be read (a file or chapters); null when it has neither yet. */
export function resourceKind(r: Pick<Resource, 'documentUrl' | 'chapterCount' | 'audioUrl' | 'videoUrl'>): ResourceKind | null {
  if (r.videoUrl) return 'video'
  if (r.audioUrl) return 'audio'
  return isResourceReadable(r) ? 'document' : null
}
