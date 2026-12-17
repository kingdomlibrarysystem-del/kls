'use client'

import { useState } from 'react'
import { PlusCircle, AlertTriangle, Archive } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ElegantButton } from '@/components/ui/elegant-button'
import { useCategories } from '@/lib/kcs-taxonomy/use-categories'
import { useMediaTypes } from '@/lib/client/use-media-types'
import { mediaCapabilities } from '@/lib/media-types-shared'
import { type Resource, type ResourceKind } from './resources-data'
import { useResources, addResource, updateResource, archiveResource, restoreResource, deleteResourcePermanently } from './use-resources'
import { DeleteResourceModal } from './delete-resource-modal'
import { ReviewDraftModal } from './review-draft-modal'
import type { CollectionOption } from '@/lib/data/klp-register'
import { ResourcesStats } from './resources-stats'
import { ResourcesTable } from './resources-table'
import { ResourceFormModal } from './resource-form-modal'
import { realChaptersFrom, syncResourceChapters, createResourceChapters } from './sync-resource-chapters'
import type { ResourceFormData } from './resource-form-schema'

/**
 * Book Inventory: full CRUD over the shared resources store — Create (via
 * modal, posted to the real Resource API), Details (existing modal, now
 * wired to Edit), Edit (pre-filled modal writing back via PATCH),
 * Archive = the book's Trash (a PATCH of `status`: hidden from readers,
 * nothing erased), listed in its own Archive tab with Restore and — for
 * admins — Delete Permanently (cannot be undone), like the users' Trash. The public library browse/detail pages read this
 * same store, so changes here are immediately visible there.
 */
interface LibraryViewProps {
  /** Admin or a role with library:approve — resolved on the server. */
  canApprove: boolean
  /** Admin only: Delete Permanently. */
  isAdmin?: boolean
  /** KLP collections (admin-managed), loaded on the server. */
  collections: CollectionOption[]
}

export function LibraryView({ canApprove, isAdmin = false, collections }: LibraryViewProps) {
  const [tab, setTab] = useState<'books' | 'archive'>('books')
  const [statusFilter, setStatusFilter] = useState<Resource['status'] | 'all'>('all')
  const [kindFilter, setKindFilter] = useState<ResourceKind | 'all'>('all')
  const [deleting, setDeleting] = useState<Resource | null>(null)
  // One random key per "Add Resource" form: a resend of the same form returns the book already made (no duplicates).
  const [submissionKey, setSubmissionKey] = useState('')
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [typeFilter, setTypeFilter] = useState('all')
  const [toast, setToast] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Resource | null>(null)
  const [reviewing, setReviewing] = useState<Resource | null>(null)
  // Staff see drafts here (readers never do); everything else in the app gets the reader view.
  const { data, loading: resourcesLoading, error: resourcesError } = useResources({ includeDrafts: true })
  const { loading: categoriesLoading, error: categoriesError } = useCategories()
  const { mediaTypes } = useMediaTypes()

  const loading = resourcesLoading || categoriesLoading
  const error = resourcesError ?? categoriesError

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 5000) }
  const drafts = data.filter((r) => r.status === 'draft').length
  const live = data.filter((r) => r.status !== 'archived')
  const archived = data.filter((r) => r.status === 'archived')

  const handleArchive = async (r: Resource) => {
    try {
      await archiveResource(r.id)
      showToast(`"${r.title}" moved to the Archive. You can restore it from the Archive tab.`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not archive this resource — please try again.')
    }
  }

  const handleRestore = async (r: Resource) => {
    try {
      await restoreResource(r)
      showToast(`Restored "${r.title}" — readers can see it again.`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not restore this resource — please try again.')
    }
  }

  const handleToggleDownload = async (r: Resource) => {
    try {
      await updateResource(r.id, { allowDownload: !r.allowDownload })
      showToast(r.allowDownload ? `Readers can no longer download "${r.title}".` : `Readers can now download "${r.title}".`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not change downloads for this resource — please try again.')
    }
  }

  const handleDeletePermanently = async (r: Resource) => {
    setDeleteBusy(true)
    try {
      showToast(await deleteResourcePermanently(r.id))
      setDeleting(null)
    } catch (err) {
      setDeleting(null)
      showToast(err instanceof Error ? err.message : 'Could not delete this resource — please try again.')
    } finally {
      setDeleteBusy(false)
    }
  }

  const openCreate = () => { setEditing(null); setSubmissionKey(crypto.randomUUID()); setFormOpen(true) }
  const openEdit = (r: Resource) => { setEditing(r); setFormOpen(true) }

  const handleSave = async (formData: ResourceFormData, editingId: string | null) => {
    try {
      const { coverImage, documentUrl, documentName, audioUrl, audioName, videoUrl, videoName, chapters, ...rest } = formData
      const fileFields = {
        documentUrl: documentUrl || undefined,
        audioUrl: audioUrl || undefined,
        videoUrl: videoUrl || undefined,
      }
      // A TEXT book's readable content lives in Chapter rows.
      const realChapters = realChaptersFrom({ chapters }, mediaCapabilities(formData.mediaType, mediaTypes).allowsChapters)

      if (editingId) {
        await updateResource(editingId, { ...rest, coverImages: [coverImage], ...fileFields })
        await syncResourceChapters(editingId, realChapters)
        showToast(`Updated "${formData.title}" with ${realChapters.length} chapter${realChapters.length === 1 ? '' : 's'}.`)
      } else {
        const created = await addResource({
          ...rest,
          type: 'Scroll',
          format: 'Physical',
          year: new Date().getFullYear(),
          availableQty: formData.totalQty,
          coverImages: [coverImage],
          ...fileFields,
        }, submissionKey)
        // A TEXT book authored with real markdown gets its real Chapter
        // rows right away — sequentially, so each POST's server-side
        // `order` assignment (next after this resource's last) lands in the
        // order the admin typed them — giving the book genuine readable
        // content from creation without a separate authoring step.
        //
        // The Resource already exists by this point, so a chapter failure here
        // would otherwise leave an orphaned, unreadable book AND still report
        // success. The error is caught below and surfaced instead.
        // A resend (the first save's answer was lost) may already have some chapters: bring them in line instead of adding again.
        if (created.replayed) await syncResourceChapters(created.id, realChapters)
        else await createResourceChapters(created.id, realChapters)
        showToast(`Saved "${formData.title}" as a draft${realChapters.length ? ` with ${realChapters.length} chapter${realChapters.length === 1 ? '' : 's'}` : ''}. Readers will see it once an admin approves it.`)
      }
      setFormOpen(false)
      setEditing(null)
    } catch (err) {
      // Keep the modal OPEN on failure so the admin's typed chapters are not
      // lost from the form — they can fix the problem and save again rather
      // than retyping a whole book.
      showToast(err instanceof Error ? err.message : 'Could not save this resource — please try again.')
    }
  }

  if (loading) {
    return (
      <div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6" aria-label="Loading resources">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    )
  }

  if (error) {
    return <EmptyState icon={AlertTriangle} title="Couldn't load the book inventory" description={error} />
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <PageHeader className="mb-0" title="Book Inventory" subtitle="Kingdom Classification System — manage scrolls across all 8 KCS sections" />
        <ElegantButton variant="primary" onClick={openCreate} className="flex items-center gap-1.5 shrink-0">
          <PlusCircle size={15} /> Add Resource
        </ElegantButton>
      </div>

      {toast && <div className="mb-4 bg-green-50 dark:bg-success/10 border border-green-200 dark:border-success/30 text-green-800 dark:text-success px-4 py-3 rounded font-lato text-sm">{toast}</div>}

      <ResourcesStats data={data} />

      {drafts > 0 && statusFilter !== 'draft' && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-warning/30 dark:bg-warning/10 dark:text-warning">
          <span className="flex-1">
            {drafts} resource{drafts === 1 ? ' is' : 's are'} waiting for approval and hidden from readers.{!canApprove && ' An admin will review them.'}
          </span>
          <button onClick={() => setStatusFilter('draft')} className="rounded-md border border-current px-3 py-1 text-xs font-semibold">Show drafts</button>
        </div>
      )}

      {/* Books | Archive (the books' Trash) — like the users' list and its Trash tab. */}
      <div role="tablist" className="mb-4 flex gap-1 border-b border-w-300 dark:border-border">
        {([['books', `Books (${live.length})`], ['archive', `Archive (${archived.length})`]] as const).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px flex items-center gap-1.5 border-b-2 px-4 py-2 font-lato text-sm font-semibold transition-colors ${tab === key ? 'border-w-950 text-w-950 dark:border-primary dark:text-primary' : 'border-transparent text-w-600 hover:text-w-950 dark:text-muted-foreground'}`}
          >
            {key === 'archive' && <Archive size={15} />} {label}
          </button>
        ))}
      </div>
      {tab === 'archive' && (
        <p className="mb-3 font-lato text-sm text-w-700 dark:text-muted-foreground">
          Archived books are hidden from readers and nothing is erased. Restore puts a book back in the library{isAdmin ? '; Delete Permanently removes it for good (it cannot be restored).' : '. Only an admin can delete a book permanently.'}
        </p>
      )}

      <ResourcesTable
        data={tab === 'archive' ? archived : live}
        mode={tab}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        kindFilter={kindFilter}
        onStatusFilterChange={setStatusFilter}
        onTypeFilterChange={setTypeFilter}
        onKindFilterChange={setKindFilter}
        onEdit={openEdit}
        onArchive={handleArchive}
        onRestore={handleRestore}
        onDeletePermanently={isAdmin ? setDeleting : undefined}
        onToggleDownload={handleToggleDownload}
        canApprove={canApprove}
        onReview={setReviewing}
      />

      <DeleteResourceModal resource={deleting} busy={deleteBusy} onClose={() => setDeleting(null)} onConfirm={(r) => void handleDeletePermanently(r)} />

      <ReviewDraftModal
        resource={reviewing}
        collections={collections}
        onClose={() => setReviewing(null)}
        onDone={(msg) => { setReviewing(null); showToast(msg) }}
      />

      <ResourceFormModal open={formOpen} editing={editing} collections={collections} onClose={() => { setFormOpen(false); setEditing(null) }} onSave={handleSave} />
    </div>
  )
}
