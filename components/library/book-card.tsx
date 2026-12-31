'use client'

import { useState } from 'react'
import { Download, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { createClient } from '@/lib/client'
import type { Book } from '@/lib/types'

interface BookCardProps {
  book: Book
  onDeleted: () => Promise<void> | void
}

function formatFileSize(bytes: number | null): string {
  if (bytes === null || Number.isNaN(bytes)) return '—'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(kb >= 10 ? 0 : 1)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return dateFormatter.format(date)
}

export function BookCard({ book, onDeleted }: BookCardProps) {
  const [downloading, setDownloading] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const supabase = createClient()
      const { data, error } = await supabase.storage
        .from('books')
        .createSignedUrl(book.storage_path, 60, { download: book.file_name })

      if (error || !data?.signedUrl) {
        throw new Error(error?.message ?? 'Could not create download link.')
      }

      const link = document.createElement('a')
      link.href = data.signedUrl
      link.download = book.file_name
      link.rel = 'noopener noreferrer'
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success(`Downloading ${book.file_name}`)
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Download failed.'
      toast.error(`Failed to download ${book.title}: ${message}`)
    } finally {
      setDownloading(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const supabase = createClient()

      const { error: storageError } = await supabase.storage
        .from('books')
        .remove([book.storage_path])

      if (storageError) {
        throw new Error(storageError.message)
      }

      const { error: dbError } = await supabase
        .from('books')
        .delete()
        .eq('id', book.id)

      if (dbError) {
        throw new Error(dbError.message)
      }

      toast.success(`Deleted "${book.title}"`)
      await onDeleted()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Delete failed.'
      toast.error(`Failed to delete "${book.title}": ${message}`)
      setDeleting(false)
    }
  }

  return (
    <Card size="sm" className="h-full justify-between">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="line-clamp-2 min-w-0 break-words" title={book.title}>
            {book.title}
          </CardTitle>
          <span className="shrink-0 rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium tracking-wide text-secondary-foreground uppercase">
            {book.format}
          </span>
        </div>
        <CardDescription className="truncate" title={book.file_name}>
          {book.file_name}
        </CardDescription>
      </CardHeader>

      <CardContent className="text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{formatFileSize(book.file_size)}</span>
          <span aria-hidden="true">&middot;</span>
          <span>{formatDate(book.created_at)}</span>
        </div>
      </CardContent>

      <CardFooter className="flex-wrap justify-between gap-2 border-t pt-3">
        {confirmingDelete ? (
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-medium text-destructive">
              Delete this book?
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={deleting}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="xs"
                disabled={deleting}
                onClick={handleDelete}
              >
                {deleting ? (
                  <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                ) : null}
                Confirm
              </Button>
            </div>
          </div>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={downloading}
              onClick={handleDownload}
            >
              {downloading ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="size-3.5" aria-hidden="true" />
              )}
              Download
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Delete
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  )
}
