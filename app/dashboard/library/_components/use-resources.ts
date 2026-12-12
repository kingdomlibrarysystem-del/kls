'use client'

import { useEffect, useState } from 'react'
import type { Resource } from './resources-data'

/**
 * Real, fetch()-backed resources store — replaces the previous
 * `useSyncExternalStore` in-memory mock. Establishes this migration's
 * first async-store pattern (see PROGRESS.md's Phase 2 entry for the
 * full rationale): a synchronous mock could return data on first
 * render; a real API call cannot, so every consumer of `useResources()`
 * must now handle a real `loading`/`error` phase instead of assuming
 * data is already there. Components render their existing Skeleton/
 * EmptyState UI (already used everywhere in this app for the old
 * *simulated* loading delay) gated by this hook's real `loading`/`error`
 * flags instead of a fake `setTimeout`.
 *
 * Kept as one shared module-level cache (not per-component state) so
 * every consumer sees the same list without re-fetching independently,
 * and so a create/update/delete anywhere refreshes every consumer via
 * the same `refetch()` call.
 */
let cache: Resource[] = []
let hasFetched = false
/** The request currently in flight, shared by every caller — two components mounting together (or a refetch racing a mount) used to send /api/resources?pageSize=1000 twice. */
let inflight: Promise<void> | null = null
const listeners = new Set<() => void>()

function notify() {
  listeners.forEach((l) => l())
}

function fetchResources(): Promise<void> {
  if (inflight) return inflight
  inflight = (async () => {
    // includeDrafts is honoured for staff only (the API ignores it for everyone else); useResources filters drafts back out unless asked.
    const res = await fetch('/api/resources?pageSize=1000&includeDrafts=1')
    if (!res.ok) throw new Error(`Failed to fetch resources (${res.status})`)
    const json = await res.json()
    if (json.code !== 'success') throw new Error(json.message ?? 'Failed to fetch resources')
    cache = json.data
    hasFetched = true
    notify()
  })().finally(() => { inflight = null })
  return inflight
}

const pick = (list: Resource[], includeDrafts: boolean) => (includeDrafts ? list : list.filter((r) => r.status !== 'draft'))

/**
 * Live-subscribes to the shared resources store, fetching once on first mount.
 * Drafts (not yet approved) are left out unless `includeDrafts` — only the
 * admin inventory passes it — so a staff member browsing the public or
 * member library sees exactly what readers see.
 */
export function useResources(opts: { includeDrafts?: boolean } = {}) {
  const includeDrafts = !!opts.includeDrafts
  const [data, setData] = useState<Resource[]>(() => pick(cache, includeDrafts))
  const [loading, setLoading] = useState(!hasFetched)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const listener = () => setData(pick(cache, includeDrafts))
    listeners.add(listener)

    // Settles in a callback (not synchronously in the effect), and also re-reads the cache in case another
    // consumer's fetch finished between this render and the effect.
    ;(hasFetched ? Promise.resolve() : fetchResources())
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load resources'))
      .finally(() => { setData(pick(cache, includeDrafts)); setLoading(false) })

    return () => { listeners.delete(listener) }
  }, [includeDrafts])

  return { data, loading, error }
}

/** Fetches a single resource by ID without auth — safe for public detail pages. */
export function usePublicResource(id: string) {
  const [data, setData] = useState<Resource | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/resources/${id}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.code === 'success') setData(json.data)
      })
      .catch(() => setError('Failed to load resource'))
      .finally(() => setLoading(false))
  }, [id])

  return { data, loading, error }
}

/** Re-fetches the shared resources store — call after any create/update/delete so every consumer sees the change. */
export async function refetchResources(): Promise<void> {
  await fetchResources()
}

/** `isbn` (internal record key) and `status` are never sent by the client — every new resource is saved as a DRAFT with a server-made key; KLP codes are assigned on approval. `chapterCount` is likewise server-derived (counted from real Chapter rows), never client-supplied. */
/**
 * `submissionKey`: one random key per "Add Resource" form. Sending the same form again (e.g. after a
 * weak network lost the first answer) returns the book already created — `replayed: true` — instead
 * of making a duplicate.
 */
export async function addResource(resource: Omit<Resource, 'id' | 'isbn' | 'avgRating' | 'reviewCount' | 'chapterCount' | 'views' | 'status'>, submissionKey?: string): Promise<Resource & { replayed?: boolean }> {
  const res = await fetch('/api/resources', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(submissionKey && { 'Idempotency-Key': submissionKey }) },
    body: JSON.stringify(resource),
  })
  const json = await res.json()
  if (!res.ok || json.code !== 'success') throw new Error(json.message ?? 'Failed to create resource')
  await refetchResources()
  return { ...json.data, replayed: !!json.replayed }
}

export async function updateResource(id: string, updates: Partial<Omit<Resource, 'id'>>): Promise<Resource> {
  const res = await fetch(`/api/resources/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  const json = await res.json()
  if (!res.ok || json.code !== 'success') throw new Error(json.message ?? 'Failed to update resource')
  await refetchResources()
  return json.data
}

/** Approve (publish, assigning KLP codes) or send back a draft. Needs Admin or the library:approve permission. */
export async function reviewResource(id: string, body: { action: 'approve'; klpCollection?: string } | { action: 'reject'; note: string }): Promise<{ resource: Resource; message: string }> {
  const res = await fetch(`/api/resources/${id}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.code !== 'success') throw new Error(json.message ?? 'Could not save the review')
  await refetchResources()
  return { resource: json.data, message: json.message }
}

/** Archive = the book's Trash: hidden from readers, nothing erased, restorable. */
export async function archiveResource(id: string): Promise<Resource> {
  return updateResource(id, { status: 'archived' })
}

/** Takes a book out of the Archive: back to Available (or Out of Stock when no copy is left). */
export async function restoreResource(r: Pick<Resource, 'id' | 'availableQty'>): Promise<Resource> {
  return updateResource(r.id, { status: r.availableQty > 0 ? 'available' : 'out_of_stock' })
}

/** Deletes the book for good (admin only; cannot be undone — refused while it has paid sales or an open borrow). */
export async function deleteResourcePermanently(id: string): Promise<string> {
  const res = await fetch(`/api/resources/${id}`, { method: 'DELETE' })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.code !== 'success') throw new Error(json.message ?? 'Could not delete this resource')
  await refetchResources()
  return json.message
}

/**
 * Finds canonical library resources filed under a given KCS scroll/category
 * id — e.g. the "genesis" scroll category matches the Genesis Resource
 * record (`categoryId` equal to that category's real id). Used by both the
 * admin KCS Map detail pages and the member Kingdom Library detail pages so
 * "related resources" is one real relationship, not two separately-
 * implemented lookups. Archived scrolls with no matching Resource correctly
 * return an empty array — no fabrication.
 */
export function findResourcesForScroll(categoryId: string, resources: Resource[]): Resource[] {
  return resources.filter((r) => r.categoryId === categoryId && r.status !== 'archived')
}
