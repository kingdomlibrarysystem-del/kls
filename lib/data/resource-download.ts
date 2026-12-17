import prisma from '@/prisma/client'

/**
 * Who may download a library item's file (book PDF, audio or video) — one rule
 * for the reader's Download button (GET /api/resources/[id]/entitlement →
 * canDownload) and the download itself (GET /api/resources/[id]/download):
 *  - staff (admin / manager / staff) always can;
 *  - otherwise the admin must have allowed downloads for this item
 *    (`allowDownload`; unset = not allowed), and the reader must be signed in
 *    and have the full item: free → any signed-in member; paid → a PAID SALE
 *    order (borrowing or a rental gives reading, not a copy).
 */
export async function canDownloadResource(opts: {
  resource: { id: string; price: number; allowDownload?: boolean | null }
  userId?: string | null
  isStaff: boolean
}): Promise<boolean> {
  const { resource, userId, isStaff } = opts
  if (isStaff) return true
  if (!resource.allowDownload || !userId) return false
  if (resource.price <= 0) return true
  const paidSale = await prisma.order.findFirst({ where: { userId, resourceId: resource.id, status: 'PAID', type: 'SALE' }, select: { id: true } })
  return !!paidSale
}

/** Why a reader may not download (for the 401/403 answer). */
export function downloadRefusal(resource: { price: number; allowDownload?: boolean | null }, signedIn: boolean): { status: 401 | 403; message: string } {
  if (!resource.allowDownload) return { status: 403, message: 'Downloading is not available for this item.' }
  if (!signedIn) return { status: 401, message: 'You must be signed in to download this.' }
  return { status: 403, message: resource.price > 0 ? 'Buy this resource to download it.' : 'You cannot download this item.' }
}
