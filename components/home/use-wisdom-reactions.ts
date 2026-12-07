'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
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

/**
 * Like / comment / delete on a Daily Wisdom, writing to the shared store, so
 * the card's front, its back and the header pop-up all show the result.
 * `post` resolves true when the comment was saved (so the box can be cleared).
 */
export function useWisdomActions(verseId: string | null | undefined, dateKey: string) {
  const [busy, setBusy] = useState<'like' | 'comment' | string | null>(null)
  const [error, setError] = useState('')

  const send = async (key: string, url: string, init: RequestInit) => {
    if (!verseId) return false
    setBusy(key)
    setError('')
    try {
      const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...init })
      const json = await res.json()
      if (!res.ok || json.code !== 'success') throw new Error(json.message ?? 'Something went wrong')
      setWisdomReactions(verseId, dateKey, json.data)
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      return false
    } finally {
      setBusy(null)
    }
  }

  const like = () => {
    if (!verseId) return
    // Show the change at once; the server's answer then confirms the real count.
    setWisdomReactions(verseId, dateKey, (d) => ({ ...d, liked: !d.liked, likes: d.likes + (d.liked ? -1 : 1) }))
    void send('like', '/api/daily-wisdom/reactions/like', { method: 'POST', body: JSON.stringify({ verseId, date: dateKey }) })
  }
  const post = async (text: string) => {
    if (!text.trim()) return false
    return send('comment', '/api/daily-wisdom/reactions/comments', { method: 'POST', body: JSON.stringify({ verseId, date: dateKey, text }) })
  }
  const remove = (id: string) => send(id, `/api/daily-wisdom/reactions/comments/${id}`, { method: 'DELETE' })

  return { like, post, remove, busy, error }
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
