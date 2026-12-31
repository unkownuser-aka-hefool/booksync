'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, ArrowLeft, Loader2, RefreshCw, X } from 'lucide-react'

import { EpubReader } from '@/components/reader/epub-reader'
import { PdfReader } from '@/components/reader/pdf-reader'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useReadingProgress } from '@/hooks/use-reading-progress'
import { createClient } from '@/lib/client'
import type { Book } from '@/lib/types'

interface ReaderViewProps {
  book: Book
  userId: string
}

export function ReaderView({ book, userId }: ReaderViewProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [epubBuffer, setEpubBuffer] = useState<ArrayBuffer | null>(null)
  const [fileLoading, setFileLoading] = useState(true)
  const [fileError, setFileError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [displayPercent, setDisplayPercent] = useState<number | null>(null)
  const [jumpTarget, setJumpTarget] = useState<{
    location: string
    seq: number
  } | null>(null)

  const {
    initialProgress,
    initialLoading,
    remoteProgress,
    saveProgress,
    markCurrentLocation,
    acceptRemoteProgress,
    dismissRemoteProgress,
  } = useReadingProgress({ bookId: book.id, userId })

  useEffect(() => {
    let cancelled = false

    const loadBookFile = async () => {
      setFileLoading(true)
      setFileError(null)
      setSignedUrl(null)
      setEpubBuffer(null)

      try {
        const supabase = createClient()
        const { data, error } = await supabase.storage
          .from('books')
          .createSignedUrl(book.storage_path, 300)

        if (error || !data?.signedUrl) {
          throw new Error(error?.message ?? 'Could not create signed URL.')
        }

        if (cancelled) return

        if (book.format === 'epub') {
          const response = await fetch(data.signedUrl)
          if (!response.ok) {
            throw new Error(`Failed to fetch EPUB (${response.status}).`)
          }
          const buffer = await response.arrayBuffer()
          if (cancelled) return
          setEpubBuffer(buffer)
        } else {
          setSignedUrl(data.signedUrl)
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setFileError(
            err instanceof Error ? err.message : 'Failed to load book file.'
          )
        }
      } finally {
        if (!cancelled) {
          setFileLoading(false)
        }
      }
    }

    void loadBookFile()

    return () => {
      cancelled = true
    }
  }, [book.storage_path, book.format, reloadKey])

  const handleContinueFromOtherDevice = useCallback(() => {
    const accepted = acceptRemoteProgress()
    if (!accepted?.location) return
    setJumpTarget((prev) => ({
      location: accepted.location!,
      seq: (prev?.seq ?? 0) + 1,
    }))
    if (typeof accepted.percent === 'number') {
      setDisplayPercent(accepted.percent)
    }
  }, [acceptRemoteProgress])

  const isLoading = fileLoading || initialLoading
  const remotePercentLabel =
    typeof remoteProgress?.percent === 'number' &&
    Number.isFinite(remoteProgress.percent)
      ? `${Math.round(remoteProgress.percent)}%`
      : null

  return (
    <div className="flex h-svh flex-col overflow-hidden bg-background">
      <header className="border-b bg-background">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button asChild variant="ghost" size="sm" className="shrink-0">
              <Link href="/dashboard">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Library
              </Link>
            </Button>
            <div className="min-w-0">
              <h1
                className="truncate text-sm font-semibold tracking-tight sm:text-base"
                title={book.title}
              >
                {book.title}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {displayPercent !== null && Number.isFinite(displayPercent) ? (
              <span className="text-xs text-muted-foreground">
                {Math.round(displayPercent)}%
              </span>
            ) : null}
            <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium tracking-wide text-secondary-foreground uppercase">
              {book.format}
            </span>
          </div>
        </div>
      </header>

      {remoteProgress ? (
        <div className="border-b bg-primary/5 px-4 py-2">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-foreground">
              New progress synced from another device
              {remotePercentLabel ? ` (${remotePercentLabel})` : ''}.
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="xs"
                onClick={handleContinueFromOtherDevice}
              >
                Continue from the other device?
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Dismiss"
                onClick={dismissRemoteProgress}
              >
                <X className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <main className="flex min-h-0 flex-1 flex-col">
        {fileError ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <Card className="w-full max-w-md text-center">
              <CardHeader className="items-center">
                <AlertCircle
                  className="mb-1 size-7 text-destructive"
                  aria-hidden="true"
                />
                <CardTitle>Failed to load book</CardTitle>
                <CardDescription>{fileError}</CardDescription>
              </CardHeader>
              <CardFooter className="justify-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/dashboard">Back to library</Link>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setReloadKey((prev) => prev + 1)}
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Retry
                </Button>
              </CardFooter>
            </Card>
          </div>
        ) : isLoading ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            Opening book...
          </div>
        ) : book.format === 'pdf' && signedUrl ? (
          <PdfReader
            fileUrl={signedUrl}
            initialLocation={initialProgress?.location ?? null}
            jumpTarget={jumpTarget}
            onMarkInitialLocation={markCurrentLocation}
            onLocationChange={saveProgress}
            onPercentDisplay={setDisplayPercent}
          />
        ) : book.format === 'epub' && epubBuffer ? (
          <EpubReader
            data={epubBuffer}
            initialLocation={initialProgress?.location ?? null}
            jumpTarget={jumpTarget}
            onMarkInitialLocation={markCurrentLocation}
            onLocationChange={saveProgress}
            onPercentDisplay={setDisplayPercent}
          />
        ) : null}
      </main>
    </div>
  )
}
