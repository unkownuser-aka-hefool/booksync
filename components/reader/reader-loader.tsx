'use client'

import dynamic from 'next/dynamic'
import { Loader2 } from 'lucide-react'

import type { Book } from '@/lib/types'

const ReaderView = dynamic(
  () =>
    import('@/components/reader/reader-view').then((mod) => mod.ReaderView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-svh items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
        Loading reader...
      </div>
    ),
  }
)

interface ReaderLoaderProps {
  book: Book
  userId: string
}

export function ReaderLoader({ book, userId }: ReaderLoaderProps) {
  return <ReaderView book={book} userId={userId} />
}
