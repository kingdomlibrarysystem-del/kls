import { z } from 'zod'
import { normalizeIsbn } from '@/lib/klp-code'

/**
 * Full canonical Resource shape, per use-resources.ts/resources-data.ts.
 * The KLP Code and Kingdom Library ID are never typed: they are assigned
 * automatically when the draft is approved (lib/klp-code.ts). Staff only
 * choose the parts that need judgement — collection, edition, format — and
 * may record an official ISBN once the ISBN agency has issued one. Cover/document/audio/video fields hold real Cloudinary
 * secure_url values from CloudinaryUploadField, not client-only blob:
 * URLs — this form used to accept blob: URLs that never left the
 * browser and were useless once sent to the API.
 */
export const resourceSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters'),
  author: z.string().min(2, 'Author is required'),
  /** FK into the canonical KCS taxonomy (`lib/kcs-taxonomy`) — the leaf/scroll category this resource is filed under. */
  categoryId: z.string().min(1, 'Select a category'),
  totalQty: z.number().int().min(0, 'Must be 0 or more'),
  description: z.string().min(1, 'Description is required'),
  publisher: z.string().min(1, 'Publisher is required'),
  language: z.string().min(1, 'Language is required'),
  /** Auto-filled from a real extracted PDF page count when a document is uploaded (see /api/uploads); still editable for a resource with no document, or to correct it. */
  pages: z.number().int().min(1, 'Must be at least 1 page'),
  /** Reserve (SALE/"Buy") price only — Borrow uses borrowPrice/borrowDurationDays below instead. */
  price: z.number().min(0, 'Must be 0 or more'),
  /** Real Borrow (RENTAL) charge, independent from `price` — Reserve and Borrow are different products with their own pricing. */
  borrowPrice: z.number().min(0, 'Must be 0 or more'),
  /** Days from borrowDate to dueDate for a Borrow — set via a preset (7/14/30) or a genuine custom day count, see BORROW_DURATION_PRESETS. */
  borrowDurationDays: z.number().int().min(1, 'Must be at least 1 day'),
  /** How many of this resource's chapters (once seeded) are readable free before the reader shows a real "Buy to Continue" paywall — see /api/chapters. Ignored while price is 0. */
  freePreviewChapterCount: z.number().int().min(0, 'Must be 0 or more'),
  bindingType: z.enum(['SOFT', 'HARD']),
  /** Code of an admin-managed media type (see useMediaTypes) — validated against the real list by the API, not a fixed enum. */
  mediaType: z.string().min(1, 'Select a media type'),
  /** Comma-separated in the UI, parsed to string[] on submit — see tag-input.tsx. */
  tags: z.array(z.string()),
  /** Real Cloudinary secure_url (or a typed-in remote URL) — see CloudinaryUploadField. */
  coverImage: z.string().min(1, 'A cover image is required'),
  documentUrl: z.string().optional(),
  allowDownload: z.boolean(),
  documentName: z.string().optional(),
  audioUrl: z.string().optional(),
  audioName: z.string().optional(),
  videoUrl: z.string().optional(),
  videoName: z.string().optional(),
  /**
   * Client-only — never sent to POST /api/resources directly. When a TEXT
   * resource is created with real markdown typed here, the modal creates
   * the real Chapter rows (via POST /api/chapters, in order) right after
   * the Resource itself, so a text-based book has real readable content
   * from the moment it's created. Supports adding a whole book at once:
   * each entry becomes one ordered Chapter row. When editing, the modal
   * is pre-filled with the resource's existing chapters and saving
   * reconciles them (patch in place / create extras / delete removed).
   */
  chapters: z.array(z.object({ title: z.string(), content: z.string() })),
  /** KLP collection code ("09"); '' = not chosen yet (required before approval). */
  klpCollection: z.string(),
  /** Edition number, EE in the code. */
  klpEdition: z.number().int().min(1, 'Edition starts at 1').max(99, 'Edition is at most 99'),
  /** KLP format letter; '' = choose automatically from the uploaded files. */
  klpFormat: z.string(),
  /** Official ISBN from the ISBN agency — leave empty while pending. Never self-generated. */
  officialIsbn: z.string().refine((v) => !v.trim() || normalizeIsbn(v) !== null, 'Not a valid ISBN-13 / ISBN-10 — check the digits, or leave it empty while pending'),
})

export type ResourceFormData = z.infer<typeof resourceSchema>

export const defaultResourceFormValues: ResourceFormData = {
  title: '',
  author: '',
  categoryId: '',
  totalQty: 1,
  description: '',
  publisher: '',
  language: 'EN',
  pages: 1,
  price: 0,
  borrowPrice: 0,
  borrowDurationDays: 14,
  freePreviewChapterCount: 0,
  bindingType: 'SOFT',
  // Empty until the media types load — the form then selects the first one in the admin's order.
  mediaType: '',
  tags: [],
  coverImage: '',
  documentUrl: '',
  allowDownload: false,
  documentName: '',
  audioUrl: '',
  audioName: '',
  videoUrl: '',
  videoName: '',
  chapters: [],
  klpCollection: '',
  klpEdition: 1,
  klpFormat: '',
  officialIsbn: '',
}

/** Common language codes a library resource is realistically authored/translated in — replaces a free-text field prone to inconsistent values (e.g. "english" vs "EN" vs "en-US"). */
export const LANGUAGE_OPTIONS = [
  { code: 'EN', label: 'English' },
  { code: 'FR', label: 'French' },
  { code: 'RW', label: 'Kinyarwanda' },
  { code: 'SW', label: 'Swahili' },
  { code: 'HE', label: 'Hebrew' },
  { code: 'GR', label: 'Greek' },
  { code: 'LA', label: 'Latin' },
  { code: 'AR', label: 'Arabic' },
  { code: 'PT', label: 'Portuguese' },
  { code: 'ES', label: 'Spanish' },
] as const

/** Real, common borrow-period presets an admin picks from — "Custom" reveals a plain day-count input instead of one of these fixed values. */
export const BORROW_DURATION_PRESETS = [
  { days: 7, label: '7 days' },
  { days: 14, label: '2 weeks' },
  { days: 30, label: '1 month' },
] as const
