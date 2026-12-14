import { describe, expect, it } from 'vitest'
import { inReadingOrder } from '../kcs-taxonomy/canonical-order'
import type { Category } from '../kcs-taxonomy/types'

const cat = (name: string, parentId: string | null = 'p'): Category => ({
  id: name,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
  name: { en: name, fr: name, rw: name },
  parentId,
  createdAt: '2026-01-01',
})

const names = (list: Category[]) => list.map((c) => c.name.en)

describe('KCS reading order', () => {
  it('puts the 8 pillars from Foundation to Revelation', () => {
    const roots = ['Revelation', 'Gospels', 'Foundation', 'Epistles', 'Wisdom', 'Acts', 'History', 'Prophetic'].map((n) => cat(n, null))
    expect(names(inReadingOrder(roots))).toEqual(['Foundation', 'History', 'Wisdom', 'Prophetic', 'Gospels', 'Acts', 'Epistles', 'Revelation'])
  })

  it('puts the books in Bible order, whatever order they were added in', () => {
    const books = ['Deuteronomy', 'Genesis', 'Numbers', 'Exodus', 'Leviticus'].map((n) => cat(n))
    expect(names(inReadingOrder(books))).toEqual(['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'])
  })

  it('understands the usual ways of writing a book name', () => {
    const books = ['2 Samuel', 'First Samuel', 'Song of Solomon', 'Psalm', 'II Kings', 'I Kings'].map((n) => cat(n))
    expect(names(inReadingOrder(books))).toEqual(['First Samuel', '2 Samuel', 'I Kings', 'II Kings', 'Psalm', 'Song of Solomon'])
  })

  it('keeps categories that are not Bible books after the books, A to Z', () => {
    const list = ['Leadership', 'John', 'Apologetics', 'Matthew'].map((n) => cat(n))
    expect(names(inReadingOrder(list))).toEqual(['Matthew', 'John', 'Apologetics', 'Leadership'])
  })
})
