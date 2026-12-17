import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { roleNameToUserRole } from '@/lib/roles'
import prisma from '@/prisma/client'
import { withErrorHandling, ApiError } from '@/lib/api-error-handler'
import { canDownloadResource, downloadRefusal } from '@/lib/data/resource-download'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * Downloading the file follows the admin's per-item switch (allowDownload)
 * and lib/data/resource-download.ts: staff always; readers only when the
 * admin allowed it AND they have the full item (free → signed in; paid → a
 * PAID SALE order — a rental or borrow gives reading, never a copy).
 * Proxied server-side (not a redirect to documentUrl) so the rule is
 * enforced, not just hidden by the UI.
 */
export const GET = withErrorHandling('/api/resources/[id]/download', 'GET', async (_request: NextRequest, { params }: RouteParams) => {
  const { id } = await params
  const resource = await prisma.resource.findUnique({
    where: { id },
    select: { id: true, title: true, documentUrl: true, price: true, allowDownload: true },
  })
  if (!resource) throw new ApiError('Resource not found', 404)
  if (!resource.documentUrl) throw new ApiError('This resource has no uploaded document', 404)

  const session = await getServerSession(authOptions)
  const userId = session?.user?.id
  const role = roleNameToUserRole(session?.user?.roleName ?? '')
  const isStaff = role === 'admin' || role === 'manager' || role === 'staff'

  if (!(await canDownloadResource({ resource, userId, isStaff }))) {
    const refusal = downloadRefusal(resource, !!userId)
    throw new ApiError(refusal.message, refusal.status)
  }

  const sourceRes = await fetch(resource.documentUrl)
  if (!sourceRes.ok) throw new ApiError('Could not load this document', 502)
  const bytes = await sourceRes.arrayBuffer()

  const fileName = `${resource.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pdf`
  return new NextResponse(bytes, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName}"`,
    },
  })
})
