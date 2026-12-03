'use client'

import { useEffect, useSyncExternalStore } from 'react'
import type { WisdomReactions } from '@/lib/data/daily-wisdom-reactions'

/**
 * Today's likes and comments on a Daily Wisdom, kept once per page for
 * everyone who shows them (the hero card's front summary, its back, the
 * header pop-up). They are fetched as soon as any of them appears, so turning
 * the card over shows them at once instead of loading; a like or comment made
 * in one place updates the others.
 */
const EMPTY: WisdomReactions = { likes: 0, liked: false, comments: [] }

const store = new Map<string, WisdomReactions>()
const loading = new Set<string>()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const keyOf = (verseId: string, dateKey: string) => `${verseId}|${dateKey}`

function load(verseId: string, dateKey: string) {
  const key = keyOf(verseId, dateKey)
  if (store.has(key) || loading.has(key)) return
  loading.add(key)
  fetch(`/api/daily-wisdom/reactions?verseId=${verseId}&date=${dateKey}`)
    .then((r) => r.json())
    .then((j) => { if (j?.code === 'success') { store.set(key, j.data); emit() } })
    .catch(() => {})
    .finally(() => loading.delete(key))
}

/** Replace the stored reactions (after a like / comment / delete, or optimistically before the server answers). */
export function setWisdomReactions(verseId: string, dateKey: string, next: WisdomReactions | ((current: WisdomReactions) => WisdomReactions)) {
  const key = keyOf(verseId, dateKey)
  store.set(key, typeof next === 'function' ? next(store.get(key) ?? EMPTY) : next)
  emit()
}

/** The reactions for this wisdom and day (empty until they arrive; `ready` once loaded). */
export function useWisdomReactions(verseId: string | null | undefined, dateKey: string): { data: WisdomReactions; ready: boolean } {
  const key = verseId ? keyOf(verseId, dateKey) : ''
  const value = useSyncExternalStore(
    (onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange) } },
    () => (key ? store.get(key) : undefined),
    () => undefined,
  )
  useEffect(() => { if (verseId) load(verseId, dateKey) }, [verseId, dateKey])
  return { data: value ?? EMPTY, ready: value !== undefined }
}
