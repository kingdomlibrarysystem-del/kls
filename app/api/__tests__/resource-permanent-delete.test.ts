import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { NextRequest } from 'next/server'
import prisma from '@/prisma/client'
import { DELETE as deleteResource, PATCH as patchResource } from '../resources/[id]/route'

/**
 * Library book "Trash": Archive is restorable (PATCH status), Delete
 * Permanently (DELETE, admin only) cannot be undone and is refused while the
 * book has paid sales or an open borrow. Real integration tests against the
 * test database; every row is removed afterwards.
 */
const RUN = `${Date.now()}`
let session: { id: string; roleName: string } | null = null
vi.mock('next-auth', () => ({ getServerSession: vi.fn(async () => (session ? { user: session } : null)) }))

const ids = { member: '', book: '', paidBook: '', borrowedBook: '' }
const admin = { id: '000000000000000000000001', roleName: 'Admin' }
const staff = { id: '000000000000000000000002', roleName: 'Staff' }
const req = (method: string, body?: unknown) =>
  new NextRequest('http://localhost/api/resources/x', { method, headers: { 'Content-Type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const book = (title: string, status: 'AVAILABLE' | 'ARCHIVED') =>
  prisma.resource.create({
    data: {
      title: `Vitest Delete ${title} ${RUN}`, author: 'Test', publisher: 'Test', type: 'Book', format: 'Digital', language: 'EN',
      year: 2026, pages: 10, isbn: `vitest-del-${title}-${RUN}`, price: 1000, freePreviewChapterCount: 0, totalQty: 2, availableQty: 2,
      coverImages: [], bindingType: 'SOFT', mediaType: 'TEXT', description: '', tags: [], status,
    },
  }).then((r) => r.id)

const order = (resourceId: string, status: 'PAID' | 'PENDING', n: number) =>
  prisma.order.create({
    data: {
      userId: ids.member, buyerName: 'Vitest', buyerEmail: `${RUN}@vitest.local`, buyerPhone: '0780000000', resourceId,
      resourceTitle: 'Test', resourceFormat: 'TEXT', type: 'SALE', amountRwf: 1000, status,
      paypackRef: `${RUN}-pp-${n}`, stripeSessionId: `${RUN}-st-${n}`,
    },
  })

beforeAll(async () => {
  const role = await prisma.role.upsert({ where: { name: 'Member' }, update: {}, create: { name: 'Member', permissions: [] } })
  ids.member = (await prisma.user.create({ data: { name: 'Vitest Reader', email: `${RUN}@vitest.local`, roleId: role.id, status: 'ACTIVE' } })).id
  ids.book = await book('plain', 'ARCHIVED')
  ids.paidBook = await book('paid', 'ARCHIVED')
  ids.borrowedBook = await book('borrowed', 'AVAILABLE')
  // What belongs only to the plain book: a review, an unpaid order, a returned borrow, a chapter.
  await prisma.review.create({ data: { userId: ids.member, resourceId: ids.book, rating: 5 } })
  await order(ids.book, 'PENDING', 1)
  await prisma.borrow.create({ data: { userId: ids.member, memberName: 'Vitest', memberEmail: `${RUN}@vitest.local`, resourceId: ids.book, borrowDate: new Date(), dueDate: new Date(), status: 'RETURNED' } })
  await prisma.chapter.create({ data: { resourceId: ids.book, title: 'One', body: 'Text', order: 1 } })
  await order(ids.paidBook, 'PAID', 2)
  await prisma.borrow.create({ data: { userId: ids.member, memberName: 'Vitest', memberEmail: `${RUN}@vitest.local`, resourceId: ids.borrowedBook, borrowDate: new Date(), dueDate: new Date(Date.now() + 86400000), status: 'ACTIVE' } })
}, 60_000)

afterAll(async () => {
  const books = [ids.book, ids.paidBook, ids.borrowedBook]
  await prisma.order.deleteMany({ where: { resourceId: { in: books } } })
  await prisma.borrow.deleteMany({ where: { resourceId: { in: books } } })
  await prisma.review.deleteMany({ where: { resourceId: { in: books } } })
  await prisma.chapter.deleteMany({ where: { resourceId: { in: books } } })
  await prisma.resource.deleteMany({ where: { id: { in: books } } })
  await prisma.user.deleteMany({ where: { id: ids.member } })
}, 60_000)

describe('book Archive (Trash) and permanent delete', () => {
  it('an archived book can be restored', async () => {
    session = admin
    const res = await patchResource(req('PATCH', { status: 'available' }), ctx(ids.paidBook))
    expect(res.status).toBe(200)
    expect((await prisma.resource.findUniqueOrThrow({ where: { id: ids.paidBook } })).status).toBe('AVAILABLE')
    await patchResource(req('PATCH', { status: 'archived' }), ctx(ids.paidBook))
  }, 60_000)

  it('only an admin can delete permanently', async () => {
    session = staff
    expect((await deleteResource(req('DELETE'), ctx(ids.book))).status).toBe(403)
    expect(await prisma.resource.count({ where: { id: ids.book } })).toBe(1)
  }, 60_000)

  it('is refused while the book has paid sales or an open borrow', async () => {
    session = admin
    const paid = await deleteResource(req('DELETE'), ctx(ids.paidBook))
    expect(paid.status).toBe(409)
    expect((await paid.json()).message).toMatch(/paid order/)
    const borrowed = await deleteResource(req('DELETE'), ctx(ids.borrowedBook))
    expect(borrowed.status).toBe(409)
    expect(await prisma.resource.count({ where: { id: { in: [ids.paidBook, ids.borrowedBook] } } })).toBe(2)
  }, 60_000)

  it('removes the book and what belongs only to it — and it cannot be restored', async () => {
    session = admin
    const res = await deleteResource(req('DELETE'), ctx(ids.book))
    expect(res.status).toBe(200)
    expect(await prisma.resource.count({ where: { id: ids.book } })).toBe(0)
    expect(await prisma.review.count({ where: { resourceId: ids.book } })).toBe(0)
    expect(await prisma.order.count({ where: { resourceId: ids.book } })).toBe(0)
    expect(await prisma.borrow.count({ where: { resourceId: ids.book } })).toBe(0)
    expect(await prisma.chapter.count({ where: { resourceId: ids.book } })).toBe(0)
    // Gone for good: restoring it is impossible.
    expect((await patchResource(req('PATCH', { status: 'available' }), ctx(ids.book))).status).toBe(404)
  }, 60_000)
})
