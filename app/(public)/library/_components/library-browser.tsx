'use client'

import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search, BookOpen, X, AlertTriangle, FileText, Headphones, PlayCircle, LibraryBig, ChevronRight, Layers } from 'lucide-react'
import { UniversalButton } from '@/components/ui/universal-button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { useResources } from '@/app/dashboard/library/_components/use-resources'
import { resourceKind, type ResourceKind } from '@/app/dashboard/library/_components/resources-data'
import { useMediaTypes } from '@/lib/client/use-media-types'
import { getCategoryById, getDescendantIds } from '@/lib/kcs-taxonomy'
import { useCategories } from '@/lib/kcs-taxonomy/use-categories'
import { BookCard } from './book-card'
import { CategoryTree } from './category-tree'

/**
 * Public book browse grid — search + category + media-type filter over the
 * shared resources store. Seeds its initial search text from `?q=`, so the
 * header's global search bar (which just navigates to `/library?q=...`)
 * actually produces filtered results on arrival, not just a page reload.
 */
export function LibraryBrowser() {
  const { data: books, loading, error } = useResources()
  // Format filter options are the admin-managed media types, not a fixed list. `format` holds a type's code.
  const { mediaTypes } = useMediaTypes()
  const formats = [{ code: 'All', name: 'All' }, ...mediaTypes.map((m) => ({ code: m.code, name: m.name }))]
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''
  const [search, setSearch] = useState(initialQuery)
  const { data: taxonomy } = useCategories()
  // The category being browsed (and everything below it); ?category= takes a slug or an id
  const initialCategory = searchParams.get('category')
  const [categoryId, setCategoryId] = useState<string | null>(initialCategory)
  const selectedCategory = useMemo(
    () => (categoryId ? taxonomy.find((c) => c.id === categoryId || c.slug === categoryId) ?? null : null),
    [categoryId, taxonomy],
  )
  const [format, setFormat] = useState('All')
  // Documents / Audio / Video — what the item is to read, listen to or watch.
  const [kind, setKind] = useState<ResourceKind | 'all'>('all')
  const [showFilters, setShowFilters] = useState(!!initialQuery)

  // Everything matching the search and media filters; the category tree counts within these
  const pool = useMemo(
    () =>
      books.filter((b) => {
        const q = search.toLowerCase()
        return (
          b.status !== 'archived' &&
          (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) &&
          (format === 'All' || b.mediaType === format) &&
          (kind === 'all' || resourceKind(b) === kind)
        )
      }),
    [books, search, format, kind],
  )

  const countFor = useCallback(
    (id: string) => {
      const ids = getDescendantIds(id)
      ids.add(id)
      return pool.filter((b) => ids.has(b.categoryId)).length
    },
    // taxonomy: recount once the categories arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pool, taxonomy],
  )

  const filtered = useMemo(() => {
    if (!selectedCategory) return pool
    const ids = getDescendantIds(selectedCategory.id)
    ids.add(selectedCategory.id)
    return pool.filter((b) => ids.has(b.categoryId))
  }, [pool, selectedCategory])

  // All › Foundation › Genesis
  const trail = useMemo(() => {
    const path = []
    let cur = selectedCategory ?? undefined
    while (cur) {
      path.unshift(cur)
      cur = cur.parentId ? getCategoryById(cur.parentId) : undefined
    }
    return path
  }, [selectedCategory])

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8" aria-label="Loading books">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[34rem] w-full rounded-lg" />)}
      </div>
    )
  }

  if (error) {
    return <EmptyState icon={AlertTriangle} title="Couldn't load the library" description={error} />
  }

  return (
    <>
      <div className="bg-transparent mb-8">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-w-700" />
          <input
            type="text"
            placeholder="Search by title or author..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); if (e.target.value.length > 0) setShowFilters(true) }}
            onFocus={() => setShowFilters(true)}
            aria-label="Search by title or author"
            className="w-full pl-9 pr-4 py-3 font-lato text-sm border border-w-500 bg-form-bg rounded focus:border-w-600 focus:outline-none"
          />
        </div>
        {/* Documents / Audio / Video, always visible. */}
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by media">
          {([
            ['all', 'All', LibraryBig],
            ['document', 'Documents', FileText],
            ['audio', 'Audio', Headphones],
            ['video', 'Video', PlayCircle],
          ] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setKind(key)}
              aria-pressed={kind === key}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-4 font-lato text-sm font-semibold transition ${kind === key ? 'border-[#12304a] bg-[#12304a] text-[#f6efe0] dark:border-primary dark:bg-primary dark:text-[#0b2136]' : 'border-w-400 bg-form-bg text-w-700 hover:border-w-600 hover:text-w-950'}`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
        {showFilters && (
          <div className="flex flex-col sm:flex-row gap-3 mt-3">
            <div className="relative flex-1">
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                aria-label="Filter by media type"
                className="w-full px-4 py-2.5 font-lato text-sm border border-w-500 bg-form-bg rounded focus:border-w-600 focus:outline-none appearance-none pr-8"
              >
                <option value="All">Media Type</option>
                {formats.filter((f) => f.code !== 'All').map((f) => <option key={f.code} value={f.code}>{f.name}</option>)}
              </select>
              {format !== 'All' && (
                <button onClick={() => setFormat('All')} aria-label="Clear media type filter" className="absolute right-2 top-1/2 -translate-y-1/2 text-w-600 hover:text-w-950 transition-colors">
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Category tree: beside the books on large screens, folded away on phones */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <details className="lg:hidden rounded-lg border border-w-300 bg-form-bg">
            <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 font-lato text-sm font-semibold text-w-950">
              <Layers size={16} /> {selectedCategory ? selectedCategory.name.en : 'Browse by category'}
            </summary>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              <CategoryTree categories={taxonomy} countFor={countFor} total={pool.length} selected={selectedCategory?.id ?? null} onSelect={setCategoryId} />
            </div>
          </details>
          <div className="hidden max-h-[calc(100vh-8rem)] overflow-y-auto lg:block">
            <CategoryTree categories={taxonomy} countFor={countFor} total={pool.length} selected={selectedCategory?.id ?? null} onSelect={setCategoryId} />
          </div>
        </aside>

        <section aria-label="Books" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-1 font-lato text-sm text-w-700">
            <button type="button" onClick={() => setCategoryId(null)} className="hover:text-w-950 hover:underline">
              All categories
            </button>
            {trail.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1">
                <ChevronRight size={14} />
                <button type="button" onClick={() => setCategoryId(c.id)} className="font-semibold text-w-950 hover:underline">
                  {c.name.en}
                </button>
              </span>
            ))}
            <span className="ml-auto text-xs">{filtered.length} {filtered.length === 1 ? 'item' : 'items'}</span>
          </div>
          {selectedCategory?.description && <p className="mb-6 font-lato text-sm text-w-700">{selectedCategory.description}</p>}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
          {filtered.map((book) => <BookCard key={book.id} book={book} />)}
        </div>
      ) : (
        <div className="text-center py-16">
          <BookOpen size={40} className="mx-auto text-w-400 mb-4" />
          <p className="font-lato text-w-700 mb-4">No resources match your search.</p>
          <UniversalButton variant="secondary" onClick={() => { setSearch(''); setCategoryId(null); setFormat('All'); setKind('all') }}>
            Clear Filters
          </UniversalButton>
        </div>
      )}
        </section>
      </div>
    </>
  )
}
