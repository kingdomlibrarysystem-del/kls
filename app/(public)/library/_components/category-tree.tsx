'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Layers } from 'lucide-react'
import { getChildCategories, getRootCategories, type Category } from '@/lib/kcs-taxonomy'

/**
 * Browse by category, like a country → province → district filter: the 8 KCS
 * pillars in order (Foundation → Revelation), each opening onto its books in
 * Bible order (Genesis, Exodus, …), and so on for any level below. Every line
 * shows how many items it holds, everything under it included. Books with
 * nothing in them yet are left out so the list stays short.
 */
export function CategoryTree({
  categories,
  countFor,
  total,
  selected,
  onSelect,
}: {
  /** The loaded taxonomy (passed so the tree redraws when it arrives) */
  categories: Category[]
  /** Items in a category and everything below it */
  countFor: (categoryId: string) => number
  /** Everything shown when no category is picked */
  total: number
  /** Selected category id, or null for everything */
  selected: string | null
  onSelect: (categoryId: string | null) => void
}) {
  // The path to the selected category stays open
  const openPath = useMemo(() => {
    const ids = new Set<string>()
    let cur = selected ? categories.find((c) => c.id === selected) : undefined
    while (cur) {
      ids.add(cur.id)
      cur = cur.parentId ? categories.find((c) => c.id === cur!.parentId) : undefined
    }
    return ids
  }, [selected, categories])
  const [open, setOpen] = useState<Set<string>>(new Set())
  const isOpen = (id: string) => open.has(id) || openPath.has(id)
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const node = (c: Category, depth: number, index?: number) => {
    const children = getChildCategories(c.id).filter((k) => countFor(k.id) > 0)
    const count = countFor(c.id)
    const active = selected === c.id
    const expanded = isOpen(c.id)
    return (
      <li key={c.id}>
        <div className="flex items-center" style={{ paddingLeft: depth * 14 }}>
          {children.length > 0 ? (
            <button
              type="button"
              onClick={() => toggle(c.id)}
              aria-label={expanded ? `Close ${c.name.en}` : `Open ${c.name.en}`}
              aria-expanded={expanded}
              className="flex h-8 w-6 shrink-0 items-center justify-center text-w-600 hover:text-w-950"
            >
              {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </button>
          ) : (
            <span className="w-6 shrink-0" />
          )}
          <button
            type="button"
            onClick={() => {
              onSelect(active ? null : c.id)
              if (!active && children.length) setOpen((prev) => new Set(prev).add(c.id))
            }}
            aria-pressed={active}
            className={`flex min-h-8 flex-1 items-center justify-between gap-2 rounded px-2 py-1 text-left font-lato text-sm transition ${
              active ? 'bg-[#12304a] font-semibold text-[#f6efe0] dark:bg-primary dark:text-[#0b2136]' : 'text-w-950 hover:bg-w-100'
            }`}
          >
            <span className="min-w-0">
              {index !== undefined && <span className={active ? 'opacity-80' : 'text-w-600'}>{index}. </span>}
              {c.name.en}
              {depth === 0 && c.range && <span className={`block text-xs font-normal ${active ? 'opacity-80' : 'text-w-600'}`}>{c.range}</span>}
            </span>
            <span className={`shrink-0 text-xs ${active ? 'opacity-90' : 'text-w-600'}`}>{count}</span>
          </button>
        </div>
        {expanded && children.length > 0 && <ul className="m-0 list-none p-0">{children.map((k) => node(k, depth + 1))}</ul>}
      </li>
    )
  }

  return (
    <nav aria-label="Browse by category" className="py-1 lg:border-r lg:border-w-300 lg:pr-4 dark:lg:border-border">
      <p className="mb-2 flex items-center gap-2 px-1 font-lato text-sm font-bold text-w-950">
        <Layers size={16} /> Browse by category
      </p>
      <ul className="m-0 list-none p-0">
        <li>
          <button
            type="button"
            onClick={() => onSelect(null)}
            aria-pressed={selected === null}
            className={`mb-1 flex min-h-8 w-full items-center justify-between rounded px-2 py-1 font-lato text-sm transition ${
              selected === null ? 'bg-[#12304a] font-semibold text-[#f6efe0] dark:bg-primary dark:text-[#0b2136]' : 'text-w-950 hover:bg-w-100'
            }`}
          >
            <span>All categories</span>
            <span className="text-xs">{total}</span>
          </button>
        </li>
        {getRootCategories().map((r, i) => node(r, 0, i + 1))}
      </ul>
    </nav>
  )
}
