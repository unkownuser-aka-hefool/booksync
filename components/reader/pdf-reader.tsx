'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { Document, Page, pdfjs } from 'react-pdf'

import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

interface PdfReaderProps {
  fileUrl: string
  initialLocation: string | null
  jumpTarget: { location: string; seq: number } | null
  onMarkInitialLocation: (location: string) => void
  onLocationChange: (location: string, percent: number) => void
  onPercentDisplay: (percent: number | null) => void
}

function parsePage(value: string | null, totalPages: number): number | null {
  if (!value) return null
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed < 1) return null
  return Math.min(parsed, totalPages)
}

export function PdfReader({
  fileUrl,
  initialLocation,
  jumpTarget,
  onMarkInitialLocation,
  onLocationChange,
  onPercentDisplay,
}: PdfReaderProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState<number>(800)
  const [numPages, setNumPages] = useState<number | null>(null)
  const [pageNumber, setPageNumber] = useState<number>(1)
  const [pageInput, setPageInput] = useState<string>('1')
  const [loadError, setLoadError] = useState<string | null>(null)
  const restoredRef = useRef(false)
  const lastJumpSeqRef = useRef<number | null>(null)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return

    const updateWidth = () => {
      const next = Math.floor(node.clientWidth - 24)
      if (next > 0) {
        setContainerWidth(next)
      }
    }

    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const goToPage = useCallback(
    (target: number, notifySave: boolean) => {
      if (!numPages) return
      const clamped = Math.max(1, Math.min(numPages, target))
      setPageNumber(clamped)
      setPageInput(String(clamped))
      const percent = (clamped / numPages) * 100
      onPercentDisplay(percent)
      if (notifySave && restoredRef.current) {
        onLocationChange(String(clamped), percent)
      }
    },
    [numPages, onLocationChange, onPercentDisplay]
  )

  const handleDocumentLoadSuccess = useCallback(
    ({ numPages: total }: { numPages: number }) => {
      setLoadError(null)
      setNumPages(total)

      const restoredPage = parsePage(initialLocation, total) ?? 1
      setPageNumber(restoredPage)
      setPageInput(String(restoredPage))
      restoredRef.current = true
      onMarkInitialLocation(String(restoredPage))
      onPercentDisplay(initialLocation ? (restoredPage / total) * 100 : null)
    },
    [initialLocation, onMarkInitialLocation, onPercentDisplay]
  )

  useEffect(() => {
    if (!jumpTarget || !numPages) return
    if (lastJumpSeqRef.current === jumpTarget.seq) return
    lastJumpSeqRef.current = jumpTarget.seq

    const parsed = parsePage(jumpTarget.location, numPages)
    if (parsed !== null) {
      goToPage(parsed, false)
    }
  }, [jumpTarget, numPages, goToPage])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (!numPages) return

      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        if (pageNumber > 1) goToPage(pageNumber - 1, true)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        if (pageNumber < numPages) goToPage(pageNumber + 1, true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [numPages, pageNumber, goToPage])

  const handlePageSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!numPages) return
    const parsed = parsePage(pageInput, numPages)
    if (parsed !== null) {
      goToPage(parsed, true)
    } else {
      setPageInput(String(pageNumber))
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={containerRef}
        className="flex min-h-0 flex-1 justify-center overflow-auto bg-muted/40 px-3 py-4"
      >
        {loadError ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-sm text-destructive">
            <p className="font-medium">Could not render PDF</p>
            <p className="text-xs text-muted-foreground">{loadError}</p>
          </div>
        ) : (
          <Document
            file={fileUrl}
            onLoadSuccess={handleDocumentLoadSuccess}
            onLoadError={(err) => setLoadError(err.message)}
            loading={
              <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                Loading PDF...
              </div>
            }
          >
            <Page
              pageNumber={pageNumber}
              width={containerWidth}
              className="shadow-sm"
              loading={
                <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
                  <Loader2
                    className="mr-2 size-4 animate-spin"
                    aria-hidden="true"
                  />
                  Rendering page...
                </div>
              }
            />
          </Document>
        )}
      </div>

      <div className="border-t bg-background px-4 py-2.5">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!numPages || pageNumber <= 1}
            onClick={() => goToPage(pageNumber - 1, true)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Previous
          </Button>

          <form
            onSubmit={handlePageSubmit}
            className="flex items-center gap-2 text-sm"
          >
            <span className="text-muted-foreground max-sm:hidden">Page</span>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={numPages ?? undefined}
              value={pageInput}
              disabled={!numPages}
              onChange={(event) => setPageInput(event.target.value)}
              onBlur={() => {
                if (!numPages) return
                const parsed = parsePage(pageInput, numPages)
                if (parsed !== null && parsed !== pageNumber) {
                  goToPage(parsed, true)
                } else {
                  setPageInput(String(pageNumber))
                }
              }}
              className="h-8 w-16 text-center"
              aria-label="Page number"
            />
            <span className="text-muted-foreground">
              / {numPages ?? '—'}
            </span>
          </form>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!numPages || pageNumber >= numPages}
            onClick={() => goToPage(pageNumber + 1, true)}
          >
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  )
}
