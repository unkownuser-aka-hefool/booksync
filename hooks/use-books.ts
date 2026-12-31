'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { createClient } from '@/lib/client'
import type { Book, ReadingProgress } from '@/lib/types'

export interface UseBooksResult {
  books: Book[]
  progressByBookId: Record<string, ReadingProgress>
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useBooks(): UseBooksResult {
  const [books, setBooks] = useState<Book[]>([])
  const [progressByBookId, setProgressByBookId] = useState<
    Record<string, ReadingProgress>
  >({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)
  const hasLoadedRef = useRef(false)

  const refresh = useCallback(async () => {
    const requestId = ++requestIdRef.current
    if (!hasLoadedRef.current) {
      setLoading(true)
    }
    setError(null)

    const supabase = createClient()
    const [booksResult, progressResult] = await Promise.all([
      supabase
        .from('books')
        .select(
          'id, user_id, title, file_name, format, file_size, storage_path, created_at, updated_at'
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('reading_progress')
        .select('user_id, book_id, location, percent, updated_at'),
    ])

    if (requestId !== requestIdRef.current) return

    if (booksResult.error) {
      setError(booksResult.error.message)
      setLoading(false)
      return
    }

    setBooks((booksResult.data ?? []) as Book[])

    if (!progressResult.error && progressResult.data) {
      const nextMap: Record<string, ReadingProgress> = {}
      for (const row of progressResult.data as ReadingProgress[]) {
        nextMap[row.book_id] = row
      }
      setProgressByBookId(nextMap)
    }

    hasLoadedRef.current = true
    setLoading(false)
  }, [])

  useEffect(() => {
    const currentRequestIdRef = requestIdRef
    void refresh()

    const supabase = createClient()
    const channel = supabase
      .channel('booksync-library')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'books' },
        () => {
          void refresh()
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reading_progress' },
        () => {
          void refresh()
        }
      )
      .subscribe()

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refresh()
      }
    }

    const handleOnline = () => {
      void refresh()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('online', handleOnline)

    return () => {
      currentRequestIdRef.current += 1
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('online', handleOnline)
      void supabase.removeChannel(channel)
    }
  }, [refresh])

  return { books, progressByBookId, loading, error, refresh }
}
