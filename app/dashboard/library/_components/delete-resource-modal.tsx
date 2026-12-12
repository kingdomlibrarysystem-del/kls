import { AlertTriangle, Loader2, Trash2 } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { ElegantButton } from '@/components/ui/elegant-button'
import type { Resource } from './resources-data'

interface DeleteResourceModalProps {
  resource: Resource | null
  /** True while the request runs: the button shows a spinner and the modal cannot be closed. */
  busy?: boolean
  onClose: () => void
  onConfirm: (resource: Resource) => void
}

/** Confirmation before deleting a book permanently (same pattern as Delete User Permanently). */
export function DeleteResourceModal({ resource, busy = false, onClose, onConfirm }: DeleteResourceModalProps) {
  const close = () => { if (!busy) onClose() }
  return (
    <Modal open={!!resource} onClose={close} title="Delete Book Permanently" size="sm">
      {resource && (
        <div>
          <div className="mb-4 flex items-center gap-2 rounded border border-red-200 bg-red-50 p-3 dark:border-destructive/30 dark:bg-destructive/10">
            <AlertTriangle size={14} className="shrink-0 text-red-600 dark:text-destructive" />
            <p className="font-lato text-xs text-red-700 dark:text-destructive">This action cannot be undone — the book cannot be restored.</p>
          </div>
          <p className="mb-3 font-lato text-xs text-w-700 dark:text-muted-foreground">
            The book is removed with everything that is only its own: chapters, reviews, reading progress, highlights,
            notes, favourites, cart items, reservations, finished borrow records and unpaid orders. If it has paid sales
            or a copy is still borrowed, deletion is refused — keep it archived instead. To hide it but keep it, use Archive.
          </p>
          <p className="mb-4 font-lato text-sm text-w-700">
            Permanently delete <span className="font-semibold text-w-950">&ldquo;{resource.title}&rdquo;</span>?
          </p>
          <div className="flex gap-2">
            <ElegantButton
              variant="primary"
              onClick={() => onConfirm(resource)}
              disabled={busy}
              aria-busy={busy}
              className="flex flex-1 items-center justify-center gap-1.5 border-red-700 bg-red-600 py-2 text-sm hover:bg-red-700 disabled:cursor-wait disabled:opacity-80"
            >
              {busy ? <><Loader2 size={14} className="animate-spin" /> Deleting…</> : <><Trash2 size={14} /> Delete Permanently</>}
            </ElegantButton>
            <ElegantButton variant="outline" onClick={close} disabled={busy} className="flex-1 py-2 text-sm disabled:opacity-50">
              Cancel
            </ElegantButton>
          </div>
        </div>
      )}
    </Modal>
  )
}
