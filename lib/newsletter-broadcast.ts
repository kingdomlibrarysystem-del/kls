import prisma from '@/prisma/client'
import { sendMail, appBaseUrl } from '@/lib/mailer'
import { escapeHtml } from '@/lib/email-templates'
import { toPlainText } from '@/lib/search/text'

export type BroadcastEvent =
  | { type: 'new_resource';  title: string; author: string; id: string; description?: string; cover?: string | null }
  | { type: 'new_course';    title: string; category: string; id: string }
  | { type: 'new_lesson';    title: string; courseTitle: string; courseId: string }
  | { type: 'article_published'; title: string; summary: string; category: string; id: string }

/** Longest book summary in the email; the rest is on the book's page. */
const SUMMARY_MAX = 420

/** A short plain-text summary (the book's description without formatting), cut at a word. */
function shortSummary(description: string | undefined): string {
  const text = toPlainText(description).replace(/\s+/g, ' ').trim()
  if (text.length <= SUMMARY_MAX) return text
  const cut = text.slice(0, SUMMARY_MAX)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), SUMMARY_MAX - 40)).replace(/[,;:.\s]+$/, '')}…`
}

const BUTTON = 'display:inline-block;background:#12304a;color:#ffffff;padding:11px 22px;border-radius:999px;text-decoration:none;font-weight:bold;font-size:14px'

/** Shared frame: Kingdom Library header in navy and gold, then the content. */
function frame(heading: string, body: string): string {
  return `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e8e1d0;border-radius:12px;overflow:hidden">
      <div style="background:#12304a;padding:18px 24px">
        <p style="margin:0;color:#d4a843;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase">Kingdom Library</p>
        <h2 style="margin:4px 0 0;color:#f6efe0;font-size:20px">${heading}</h2>
      </div>
      <div style="padding:24px">${body}</div>
    </div>`
}

export function buildEmail(event: BroadcastEvent, base: string): { subject: string; html: string } {
  switch (event.type) {
    case 'new_resource': {
      const url = `${base}/library/${event.id}`
      const summary = shortSummary(event.description)
      // Cover on the left, details on the right (a table, so every email app lays it out the same).
      const cover = event.cover
        ? `<td width="140" valign="top" style="padding-right:20px"><a href="${url}"><img src="${escapeHtml(event.cover)}" alt="${escapeHtml(event.title)}" width="140" style="display:block;width:140px;max-width:140px;height:auto;border-radius:6px;border:1px solid #e8e1d0"></a></td>`
        : ''
      return {
        subject: `New Book Added: ${event.title}`,
        html: frame('New Book in the Library', `
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
            ${cover}
            <td valign="top">
              <h3 style="margin:0;color:#12304a;font-size:18px;line-height:1.3">${escapeHtml(event.title)}</h3>
              <p style="margin:4px 0 0;color:#6b7280;font-size:14px">by ${escapeHtml(event.author)}</p>
              ${summary ? `<p style="margin:14px 0 0;color:#374151;font-size:14px;line-height:1.6">${escapeHtml(summary)}</p>` : ''}
              <p style="margin:20px 0 0"><a href="${url}" style="${BUTTON}">Read the book</a></p>
            </td>
          </tr></table>`),
      }
    }
    case 'new_course':
      return {
        subject: `New Course: ${event.title}`,
        html: frame('New Course Available', `
          <h3 style="margin:0;color:#12304a;font-size:18px">${escapeHtml(event.title)}</h3>
          <p style="margin:4px 0 0;color:#6b7280;font-size:14px">Category: ${escapeHtml(event.category)}</p>
          <p style="margin:20px 0 0"><a href="${base}/courses/${event.id}" style="${BUTTON}">View Course</a></p>`),
      }
    case 'new_lesson':
      return {
        subject: `New Lesson: ${event.title}`,
        html: frame('New Lesson Added', `
          <h3 style="margin:0;color:#12304a;font-size:18px">${escapeHtml(event.title)}</h3>
          <p style="margin:4px 0 0;color:#6b7280;font-size:14px">In course: ${escapeHtml(event.courseTitle)}</p>
          <p style="margin:20px 0 0"><a href="${base}/courses/${event.courseId}" style="${BUTTON}">Go to Course</a></p>`),
      }
    case 'article_published':
      return {
        subject: `New Article: ${event.title}`,
        html: frame('New Article Published', `
          <h3 style="margin:0;color:#12304a;font-size:18px">${escapeHtml(event.title)}</h3>
          <p style="margin:10px 0 0;color:#374151;font-size:14px;line-height:1.6">${escapeHtml(event.summary)}</p>
          <p style="margin:8px 0 0;color:#6b7280;font-size:12px">Category: ${escapeHtml(event.category)}</p>
          <p style="margin:20px 0 0"><a href="${base}/news/${event.id}" style="${BUTTON}">Read Article</a></p>`),
      }
  }
}

/**
 * Sends a broadcast email to all active NewsletterSubscribers.
 * Fire-and-forget — never throws, never blocks the caller's real action.
 */
export async function broadcastToSubscribers(event: BroadcastEvent): Promise<void> {
  try {
    const subscribers = await prisma.newsletterSubscriber.findMany({
      where: { active: true },
      select: { email: true },
    })
    if (subscribers.length === 0) return

    const base = appBaseUrl()
    const { subject, html } = buildEmail(event, base)

    // Send in batches of 10 to avoid overwhelming the SMTP connection
    for (let i = 0; i < subscribers.length; i += 10) {
      const batch = subscribers.slice(i, i + 10)
      await Promise.allSettled(batch.map((s) => sendMail(s.email, subject, html)))
    }
  } catch (error) {
    console.error('[broadcastToSubscribers] failed:', error)
  }
}
