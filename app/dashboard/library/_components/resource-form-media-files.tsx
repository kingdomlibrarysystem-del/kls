'use client'

import dynamic from 'next/dynamic'
import { Controller, useFieldArray, type Control, type UseFormSetValue, type UseFormWatch } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import { FieldLabel } from '@/components/ui/field-label'
import { CloudinaryUploadField, type UploadKind } from '@/components/ui/cloudinary-upload-field'
import { MarkdownEditor } from '@/components/ui/markdown-editor'
import { FormInput } from '@/components/ui/form-input'
import type { MediaCapabilities } from '@/lib/media-types-shared'
import type { ResourceFormData } from './resource-form-schema'

// react-pdf's Document/Page ultimately need pdfjs-dist's browser build
// (DOMMatrix, etc.), which doesn't exist in Node — /dashboard/library is
// a statically-prerendered page, so a plain import here would run this
// module at build time and throw "DOMMatrix is not defined" (confirmed:
// this exact error broke the production build before this fix). The
// member-facing PdfReaderView avoids this because its route is
// server-rendered on demand, not statically prerendered.
const PdfPreview = dynamic(() => import('@/components/ui/pdf-preview').then((m) => m.PdfPreview), { ssr: false })

interface ResourceFormMediaFilesProps {
  control: Control<ResourceFormData>
  setValue: UseFormSetValue<ResourceFormData>
  watch: UseFormWatch<ResourceFormData>
  /** What the selected (admin-managed) media type contains — decides which authoring/upload fields show. */
  capabilities: MediaCapabilities
  /** Only true for a brand-new resource — editing an existing one manages chapters through the real chapter-authoring flow, not this one-shot "first chapter" field. */
  isCreating: boolean
}

interface MediaFieldProps {
  control: Control<ResourceFormData>
  id: string
  kind: UploadKind
  urlName: 'documentUrl' | 'audioUrl' | 'videoUrl'
  nameName: 'documentName' | 'audioName' | 'videoName'
  accept: string
  label: string
  onUploaded?: (result: { url: string; fileName: string; pages?: number }) => void
}

function MediaField({ control, id, kind, urlName, nameName, accept, label, onUploaded }: MediaFieldProps) {
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Controller
        name={urlName}
        control={control}
        render={({ field: urlField }) => (
          <Controller
            name={nameName}
            control={control}
            render={({ field: nameField }) => (
              <CloudinaryUploadField
                id={id}
                kind={kind}
                accept={accept}
                label={label}
                value={urlField.value ?? ''}
                fileName={nameField.value}
                onUploaded={(result) => {
                  urlField.onChange(result.url)
                  nameField.onChange(result.fileName)
                  onUploaded?.(result)
                }}
                onClear={() => { urlField.onChange(''); nameField.onChange('') }}
              />
            )}
          />
        )}
      />
    </div>
  )
}

/**
 * Document/audio/video/markdown fields for a Resource — only the fields
 * the selected media type allows are shown (its `allows*` flags, set by
 * an admin at /dashboard/library/media-types — never a hardcoded check
 * on the type's code). A chapter-based resource is
 * authored directly as real markdown (a whole book at once: the
 * `chapters` list becomes one real ordered Chapter row per entry via
 * POST /api/chapters after the Resource itself — see
 * resource-form-modal.tsx's onSubmit / library-view.tsx's handleSave)
 * rather than uploading a PDF, since a pure-text book's real readable
 * content lives in Chapter rows, not a document file. Types that allow
 * a document keep the PDF picker (which also auto-fills Pages from the
 * file's real extracted page count).
 */
export function ResourceFormMediaFiles({ control, setValue, watch, capabilities, isCreating }: ResourceFormMediaFilesProps) {
  const { allowsChapters: showMarkdown, allowsDocument: showDocument, allowsAudio: showAudio, allowsVideo: showVideo } = capabilities
  const documentUrl = watch('documentUrl')
  const { fields, append, remove } = useFieldArray({ control, name: 'chapters' })

  return (
    <>
      {showMarkdown && (
        <div>
<FieldLabel htmlFor="chapters">{isCreating ? 'Chapters — one per book section' : 'Chapters'}</FieldLabel>
          {fields.length === 0 ? (
            <p className="font-lato text-xs text-w-600 bg-form-bg dark:bg-white/5 border border-dashed border-w-300 rounded px-3 py-4 mb-2">
              No chapters yet. Add a book one chapter at a time — each chapter gets its own title and rich markdown content (images, headings, blocks).
            </p>
          ) : (
            <div className="space-y-4 mb-2">
              {fields.map((item, i) => (
                <div key={item.id} className="border border-w-300 rounded p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-cinzel text-xs font-bold uppercase tracking-widest text-w-600">Chapter {i + 1}</span>
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      className="flex items-center gap-1 text-xs font-lato text-w-600 hover:text-red-600 transition-colors cursor-pointer"
                      aria-label={`Remove chapter ${i + 1}`}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                  <Controller
                    name={`chapters.${i}.title`}
                    control={control}
                    render={({ field }) => (
                      <FormInput id={`chapterTitle-${i}`} type="text" placeholder={`Chapter title, e.g. Chapter ${i + 1}`} value={field.value} onChange={field.onChange} />
                    )}
                  />
                  <Controller
                    name={`chapters.${i}.content`}
                    control={control}
                    render={({ field }) => (
                      <MarkdownEditor value={field.value} onChange={field.onChange} height={240} language={watch('language') || 'EN'} />
                    )}
                  />
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => append({ title: '', content: '' })}
            className="flex items-center gap-1.5 text-xs font-lato font-semibold text-w-700 hover:text-w-950 transition-colors cursor-pointer"
          >
            <Plus size={14} /> Add Chapter
          </button>
          <p className="font-lato text-xs text-w-600 mt-1">
            {isCreating
              ? 'Every chapter you add becomes real readable content on the member side, with the paywall cutting in after the Free Preview Pages count.'
              : 'Saves your full book: edited chapters are updated, new ones are added, and removed ones are deleted.'}
          </p>
        </div>
      )}

      {(showDocument || showAudio || showVideo) && (
        <div className="grid grid-cols-2 gap-4">
          {showDocument && (
            <div>
              <MediaField
                control={control}
                id="documentFile"
                kind="document"
                urlName="documentUrl"
                nameName="documentName"
                accept="application/pdf"
                label="Document (PDF)"
                onUploaded={(result) => {
                  if (typeof result.pages === 'number' && result.pages > 0) {
                    setValue('pages', result.pages, { shouldValidate: true })
                  }
                }}
              />
              {documentUrl && (
                <div className="mt-2">
                  <PdfPreview url={documentUrl} />
                </div>
              )}
            </div>
          )}
          {showAudio && (
            <MediaField control={control} id="audioFile" kind="audio" urlName="audioUrl" nameName="audioName" accept="audio/*" label="Audio" />
          )}
          {showVideo && (
            <MediaField control={control} id="videoFile" kind="video" urlName="videoUrl" nameName="videoName" accept="video/*" label="Video" />
          )}
        </div>
      )}

      {(showDocument || showAudio || showVideo) && (
        // Admin choice per item: show readers a Download button (and let the download route serve them), or not.
        <Controller
          control={control}
          name="allowDownload"
          render={({ field }) => (
            <label htmlFor="allowDownload" className="flex cursor-pointer items-start gap-3 rounded border border-w-300 bg-w-50 px-4 py-3 dark:border-border dark:bg-white/5">
              <input
                id="allowDownload"
                type="checkbox"
                checked={!!field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                className="mt-0.5 size-4 accent-[#12304a]"
              />
              <span>
                <span className="block font-lato text-sm font-semibold text-w-950">Allow readers to download</span>
                <span className="block font-lato text-xs text-w-600">
                  Off: readers can only read, listen or watch online — no Download button. On: readers who have the full item
                  can download it (any signed-in member when it is free; buyers when it is paid). Staff can always download.
                </span>
              </span>
            </label>
          )}
        />
      )}
    </>
  )
}
