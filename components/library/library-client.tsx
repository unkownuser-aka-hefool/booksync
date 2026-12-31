'use client'

import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'

import { BookCard } from '@/components/library/book-card'
import { BookUpload } from '@/components/library/book-upload'
import { EmptyLibrary } from '@/components/library/empty-library'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useBooks } from '@/hooks/use-books'

interface LibraryClientProps {
  userId: string
}

export function LibraryClient({ userId }: LibraryClientProps) {
  const { books, progressByBookId, loading, error, refresh } = useBooks()

  return (
    <div className="space-y-8">
      <BookUpload userId={userId} onUploaded={refresh} />

      <section aria-label="Your library" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg font-semibold tracking-tight">Library</h1>
          {!loading && !error && books.length > 0 ? (
            <span className="text-xs text-muted-foreground">
              {books.length} {books.length === 1 ? 'book' : 'books'}
            </span>
          ) : null}
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border bg-card px-6 py-12 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            Loading your library...
          </div>
        ) : error ? (
          <Card className="mx-auto w-full max-w-md text-center">
            <CardHeader className="items-center">
              <AlertCircle
                className="mb-1 size-7 text-destructive"
                aria-hidden="true"
              />
              <CardTitle>Failed to load books</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
            <CardFooter className="justify-center">
              <Button type="button" variant="outline" size="sm" onClick={refresh}>
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            </CardFooter>
          </Card>
        ) : books.length === 0 ? (
          <div className="py-4">
            <EmptyLibrary />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                progress={progressByBookId[book.id]}
                onDeleted={refresh}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
