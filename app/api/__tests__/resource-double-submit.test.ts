import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { NextRequest } from 'next/server'
import prisma from '@/prisma/client'
import { POST as createResource } from '../resources/route'

/**
 * A double click (or a slow network re-sending the form) must not create the
 * same book twice; a different edition (audio of a text book) still can.
 * TEST database only.
 */
const RUN = `vitest-dup-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
let session: { id: string; roleName: string } | null = null
const ids = { admin: '', pillar: '', category: '' }

vi.mock('next-auth', () => ({ getServerSession: vi.fn(async () => (session ? { user: session } : null)) }))
const post = (body: unknown, key?: string) =>
  createResource(new NextRequest('http://localhost/api/resources', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(key && { 'Idempotency-Key': key }) }, body: JSON.stringify(body) }))
const book = (extra: Record<string, unknown> = {}) => ({
  title: `Vitest Double ${RUN}`, author: 'Vitest Author', categoryId: ids.category, mediaType: 'DOCUMENT',
  documentUrl: 'https://res.cloudinary.com/demo/raw/upload/sample.pdf', totalQty: 1, ...extra,
})

beforeAll(async () => {
  const admin = await prisma.role.upsert({ where: { name: 'Admin' }, update: {}, create: { name: 'Admin', permissions: [] } })
  ids.admin = (await prisma.user.create({ data: { name: 'Vitest Admin', email: `${RUN}@vitest.local`, roleId: admin.id, status: 'ACTIVE' } })).id
  session = { id: ids.admin, roleName: 'Admin' }
  ids.pillar = (await prisma.category.create({ data: { slug: `${RUN}-p`, nameEn: `Vitest Pillar ${RUN}`, nameFr: 'P', nameRw: 'P' } })).id
  ids.category = (await prisma.category.create({ data: { slug: `${RUN}-s`, nameEn: 'Vitest Scroll', nameFr: 'S', nameRw: 'S', parentId: ids.pillar, status: 'AVAILABLE' } })).id
}, 60_000)

afterAll(async () => {
  await prisma.resource.deleteMany({ where: { createdById: ids.admin } })
  await prisma.notification.deleteMany({ where: { recipientId: ids.admin } })
  // The child section first: its parent cannot be deleted while it still points at it.
  await prisma.category.deleteMany({ where: { id: ids.category } })
  await prisma.category.deleteMany({ where: { id: ids.pillar } })
  await prisma.user.deleteMany({ where: { id: ids.admin } })
}, 60_000)

describe('adding a book', () => {
  it('the same book sent twice right away is saved once (the resend gets the existing book)', async () => {
    const first = await post(book())
    expect(first.status).toBe(201)
    const again = await post(book())
    expect(again.status).toBe(200)
    const json = await again.json()
    expect(json.replayed).toBe(true)
    expect(json.data.id).toBe((await first.json()).data.id)
    expect(await prisma.resource.count({ where: { createdById: ids.admin } })).toBe(1)
  }, 60_000)

  it('a form resent with the same key — even long after — returns the book it already made', async () => {
    const key = `${RUN}-form-1`
    const keyed = { title: `Vitest Keyed ${RUN}` }
    expect((await post(book(keyed), key)).status).toBe(201)
    // Pretend the first answer was lost and the resend comes 10 minutes later.
    await prisma.resource.updateMany({ where: { submissionKey: key }, data: { createdAt: new Date(Date.now() - 10 * 60_000) } })
    const again = await post(book(keyed), key)
    expect(again.status).toBe(200)
    expect((await again.json()).replayed).toBe(true)
    expect(await prisma.resource.count({ where: { submissionKey: key } })).toBe(1)
    // A new form (a new key) with the same title is a real new submission.
    expect((await post(book(keyed), `${RUN}-form-2`)).status).toBe(201)
  }, 60_000)

  it('another edition of the same book (audio) can still be added', async () => {
    const audio = await post(book({ mediaType: 'AUDIO', documentUrl: undefined, audioUrl: 'https://res.cloudinary.com/demo/video/upload/a.mp3' }))
    expect(audio.status).toBe(201)
  }, 60_000)
})
