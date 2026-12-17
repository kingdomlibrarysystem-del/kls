import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import prisma from '@/prisma/client'
import { canDownloadResource, downloadRefusal } from '@/lib/data/resource-download'

/**
 * Who may download a library item: the admin's per-item switch decides for
 * readers (staff always can). Test database only; rows removed afterwards.
 */
const RUN = `${Date.now()}`
const ids = { buyer: '', reader: '', paid: '' }

beforeAll(async () => {
  const role = await prisma.role.upsert({ where: { name: 'Member' }, update: {}, create: { name: 'Member', permissions: [] } })
  ids.buyer = (await prisma.user.create({ data: { name: 'Vitest Buyer', email: `${RUN}-b@vitest.local`, roleId: role.id, status: 'ACTIVE' } })).id
  ids.reader = (await prisma.user.create({ data: { name: 'Vitest Reader', email: `${RUN}-r@vitest.local`, roleId: role.id, status: 'ACTIVE' } })).id
  ids.paid = (await prisma.resource.create({
    data: {
      title: `Vitest Download ${RUN}`, author: 'Test', publisher: 'Test', type: 'Book', format: 'Digital', language: 'EN', year: 2026,
      pages: 1, isbn: `vitest-dl-${RUN}`, price: 1000, freePreviewChapterCount: 0, totalQty: 1, availableQty: 1, coverImages: [],
      bindingType: 'SOFT', mediaType: 'TEXT', description: '', tags: [], status: 'AVAILABLE',
    },
  })).id
  await prisma.order.create({
    data: {
      userId: ids.buyer, buyerName: 'Vitest', buyerEmail: `${RUN}-b@vitest.local`, buyerPhone: '0780000000', resourceId: ids.paid,
      resourceTitle: 'Test', resourceFormat: 'TEXT', type: 'SALE', amountRwf: 1000, status: 'PAID', paypackRef: `${RUN}-pp`, stripeSessionId: `${RUN}-st`,
    },
  })
}, 60_000)

afterAll(async () => {
  await prisma.order.deleteMany({ where: { resourceId: ids.paid } })
  await prisma.resource.deleteMany({ where: { id: ids.paid } })
  await prisma.user.deleteMany({ where: { id: { in: [ids.buyer, ids.reader] } } })
}, 60_000)

describe('downloading a library item', () => {
  const paid = (allowDownload: boolean | null) => ({ id: ids.paid, price: 1000, allowDownload })
  const free = (allowDownload: boolean | null) => ({ id: 'free-item', price: 0, allowDownload })

  it('switched off (or never set): no reader can download, even a buyer — staff still can', async () => {
    expect(await canDownloadResource({ resource: paid(false), userId: ids.buyer, isStaff: false })).toBe(false)
    expect(await canDownloadResource({ resource: paid(null), userId: ids.buyer, isStaff: false })).toBe(false)
    expect(await canDownloadResource({ resource: free(false), userId: ids.reader, isStaff: false })).toBe(false)
    expect(await canDownloadResource({ resource: paid(false), userId: null, isStaff: true })).toBe(true)
    expect(downloadRefusal(paid(false), true).message).toMatch(/not available/)
  }, 60_000)

  it('switched on: a free item for any signed-in reader, a paid item only for buyers', async () => {
    expect(await canDownloadResource({ resource: free(true), userId: ids.reader, isStaff: false })).toBe(true)
    expect(await canDownloadResource({ resource: free(true), userId: null, isStaff: false })).toBe(false)
    expect(await canDownloadResource({ resource: paid(true), userId: ids.buyer, isStaff: false })).toBe(true)
    expect(await canDownloadResource({ resource: paid(true), userId: ids.reader, isStaff: false })).toBe(false)
    expect(downloadRefusal(paid(true), true).message).toMatch(/Buy/)
    expect(downloadRefusal(free(true), false).status).toBe(401)
  }, 60_000)
})
