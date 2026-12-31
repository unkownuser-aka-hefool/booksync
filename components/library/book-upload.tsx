'use client'

import { useRef, useState } from 'react'
import {
  CheckCircle2,
  Loader2,
  UploadCloud,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/client'
import type { BookFormat } from '@/lib/types'
import { cn } from '@/lib/utils'

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024 // 50 MB

const CONTENT_TYPES: Record<BookFormat, string> = {
  pdf: 'application/pdf',
  epub: 'application/epub+zip',
  mobi: 'application/x-mobipocket-ebook',
}

type UploadStatus = 'uploading' | 'done' | 'failed'

interface UploadItem {
  localId: string
  fileName: string
  status: UploadStatus
  error?: string
}

interface BookUploadProps {
  userId: string
  onUploaded: () => Promise<void> | void
}

function getFileExtension(fileName: string): string | null {
  const dotIndex = fileName.lastIndexOf('.')
  if (dotIndex <= 0 || dotIndex === fileName.length - 1) return null
  return fileName.slice(dotIndex + 1).toLowerCase()
}

function isBookFormat(ext: string | null): ext is BookFormat {
  return ext === 'pdf' || ext === 'epub' || ext === 'mobi'
}

function getTitleFromFileName(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.')
  const base = dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName
  return base.trim() || fileName
}

function validateFile(
  file: File
): { format: BookFormat; error?: undefined } | { format?: undefined; error: string } {
  const ext = getFileExtension(file.name)
  if (!isBookFormat(ext)) {
    return { error: 'Unsupported format. Only .pdf, .epub, and .mobi files are allowed.' }
  }
  if (file.size === 0) {
    return { error: 'File is empty.' }
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { error: 'File exceeds the 50 MB limit.' }
  }
  return { format: ext }
}

export function BookUpload({ userId, onUploaded }: BookUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [items, setItems] = useState<UploadItem[]>([])

  const updateItem = (localId: string, patch: Partial<UploadItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item))
    )
  }

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList)
    if (files.length === 0) return

    const supabase = createClient()
    let uploadedCount = 0

    const queued = files.map((file) => {
      const localId = crypto.randomUUID()
      const validation = validateFile(file)
      return { file, localId, validation }
    })

    const initialItems: UploadItem[] = queued.map(({ file, localId, validation }) =>
      validation.error
        ? {
            localId,
            fileName: file.name,
            status: 'failed',
            error: validation.error,
          }
        : {
            localId,
            fileName: file.name,
            status: 'uploading',
          }
    )

    setItems((prev) => [...initialItems, ...prev])

    for (const { file, localId, validation } of queued) {
      if (validation.error) {
        toast.error(`${file.name}: ${validation.error}`)
      }
    }

    const validEntries = queued.filter(
      (entry): entry is typeof entry & { validation: { format: BookFormat } } =>
        entry.validation.format !== undefined
    )

    await Promise.all(
      validEntries.map(async ({ file, localId, validation }) => {
        const format = validation.format
        const bookId = crypto.randomUUID()
        const storagePath = `${userId}/${bookId}.${format}`

        const { error: uploadError } = await supabase.storage
          .from('books')
          .upload(storagePath, file, {
            contentType: CONTENT_TYPES[format],
            upsert: false,
          })

        if (uploadError) {
          updateItem(localId, {
            status: 'failed',
            error: uploadError.message,
          })
          toast.error(`Failed to upload ${file.name}: ${uploadError.message}`)
          return
        }

        const { error: insertError } = await supabase.from('books').insert({
          id: bookId,
          user_id: userId,
          title: getTitleFromFileName(file.name),
          file_name: file.name,
          format,
          file_size: file.size,
          storage_path: storagePath,
        })

        if (insertError) {
          await supabase.storage.from('books').remove([storagePath])
          updateItem(localId, {
            status: 'failed',
            error: insertError.message,
          })
          toast.error(`Failed to save ${file.name}: ${insertError.message}`)
          return
        }

        uploadedCount += 1
        updateItem(localId, { status: 'done' })
        toast.success(`Uploaded ${file.name}`)
      })
    )

    if (uploadedCount > 0) {
      await onUploaded()
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      void processFiles(event.target.files)
    }
    event.target.value = ''
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false)
    }
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (event.dataTransfer.files?.length) {
      void processFiles(event.dataTransfer.files)
    }
  }

  const hasFinishedItems = items.some((item) => item.status !== 'uploading')

  return (
    <section aria-label="Upload books" className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-8 text-center transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30',
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-border bg-card hover:bg-muted/40'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.epub,.mobi"
          className="sr-only"
          onChange={handleFileChange}
          aria-label="Choose book files"
        />
        <UploadCloud
          className="size-7 text-muted-foreground"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="text-sm font-medium">
            Drop PDF, EPUB, or MOBI files here, or click to browse
          </p>
          <p className="text-xs text-muted-foreground">
            Multiple files supported &middot; Max 50 MB per file
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-1"
          onClick={(event) => {
            event.stopPropagation()
            inputRef.current?.click()
          }}
        >
          Select files
        </Button>
      </div>

      {items.length > 0 ? (
        <div className="space-y-2 rounded-2xl border bg-card p-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <p className="text-xs font-medium text-muted-foreground">Uploads</p>
            {hasFinishedItems ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() =>
                  setItems((prev) =>
                    prev.filter((item) => item.status === 'uploading')
                  )
                }
              >
                Clear finished
              </Button>
            ) : null}
          </div>
          <ul className="space-y-1.5">
            {items.map((item) => (
              <li
                key={item.localId}
                className="flex items-start justify-between gap-3 rounded-xl px-2 py-1.5 text-sm"
              >
                <div className="flex min-w-0 items-start gap-2">
                  {item.status === 'uploading' ? (
                    <Loader2
                      className="mt-0.5 size-4 shrink-0 animate-spin text-muted-foreground"
                      aria-hidden="true"
                    />
                  ) : item.status === 'done' ? (
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 size-4 shrink-0 text-destructive"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.fileName}</p>
                    {item.error ? (
                      <p className="text-xs text-destructive">{item.error}</p>
                    ) : null}
                  </div>
                </div>
                <span
                  className={cn(
                    'shrink-0 text-xs capitalize',
                    item.status === 'failed'
                      ? 'text-destructive'
                      : item.status === 'done'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-muted-foreground'
                  )}
                >
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
