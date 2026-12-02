import { NextRequest, NextResponse } from 'next/server'
import { withErrorHandling } from '@/lib/api-error-handler'
import { searchSite, SEARCH_TYPES } from '@/lib/search/query'
import type { SearchSourceType } from '@/lib/search/indexer'

/**
 * GET /api/search?q=…&type=BOOK&page=2 — the site search (lib/search/query.ts)
 * for pages that search while the reader types (the member library). Public,
 * like /search: it only returns published content, and paid lessons come
 * back without their text.
 */
export const GET = withErrorHandling('/api/search', 'GET', async (request: NextRequest) => {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q') ?? ''
  const type = searchParams.get('type')
  const data = await searchSite(q, {
    type: SEARCH_TYPES.includes(type as SearchSourceType) ? (type as SearchSourceType) : null,
    page: Number(searchParams.get('page')) || 1,
  })
  return NextResponse.json({ data, message: 'Search results', code: 'success', status: 200 })
})
