'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, ScanSearch } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import { cn } from '@/lib/utils'
import type { SearchResponse } from '@/lib/search/query'
import type { SearchSourceType } from '@/lib/search/indexer'
import { SearchResultCard, SEARCH_TYPE_ORDER } from '@/components/search/search-result-card'

/**
 * Member library: what the search box found INSIDE the text — book pages,
 * Life Sciences books, news articles, courses and lessons (the site search,
 * GET /api/search). Results open on the member pages, and a book page opens
 * in the reader with the words highlighted. The parent passes the query once
 * the member stops typing, and remounts this per query (key), so the kind
 * filter and page start fresh.
 */
export function InsideTextResults({ query }: { query: string }) {
  const { t } = useLanguage()
  const fill = (key: string, vars: Record<string, string | number>) =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), t(key))
  const [type, setType] = useState<SearchSourceType | null>(null)
  const [page, setPage] = useState(1)
  // The answer is kept with the request it belongs to, so "loading" is simply "no answer for this request yet".
  const requestKey = `${query}|${type ?? ''}|${page}`
  const [answer, setAnswer] = useState<{ key: string; data: SearchResponse | null } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const sp = new URLSearchParams({ q: query, page: String(page) })
    if (type) sp.set('type', type)
    fetch(`/api/search?${sp.toString()}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((json) => setAnswer({ key: requestKey, data: json.code === 'success' ? json.data : null }))
      .catch((e) => { if ((e as Error).name !== 'AbortError') setAnswer({ key: requestKey, data: null }) })
    return () => controller.abort()
  }, [query, type, page, requestKey])

  const loading = answer?.key !== requestKey
  const data = loading ? null : answer?.data ?? null
  const allCount = data ? SEARCH_TYPE_ORDER.reduce((s, k) => s + data.counts[k], 0) : 0

  return (
    <section aria-labelledby="inside-text-title" className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <header className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#12304a] text-primary">
          <ScanSearch className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id="inside-text-title" className="text-base font-bold text-foreground">
            {t('m_library.inside_title')}
            {data && data.total > 0 && <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">{type ? data.total : allCount}</span>}
          </h2>
          <p className="text-sm text-muted-foreground">{fill('m_library.inside_hint', { q: query })}</p>
        </div>
      </header>

      {/* Kinds, with how many results each has */}
      {data && allCount > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <KindChip active={!type} label={t('search.all')} count={allCount} onClick={() => { setType(null); setPage(1) }} />
          {SEARCH_TYPE_ORDER.filter((k) => data.counts[k] > 0).map((k) => (
            <KindChip key={k} active={type === k} label={t(`search.type_${k}`)} count={data.counts[k]} onClick={() => { setType(k); setPage(1) }} />
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-3" role="status" aria-label={t('m_library.inside_loading')}>
          <p className="text-sm text-muted-foreground">{t('m_library.inside_loading')}</p>
          {[0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />)}
        </div>
      ) : !data ? (
        <p className="text-sm text-destructive">{t('m_library.inside_error')}</p>
      ) : data.total === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">{fill('m_library.inside_none', { q: query })}</p>
      ) : (
        <>
          <ol className="flex flex-col gap-3">
            {data.results.map((r) => <SearchResultCard key={`${r.sourceType}:${r.sourceId}`} result={r} query={data.query} portal="member" />)}
          </ol>
          {data.pages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-3">
              <button type="button" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)} className="inline-flex h-9 items-center gap-1 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted disabled:opacity-40">
                <ChevronLeft className="size-4" /> {t('search.prev')}
              </button>
              <span className="text-sm text-muted-foreground">{fill('search.page_of', { p: data.page, t: data.pages })}</span>
              <button type="button" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)} className="inline-flex h-9 items-center gap-1 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted disabled:opacity-40">
                {t('search.next')} <ChevronRight className="size-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function KindChip({ active, label, count, onClick }: { active: boolean; label: string; count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition',
        active
          ? 'border-[#12304a] bg-[#12304a] text-[#f6efe0] dark:border-primary dark:bg-primary dark:text-[#0b2136]'
          : 'border-border bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground',
      )}
    >
      {label}
      <span className={cn('rounded-full px-1.5 text-xs tabular-nums', active ? 'bg-white/20' : 'bg-muted')}>{count}</span>
    </button>
  )
}
