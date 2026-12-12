import prisma from '@/prisma/client'

/**
 * Permanent deletion of a library book (Resource) — the second step after
 * Archive, which is the book's Trash (hidden from readers, restorable).
 * Permanent deletion cannot be undone, so it is refused while the book still
 * matters to someone:
 *  - it has PAID orders (sales records must be kept — leave it archived), or
 *  - a copy is still out or requested (a PENDING / ACTIVE / OVERDUE borrow).
 * Otherwise the book and what belongs only to it are removed: reviews, cart
 * items, reservations, finished borrow records, unpaid orders, highlights,
 * notes and favourites (views, chapters and reading progress go with the book
 * by cascade). Donations and the publisher's Publication keep existing and only
 * lose the link to the book.
 */
export class ResourceDeletionError extends Error {
  constructor(message: string, public status = 409) {
    super(message)
  }
}

export async function deleteResourcePermanently(id: string): Promise<{ title: string }> {
  const book = await prisma.resource.findUnique({ where: { id }, select: { title: true } })
  if (!book) throw new ResourceDeletionError('Resource not found', 404)

  const [paidOrders, openBorrows] = await Promise.all([
    prisma.order.count({ where: { resourceId: id, status: 'PAID' } }),
    prisma.borrow.count({ where: { resourceId: id, status: { in: ['PENDING', 'ACTIVE', 'OVERDUE'] } } }),
  ])
  if (paidOrders > 0) {
    throw new ResourceDeletionError(`"${book.title}" has ${paidOrders} paid order${paidOrders === 1 ? '' : 's'}. Sales records must be kept — leave it archived instead.`)
  }
  if (openBorrows > 0) {
    throw new ResourceDeletionError(`"${book.title}" has ${openBorrows} borrow${openBorrows === 1 ? '' : 's'} still open (requested or out). Finish ${openBorrows === 1 ? 'it' : 'them'} first, or leave the book archived.`)
  }

  await prisma.$transaction([
    prisma.review.deleteMany({ where: { resourceId: id } }),
    prisma.cartItem.deleteMany({ where: { resourceId: id } }),
    prisma.reservation.deleteMany({ where: { resourceId: id } }),
    prisma.borrow.deleteMany({ where: { resourceId: id } }),
    prisma.order.deleteMany({ where: { resourceId: id, status: { not: 'PAID' } } }),
    prisma.highlight.deleteMany({ where: { resourceId: id } }),
    prisma.note.deleteMany({ where: { resourceId: id } }),
    prisma.favorite.deleteMany({ where: { itemId: id } }),
    prisma.donation.updateMany({ where: { resourceId: id }, data: { resourceId: null } }),
    prisma.publication.updateMany({ where: { resourceId: id }, data: { resourceId: null } }),
    prisma.resource.delete({ where: { id } }),
  ])
  return { title: book.title }
}
