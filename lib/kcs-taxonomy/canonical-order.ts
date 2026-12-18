import type { Category } from './types'

/**
 * The order readers expect: the 8 KCS pillars from Foundation to Revelation,
 * and inside each the books as the Bible orders them (Genesis, Exodus, …).
 * Categories the library adds that aren't Bible books come after, A → Z.
 * Names are matched loosely ("1 Samuel", "I Samuel", "First Samuel"), so the
 * order holds however an admin typed them.
 */

// Each pillar with the words its name may use (the library calls the Gospels "The Good News Section" and the
// Epistles "The Explanation Section"): Foundation, History, Wisdom, Prophetic, Good News, Acts, Explanation, Revelation.
const PILLARS = [
  ['foundation'],
  ['history'],
  ['wisdom'],
  ['prophetic', 'prophet'],
  ['good news', 'gospel'],
  ['acts'],
  ['explanation', 'epistle', 'letters'],
  ['revelation'],
]

const BOOKS = [
  'genesis', 'exodus', 'leviticus', 'numbers', 'deuteronomy',
  'joshua', 'judges', 'ruth', '1samuel', '2samuel', '1kings', '2kings', '1chronicles', '2chronicles', 'ezra', 'nehemiah', 'esther',
  'job', 'psalms', 'proverbs', 'ecclesiastes', 'songofsongs',
  'isaiah', 'jeremiah', 'lamentations', 'ezekiel', 'daniel', 'hosea', 'joel', 'amos', 'obadiah', 'jonah', 'micah', 'nahum',
  'habakkuk', 'zephaniah', 'haggai', 'zechariah', 'malachi',
  'matthew', 'mark', 'luke', 'john',
  'acts',
  'romans', '1corinthians', '2corinthians', 'galatians', 'ephesians', 'philippians', 'colossians', '1thessalonians',
  '2thessalonians', '1timothy', '2timothy', 'titus', 'philemon', 'hebrews', 'james', '1peter', '2peter', '1john', '2john',
  '3john', 'jude',
  'revelation',
]

/** "First Samuel", "I Samuel", "1 Sam." → "1samuel"; "Song of Solomon" → "songofsongs" */
const bookKey = (name: string) => {
  let s = name.toLowerCase().trim()
  s = s.replace(/^(first|1st|i)\s+/, '1 ').replace(/^(second|2nd|ii)\s+/, '2 ').replace(/^(third|3rd|iii)\s+/, '3 ')
  s = s.replace(/[^a-z0-9]/g, '')
  if (s === 'songofsolomon' || s === 'canticles' || s === 'songofsong') return 'songofsongs'
  if (s === 'psalm') return 'psalms'
  if (s === 'actsoftheapostles') return 'acts'
  if (s === 'revelations' || s === 'revelationofjohn') return 'revelation'
  return s
}

/** Position of a category: pillars by their place 1–8, books by their place in the Bible; Infinity when neither */
const rank = (c: Category) => {
  const name = c.name.en || c.slug
  if (c.parentId === null) {
    const n = name.toLowerCase()
    const i = PILLARS.findIndex((words) => words.some((w) => n.includes(w)))
    return i === -1 ? Infinity : i
  }
  const i = BOOKS.indexOf(bookKey(name))
  return i === -1 ? Infinity : i
}

/** Sort comparator for sibling categories (same parent) */
export function compareCategories(a: Category, b: Category): number {
  const ra = rank(a)
  const rb = rank(b)
  if (ra !== rb) return ra - rb
  return (a.name.en || a.slug).localeCompare(b.name.en || b.slug)
}

/** The categories in reading order (a copy; the input is left as it is) */
export function inReadingOrder(list: Category[]): Category[] {
  return [...list].sort(compareCategories)
}
