'use client'

import Link from 'next/link'
import { BookOpen, FileText, GraduationCap, Leaf, Lock, Newspaper } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import type { SearchResult } from '@/lib/search/query'
import type { SearchSourceType } from '@/lib/search/indexer'
import type { SnippetPart } from '@/lib/search/text'

export const SEARCH_TYPE_ORDER: SearchSourceType[] = ['BOOK', 'LIFE_SCIENCE', 'NEWS', 'COURSE', 'LESSON']
export const SEARCH_TYPE_ICON: Record<SearchSourceType, typeof BookOpen> = {
  BOOK: BookOpen,
  LIFE_SCIENCE: Leaf,
  NEWS: Newspaper,
  COURSE: GraduationCap,
  LESSON: FileText,
}

/**
 * Where a result opens. The index stores the public addresses; inside the
 * member portal the same things open on the member pages, so the member keeps
 * the portal's menu. Reader links (already member pages) carry the search
 * (?q=) so the book opens with the words highlighted.
 */
export function searchResultHref(url: string, query: string, portal: 'public' | 'member'): string {
  let href = url
  if (portal === 'member') {
    href = url
      .replace(/^\/library\/(?=[^/?]+$)/, '/member/library/resource/')
      .replace(/^\/news\//, '/member/news/')
      .replace(/^\/life-sciences\/books\//, '/member/life-sciences/books/')
      .replace(/^\/courses\//, '/member/courses/')
  }
  if (!href.startsWith('/member/library/read/')) return href
  return `${href}${href.includes('?') ? '&' : '?'}q=${encodeURIComponent(query)}`
}

/** One search result: kind, how many places, title, author/course, and up to three snippets with the words highlighted. */
export function SearchResultCard({ result: r, query, portal = 'public' }: { result: SearchResult; query: string; portal?: 'public' | 'member' }) {
  const { t } = useLanguage()
  const fill = (key: string, vars: Record<string, string | number>) =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), t(key))
  const Icon = SEARCH_TYPE_ICON[r.sourceType]
  return (
    <li className="rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-primary/50 hover:shadow-md">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#12304a]/10 px-2.5 py-0.5 font-semibold text-[#12304a] dark:bg-primary/15 dark:text-primary">
          <Icon className="size-3.5" /> {t(`search.type_${r.sourceType}`)}
        </span>
        <span className="text-muted-foreground">{r.matchCount === 1 ? t('search.one_place') : fill('search.places', { n: r.matchCount })}</span>
      </div>
      <Link href={searchResultHref(r.url, query, portal)} className="font-cinzel text-lg font-bold leading-snug text-[#12304a] hover:underline dark:text-[#f6efe0]">
        {r.title}
      </Link>
      {r.subtitle && (
        <p className="text-sm text-muted-foreground">{r.sourceType === 'LESSON' ? fill('search.in_lesson', { course: r.subtitle }) : r.subtitle}</p>
      )}

      <ul className="mt-3 flex flex-col gap-2">
        {r.matches.map((m, i) => (
          <li key={i}>
            <Link href={searchResultHref(m.url, query, portal)} className="group block rounded-xl border border-border/70 bg-muted/30 px-4 py-3 transition hover:border-primary/50 hover:bg-muted/60">
              {(m.page || m.section) && (
                <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#a07830] dark:text-primary">
                  {m.page ? fill('search.page_n', { n: m.page }) : m.section}
                </span>
              )}
              {m.snippet ? (
                <SearchSnippet parts={m.snippet} />
              ) : (
                <span className="flex items-center gap-2 text-sm text-muted-foreground"><Lock className="size-3.5" /> {t('search.locked')}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </li>
  )
}

export function SearchSnippet({ parts }: { parts: SnippetPart[] }) {
  return (
    <span className="block text-sm leading-relaxed text-foreground/85">
      {parts.map((p, i) =>
        p.hit ? <mark key={i} className="rounded bg-primary/30 px-0.5 font-semibold text-foreground">{p.text}</mark> : <span key={i}>{p.text}</span>,
      )}
    </span>
  )
}
