'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { createClient } from '@/lib/client'
import type { Book } from '@/lib/types'

export interface UseBooksResult {
  books: Book[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useBooks(): UseBooksResult {
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)

  const refresh = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { data, error: queryError } = await supabase
      .from('books')
      .select(
        'id, user_id, title, file_name, format, file_size, storage_path, created_at, updated_at'
      )
      .order('created_at', { ascending: false })

    if (requestId !== requestIdRef.current) return

    if (queryError) {
      setError(queryError.message)
      setLoading(false)
      return
    }

    setBooks((data ?? []) as Book[])
    setLoading(false)
  }, [])

  useEffect(() => {
    const currentRequestIdRef = requestIdRef
    void refresh()
    return () => {
      currentRequestIdRef.current += 1
    }
  }, [refresh])

  return { books, loading, error, refresh }
}
