'use client'

import Link from 'next/link'
import { ChevronLeft, ChevronRight, Search, SearchX } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import { cn } from '@/lib/utils'
import type { SearchResponse } from '@/lib/search/query'
import type { SearchSourceType } from '@/lib/search/indexer'
import { SearchResultCard, SEARCH_TYPE_ORDER as TYPE_ORDER } from '@/components/search/search-result-card'

interface Props {
  query: string
  type: SearchSourceType | null
  data: SearchResponse | null
}

/** /search?q=… — the search box, filters per kind (with counts), results with the words highlighted, and paging. */
export function SearchResultsView({ query, type, data }: Props) {
  const { t } = useLanguage()
  const fill = (key: string, vars: Record<string, string | number>) =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), t(key))
  const href = (params: { type?: SearchSourceType | null; page?: number }) => {
    const sp = new URLSearchParams({ q: query })
    if (params.type) sp.set('type', params.type)
    if (params.page && params.page > 1) sp.set('page', String(params.page))
    return `/search?${sp.toString()}`
  }
  const allCount = data ? TYPE_ORDER.reduce((s, k) => s + data.counts[k], 0) : 0

  return (
    <div className="min-h-screen bg-background">
      {/* Search header */}
      <section className="bg-gradient-to-br from-[#1a3d5c] via-[#12304a] to-[#0b2136] px-4 pb-10 pt-12 text-[#f6efe0] sm:px-6">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-cinzel text-3xl font-bold sm:text-4xl">{t('search.title')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#f6efe0]/75 sm:text-base">{t('search.subtitle')}</p>
          <form action="/search" method="get" role="search" className="mt-6 flex gap-2">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{t('search.placeholder')}</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#12304a]/60" />
              <input
                name="q"
                defaultValue={query}
                placeholder={t('search.placeholder')}
                autoFocus={!query}
                maxLength={200}
                className="h-12 w-full rounded-full border-0 bg-white pl-12 pr-4 text-base text-[#12304a] shadow-lg outline-none ring-primary/60 placeholder:text-[#12304a]/45 focus:ring-2"
              />
            </label>
            {type && <input type="hidden" name="type" value={type} />}
            <button type="submit" className="h-12 shrink-0 rounded-full bg-primary px-6 text-sm font-bold text-[#0b2136] shadow-lg transition hover:bg-primary/90">
              {t('search.button')}
            </button>
          </form>
          <p className="mt-3 text-xs text-[#f6efe0]/60">{t('search.tip_phrase')}</p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {!data ? (
          <EmptyBox icon={<Search className="size-8" />} title={t('search.start_title')} text={t('search.start_hint')} />
        ) : (
          <>
            {/* Filters per kind, with how many results each has */}
            <nav aria-label={t('search.title')} className="mb-5 flex flex-wrap gap-2">
              <Chip href={href({})} active={!type} label={t('search.all')} count={allCount} />
              {TYPE_ORDER.filter((k) => data.counts[k] > 0 || type === k).map((k) => (
                <Chip key={k} href={href({ type: k })} active={type === k} label={t(`search.type_${k}`)} count={data.counts[k]} />
              ))}
            </nav>

            {data.total === 0 ? (
              <EmptyBox icon={<SearchX className="size-8" />} title={fill('search.no_results', { q: data.query })} text={t('search.no_results_hint')} />
            ) : (
              <>
                <p className="mb-4 text-sm text-muted-foreground">
                  {data.total === 1 ? fill('search.one_result_for', { q: data.query }) : fill('search.results_for', { n: data.total, q: data.query })}
                </p>
                <ol className="flex flex-col gap-4">
                  {data.results.map((r) => <SearchResultCard key={`${r.sourceType}:${r.sourceId}`} result={r} query={data.query} />)}
                </ol>

                {data.pages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-3">
                    {data.page > 1 ? (
                      <Link href={href({ type, page: data.page - 1 })} className="inline-flex h-9 items-center gap-1 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted"><ChevronLeft className="size-4" /> {t('search.prev')}</Link>
                    ) : <span />}
                    <span className="text-sm text-muted-foreground">{fill('search.page_of', { p: data.page, t: data.pages })}</span>
                    {data.page < data.pages ? (
                      <Link href={href({ type, page: data.page + 1 })} className="inline-flex h-9 items-center gap-1 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted">{t('search.next')} <ChevronRight className="size-4" /></Link>
                    ) : <span />}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Chip({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition',
        active
          ? 'border-[#12304a] bg-[#12304a] text-[#f6efe0] dark:border-primary dark:bg-primary dark:text-[#0b2136]'
          : 'border-border bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground',
      )}
    >
      {label}
      <span className={cn('rounded-full px-1.5 text-xs tabular-nums', active ? 'bg-white/20' : 'bg-muted')}>{count}</span>
    </Link>
  )
}

function EmptyBox({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
      <span className="text-muted-foreground">{icon}</span>
      <p className="font-semibold text-foreground">{title}</p>
      <p className="max-w-md text-sm text-muted-foreground">{text}</p>
    </div>
  )
}
