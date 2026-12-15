'use client'

import { useCallback, useMemo, useState } from 'react'
import Link from 'next/link'
import { BookOpen, Eye, ArrowRight, ChevronRight, FileText, Headphones, Layers, PlayCircle } from 'lucide-react'
import { RemoteImage } from '@/components/ui/remote-image'
import { useLanguage } from '@/contexts/language-context'
import type { TrendingBook } from '@/lib/data/home'
import { useResources } from '@/app/dashboard/library/_components/use-resources'
import { resourceKind } from '@/app/dashboard/library/_components/resources-data'
import { getCategoryById, getDescendantIds } from '@/lib/kcs-taxonomy'
import { useCategories } from '@/lib/kcs-taxonomy/use-categories'
import { CategoryTree } from '@/app/(public)/library/_components/category-tree'

/**
 * Landing-page books section: "Trending" with the same browsing as the
 * library page — Documents / Audio / Video chips and, beside the books, the
 * "Browse by category" tree (pillars → books of the Bible, with counts) and a
 * breadcrumb. It first shows the server's trending list (getTrendingBooks),
 * so the page paints at once; when the library list has loaded in the browser
 * the tree appears and a category shows its most viewed items (up to
 * MAX_SHOWN), with a link to all of them on /library?category=….
 * Opening a book is counted as a view by the book page (RecordResourceView).
 */
type KindFilter = 'all' | 'document' | 'audio' | 'video'

/** Books shown in the section; the rest are one click away in the library. */
const MAX_SHOWN = 8

interface CardBook {
  id: string
  title: string
  cover: string | null
  views: number
}

export function TrendingBooks({ books: trending }: { books: TrendingBook[] }) {
  const { t } = useLanguage()
  const [kind, setKind] = useState<KindFilter>('all')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  // The library list (same store as /library); until it arrives the server's trending list is shown.
  const { data: resources, loading } = useResources()
  const { data: taxonomy } = useCategories()
  const ready = !loading && resources.length > 0

  const pool = useMemo(
    () => resources.filter((r) => r.status !== 'archived' && (kind === 'all' || resourceKind(r) === kind)),
    [resources, kind],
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
  const selected = categoryId ? getCategoryById(categoryId) ?? null : null
  const inCategory = useMemo(() => {
    if (!selected) return pool
    const ids = getDescendantIds(selected.id)
    ids.add(selected.id)
    return pool.filter((b) => ids.has(b.categoryId))
  }, [pool, selected])
  const trail = useMemo(() => {
    const path = []
    let cur = selected ?? undefined
    while (cur) {
      path.unshift(cur)
      cur = cur.parentId ? getCategoryById(cur.parentId) : undefined
    }
    return path
  }, [selected])

  // What the grid shows: the browsed books (most viewed first), or the server's trending list while loading.
  const books: CardBook[] = ready
    ? [...inCategory].sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).slice(0, MAX_SHOWN).map((r) => ({ id: r.id, title: r.title, cover: r.coverImages[0] ?? null, views: r.views ?? 0 }))
    : trending.filter((b) => kind === 'all' || b.kind === kind)
  const total = ready ? inCategory.length : books.length
  const libraryHref = selected ? `/library?category=${encodeURIComponent(selected.slug || selected.id)}` : '/library'

  if (trending.length === 0 && !ready) return null

  const kinds = ([
    ['all', t('media_filter.all'), BookOpen],
    ['document', t('media_filter.documents'), FileText],
    ['audio', t('media_filter.audio'), Headphones],
    ['video', t('media_filter.video'), PlayCircle],
  ] as const)

  return (
    <section className="bg-white px-4 py-12 dark:bg-[#0a0d1a]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <span className="font-lato text-xs font-semibold uppercase tracking-widest text-w-600 dark:text-amber-500/70">
              {t('trending.handpicked')}
            </span>
            <h2 className="mt-1 font-cinzel text-2xl font-bold text-w-950 md:text-3xl dark:text-gray-100">
              {t('trending.title')}
            </h2>
          </div>
          <Link
            href="/library"
            className="hidden shrink-0 items-center gap-1.5 border-b border-w-600 pb-0.5 font-lato text-sm font-semibold text-w-700 transition hover:border-w-950 hover:text-w-950 sm:inline-flex dark:border-gray-600 dark:text-gray-400 dark:hover:border-gray-100 dark:hover:text-gray-100"
          >
            {t('common.explore_more')} <ArrowRight size={14} />
          </Link>
        </div>

        {/* Documents / Audio / Video */}
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label={t('media_filter.label')}>
          {kinds.map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setKind(key)}
              aria-pressed={kind === key}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-4 font-lato text-sm font-semibold transition ${kind === key ? 'border-[#12304a] bg-[#12304a] text-[#f6efe0] dark:border-primary dark:bg-primary dark:text-[#0b2136]' : 'border-w-300 bg-white text-w-700 hover:border-w-600 hover:text-w-950 dark:border-gray-700 dark:bg-transparent dark:text-gray-300'}`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        <div className={ready ? 'grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]' : ''}>
          {/* Browse by category: beside the books on large screens, folded away on phones (same tree as /library). */}
          {ready && (
            <aside className="lg:self-start">
              <details className="rounded-lg border border-w-300 bg-form-bg lg:hidden">
                <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 font-lato text-sm font-semibold text-w-950">
                  <Layers size={16} /> {selected ? selected.name.en : 'Browse by category'}
                </summary>
                <div className="max-h-[60vh] overflow-y-auto p-2">
                  <CategoryTree categories={taxonomy} countFor={countFor} total={pool.length} selected={selected?.id ?? null} onSelect={setCategoryId} />
                </div>
              </details>
              <div className="hidden max-h-[640px] overflow-y-auto lg:block">
                <CategoryTree categories={taxonomy} countFor={countFor} total={pool.length} selected={selected?.id ?? null} onSelect={setCategoryId} />
              </div>
            </aside>
          )}

          <div className="min-w-0">
            {ready && (
              <div className="mb-4 flex flex-wrap items-center gap-1 font-lato text-sm text-w-700 dark:text-gray-400">
                <button type="button" onClick={() => setCategoryId(null)} className="hover:text-w-950 hover:underline">All categories</button>
                {trail.map((c) => (
                  <span key={c.id} className="inline-flex items-center gap-1">
                    <ChevronRight size={14} />
                    <button type="button" onClick={() => setCategoryId(c.id)} className="font-semibold text-w-950 hover:underline dark:text-gray-100">{c.name.en}</button>
                  </span>
                ))}
                <span className="ml-auto text-xs">{total} {total === 1 ? 'item' : 'items'}</span>
              </div>
            )}

            {books.length === 0 ? (
              <p className="rounded-lg border border-dashed border-w-300 px-4 py-10 text-center font-lato text-sm text-w-700">No books here yet.</p>
            ) : (
              <ul className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 ${ready ? 'md:grid-cols-4' : 'md:grid-cols-5'}`}>
                {books.map((book, i) => <BookTile key={book.id} book={book} eager={i < 5} viewsLabel={(n) => `${n.toLocaleString()} ${n === 1 ? t('common.view_singular') : t('common.views')}`} />)}
              </ul>
            )}

            {ready && total > books.length && (
              <div className="mt-8 flex justify-center">
                <Link href={libraryHref} className="inline-flex items-center gap-1.5 rounded-full border border-[#12304a] px-5 py-2 font-lato text-sm font-semibold text-[#12304a] transition hover:bg-[#12304a] hover:text-[#f6efe0] dark:border-primary dark:text-primary">
                  See all {total} in the library <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 flex justify-center sm:hidden">
          <Link
            href="/library"
            className="inline-flex items-center gap-1.5 border-b border-w-600 pb-0.5 font-lato text-sm font-semibold text-w-700 dark:border-gray-600 dark:text-gray-400"
          >
            {t('common.explore_more')} <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  )
}

/** Cover, then the title and the number of viewers side by side. */
function BookTile({ book, eager, viewsLabel }: { book: CardBook; eager: boolean; viewsLabel: (n: number) => string }) {
  return (
    <li className="group flex min-w-0 flex-col">
      <Link
        href={`/library/${book.id}`}
        aria-label={book.title}
        className="relative block aspect-[2/3] w-full overflow-hidden rounded-lg bg-muted shadow-md ring-1 ring-black/5 transition-shadow group-hover:shadow-lg dark:ring-white/10"
      >
        {book.cover ? (
          <RemoteImage
            src={book.cover}
            alt={book.title}
            fill
            sizes="(max-width: 768px) 46vw, (max-width: 1280px) 19vw, 240px"
            className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
            loading={eager ? 'eager' : 'lazy'}
            fallback={<CoverFallback />}
          />
        ) : (
          <CoverFallback />
        )}
      </Link>
      <div className="mt-3 flex items-center justify-center gap-3 px-2">
        <h3 className="min-w-0 truncate font-lato text-sm font-semibold leading-5 text-w-950 dark:text-gray-100" title={book.title}>
          {book.title}
        </h3>
        <p className="flex shrink-0 items-center gap-1 font-lato text-xs text-w-700 dark:text-gray-400">
          <Eye size={13} className="text-w-600 dark:text-amber-500/70" />
          <span suppressHydrationWarning>{viewsLabel(book.views)}</span>
        </p>
      </div>
    </li>
  )
}

function CoverFallback() {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground">
      <BookOpen size={28} />
      <span className="font-lato text-[10px] font-semibold uppercase tracking-widest">Kingdom Library</span>
    </div>
  )
}
