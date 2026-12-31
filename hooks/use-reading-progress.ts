'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { createClient } from '@/lib/client'
import type { ReadingProgress } from '@/lib/types'

interface UseReadingProgressOptions {
  bookId: string
  userId: string
}

export interface UseReadingProgressResult {
  initialProgress: ReadingProgress | null
  initialLoading: boolean
  remoteProgress: ReadingProgress | null
  error: string | null
  saveProgress: (location: string, percent: number) => void
  markCurrentLocation: (location: string) => void
  acceptRemoteProgress: () => ReadingProgress | null
  dismissRemoteProgress: () => void
}

const SAVE_DEBOUNCE_MS = 1000

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, value))
}

export function useReadingProgress({
  bookId,
  userId,
}: UseReadingProgressOptions): UseReadingProgressResult {
  const [initialProgress, setInitialProgress] =
    useState<ReadingProgress | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [remoteProgress, setRemoteProgress] = useState<ReadingProgress | null>(
    null
  )
  const [error, setError] = useState<string | null>(null)

  const restoredRef = useRef(false)
  const currentLocationRef = useRef<string | null>(null)
  const lastSavedLocationRef = useRef<string | null>(null)
  const pendingSaveRef = useRef<{ location: string; percent: number } | null>(
    null
  )
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  const persistProgress = useCallback(
    async (location: string, percent: number) => {
      const supabase = createClient()
      const clamped = clampPercent(percent)
      lastSavedLocationRef.current = location

      const { error: upsertError } = await supabase
        .from('reading_progress')
        .upsert(
          {
            user_id: userId,
            book_id: bookId,
            location,
            percent: clamped,
          },
          { onConflict: 'user_id,book_id' }
        )

      if (upsertError && mountedRef.current) {
        setError(upsertError.message)
      }
    },
    [bookId, userId]
  )

  const saveProgress = useCallback(
    (location: string, percent: number) => {
      if (!restoredRef.current) return
      if (!location) return

      currentLocationRef.current = location
      pendingSaveRef.current = { location, percent: clampPercent(percent) }

      setRemoteProgress((prev) => (prev?.location === location ? null : prev))

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }

      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null
        const pending = pendingSaveRef.current
        pendingSaveRef.current = null
        if (!pending) return
        void persistProgress(pending.location, pending.percent)
      }, SAVE_DEBOUNCE_MS)
    },
    [persistProgress]
  )

  const markCurrentLocation = useCallback((location: string) => {
    currentLocationRef.current = location
    lastSavedLocationRef.current = location
  }, [])

  const acceptRemoteProgress = useCallback(() => {
    const target = remoteProgress
    if (!target) return null
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    pendingSaveRef.current = null
    if (target.location) {
      currentLocationRef.current = target.location
      lastSavedLocationRef.current = target.location
    }
    setRemoteProgress(null)
    return target
  }, [remoteProgress])

  const dismissRemoteProgress = useCallback(() => {
    setRemoteProgress(null)
  }, [])

  useEffect(() => {
    mountedRef.current = true
    restoredRef.current = false
    let cancelled = false

    const supabase = createClient()

    const loadInitial = async () => {
      setInitialLoading(true)
      setError(null)

      const { data, error: loadError } = await supabase
        .from('reading_progress')
        .select('user_id, book_id, location, percent, updated_at')
        .eq('user_id', userId)
        .eq('book_id', bookId)
        .maybeSingle()

      if (cancelled) return

      if (loadError) {
        setError(loadError.message)
      } else {
        const row = (data ?? null) as ReadingProgress | null
        setInitialProgress(row)
        if (row?.location) {
          currentLocationRef.current = row.location
          lastSavedLocationRef.current = row.location
        }
      }

      restoredRef.current = true
      setInitialLoading(false)
    }

    void loadInitial()

    const channel = supabase
      .channel(`reading-progress-${bookId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reading_progress',
        },
        (payload) => {
          if (payload.eventType === 'DELETE') return
          const next = payload.new as Partial<ReadingProgress> | null
          if (
            !next ||
            next.book_id !== bookId ||
            next.user_id !== userId ||
            typeof next.location !== 'string' ||
            next.location.length === 0
          ) {
            return
          }

          if (!restoredRef.current) return

          if (
            next.location === currentLocationRef.current ||
            next.location === lastSavedLocationRef.current ||
            next.location === pendingSaveRef.current?.location
          ) {
            return
          }

          setRemoteProgress({
            user_id: next.user_id,
            book_id: next.book_id,
            location: next.location,
            percent: typeof next.percent === 'number' ? next.percent : null,
            updated_at:
              typeof next.updated_at === 'string'
                ? next.updated_at
                : new Date().toISOString(),
          })
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      mountedRef.current = false
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }
      const pending = pendingSaveRef.current
      pendingSaveRef.current = null
      if (pending && restoredRef.current) {
        void persistProgress(pending.location, pending.percent)
      }
      void supabase.removeChannel(channel)
    }
  }, [bookId, userId, persistProgress])

  return {
    initialProgress,
    initialLoading,
    remoteProgress,
    error,
    saveProgress,
    markCurrentLocation,
    acceptRemoteProgress,
    dismissRemoteProgress,
  }
}
