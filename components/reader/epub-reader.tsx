'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import ePub, { type Book as EpubBook, type Rendition } from 'epubjs'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface EpubReaderProps {
  data: ArrayBuffer
  initialLocation: string | null
  jumpTarget: { location: string; seq: number } | null
  onMarkInitialLocation: (location: string) => void
  onLocationChange: (location: string, percent: number) => void
  onPercentDisplay: (percent: number | null) => void
}

export function EpubReader({
  data,
  initialLocation,
  jumpTarget,
  onMarkInitialLocation,
  onLocationChange,
  onPercentDisplay,
}: EpubReaderProps) {
  const viewerRef = useRef<HTMLDivElement>(null)
  const bookRef = useRef<EpubBook | null>(null)
  const renditionRef = useRef<Rendition | null>(null)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)
  const [percent, setPercent] = useState<number | null>(null)

  const initialLocationRef = useRef(initialLocation)
  const onMarkInitialRef = useRef(onMarkInitialLocation)
  const onLocationChangeRef = useRef(onLocationChange)
  const onPercentDisplayRef = useRef(onPercentDisplay)
  const skipNextRelocateSaveRef = useRef(false)
  const hasDisplayedInitialRef = useRef(false)
  const locationsReadyRef = useRef(false)
  const lastJumpSeqRef = useRef<number | null>(null)

  useEffect(() => {
    onMarkInitialRef.current = onMarkInitialLocation
    onLocationChangeRef.current = onLocationChange
    onPercentDisplayRef.current = onPercentDisplay
  }, [onMarkInitialLocation, onLocationChange, onPercentDisplay])

  const computePercent = useCallback((book: EpubBook, cfi: string, fallbackPct?: number): number => {
    if (locationsReadyRef.current) {
      const fromLocations = book.locations.percentageFromCfi(cfi)
      if (Number.isFinite(fromLocations)) {
        return Math.max(0, Math.min(100, fromLocations * 100))
      }
    }
    if (typeof fallbackPct === 'number' && Number.isFinite(fallbackPct)) {
      return Math.max(0, Math.min(100, fallbackPct * 100))
    }
    return 0
  }, [])

  const goPrev = useCallback(() => {
    void renditionRef.current?.prev()
  }, [])

  const goNext = useCallback(() => {
    void renditionRef.current?.next()
  }, [])

  useEffect(() => {
    const container = viewerRef.current
    if (!container) return

    let disposed = false
    hasDisplayedInitialRef.current = false
    locationsReadyRef.current = false
    skipNextRelocateSaveRef.current = true
    setReady(false)
    setLoadError(null)

    const book = ePub(data.slice(0))
    bookRef.current = book

    const rendition = book.renderTo(container, {
      width: '100%',
      height: '100%',
      flow: 'paginated',
      spread: 'none',
      allowScriptedContent: false,
    })
    renditionRef.current = rendition

    const handleRelocated = (location: {
      start?: { cfi?: string; percentage?: number }
      atStart?: boolean
      atEnd?: boolean
    }) => {
      if (disposed) return
      setAtStart(Boolean(location.atStart))
      setAtEnd(Boolean(location.atEnd))

      const cfi = location.start?.cfi
      if (!cfi) return

      const nextPercent = computePercent(book, cfi, location.start?.percentage)
      setPercent(nextPercent)
      onPercentDisplayRef.current(nextPercent)

      if (!hasDisplayedInitialRef.current || skipNextRelocateSaveRef.current) {
        hasDisplayedInitialRef.current = true
        skipNextRelocateSaveRef.current = false
        onMarkInitialRef.current(cfi)
        return
      }

      onLocationChangeRef.current(cfi, nextPercent)
    }

    const handleIframeKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        void rendition.prev()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        void rendition.next()
      }
    }

    rendition.on('relocated', handleRelocated)
    rendition.on('keydown', handleIframeKeyDown)

    const init = async () => {
      try {
        await book.ready
        if (disposed) return

        const savedCfi = initialLocationRef.current
        if (savedCfi) {
          try {
            await rendition.display(savedCfi)
          } catch {
            if (!disposed) {
              skipNextRelocateSaveRef.current = true
              await rendition.display()
            }
          }
        } else {
          await rendition.display()
        }

        if (disposed) return
        setReady(true)

        // Generate locations asynchronously for accurate percentage tracking.
        try {
          await book.locations.generate(1024)
          if (!disposed) {
            locationsReadyRef.current = true
            const current = rendition.currentLocation() as unknown as {
              start?: { cfi?: string; percentage?: number }
            } | null
            const cfi = current?.start?.cfi
            if (cfi) {
              const updatedPercent = computePercent(
                book,
                cfi,
                current?.start?.percentage
              )
              setPercent(updatedPercent)
              onPercentDisplayRef.current(updatedPercent)
            }
          }
        } catch {
          // Percent fallback remains available if location generation fails.
        }
      } catch (err: unknown) {
        if (!disposed) {
          setLoadError(
            err instanceof Error ? err.message : 'Could not render EPUB.'
          )
        }
      }
    }

    void init()

    return () => {
      disposed = true
      rendition.off('relocated', handleRelocated)
      rendition.off('keydown', handleIframeKeyDown)
      renditionRef.current = null
      bookRef.current = null
      book.destroy()
    }
  }, [data, computePercent])

  useEffect(() => {
    if (!jumpTarget || !renditionRef.current || !ready) return
    if (lastJumpSeqRef.current === jumpTarget.seq) return
    lastJumpSeqRef.current = jumpTarget.seq

    skipNextRelocateSaveRef.current = true
    void renditionRef.current.display(jumpTarget.location).catch(() => {
      skipNextRelocateSaveRef.current = false
    })
  }, [jumpTarget, ready])

  useEffect(() => {
    const handleWindowKeyDown = (event: KeyboardEvent) => {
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
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goPrev()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        goNext()
      }
    }

    window.addEventListener('keydown', handleWindowKeyDown)
    return () => window.removeEventListener('keydown', handleWindowKeyDown)
  }, [goPrev, goNext])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden bg-background">
        {!ready && !loadError ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            Loading EPUB...
          </div>
        ) : null}

        {loadError ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-sm text-destructive">
            <p className="font-medium">Could not render EPUB</p>
            <p className="text-xs text-muted-foreground">{loadError}</p>
          </div>
        ) : (
          <div
            ref={viewerRef}
            className="mx-auto h-full w-full max-w-4xl px-2 py-2 sm:px-6"
          />
        )}
      </div>

      <div className="border-t bg-background px-4 py-2.5">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!ready || atStart}
            onClick={goPrev}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Previous
          </Button>

          <span className="text-sm text-muted-foreground">
            {percent !== null ? `${Math.round(percent)}%` : '—'}
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!ready || atEnd}
            onClick={goNext}
          >
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  )
}
