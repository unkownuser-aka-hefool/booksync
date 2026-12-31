'use client'

import { useMemo, useState } from 'react'
import { AlertCircle, Loader2, RefreshCw, Search, X } from 'lucide-react'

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
import { Input } from '@/components/ui/input'
import { useBooks } from '@/hooks/use-books'
import type { BookFormat } from '@/lib/types'

interface LibraryClientProps {
  userId: string
}

type FormatFilter = 'all' | BookFormat

const FORMAT_FILTERS: Array<{ value: FormatFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pdf', label: 'PDF' },
  { value: 'epub', label: 'EPUB' },
  { value: 'mobi', label: 'MOBI' },
]

export function LibraryClient({ userId }: LibraryClientProps) {
  const { books, progressByBookId, loading, error, refresh } = useBooks()
  const [searchQuery, setSearchQuery] = useState('')
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all')

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return books.filter((book) => {
      if (formatFilter !== 'all' && book.format !== formatFilter) {
        return false
      }
      if (query && !book.title.toLowerCase().includes(query)) {
        return false
      }
      return true
    })
  }, [books, searchQuery, formatFilter])

  const hasActiveFilters = searchQuery.trim().length > 0 || formatFilter !== 'all'

  return (
    <div className="space-y-6 sm:space-y-8">
      <BookUpload userId={userId} onUploaded={refresh} />

      <section aria-label="Your library" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            Library
          </h1>
          {!loading && !error && books.length > 0 ? (
            <span className="text-xs text-muted-foreground">
              {hasActiveFilters
                ? `${filteredBooks.length} of ${books.length}`
                : `${books.length} ${books.length === 1 ? 'book' : 'books'}`}
            </span>
          ) : null}
        </div>

        {!loading && !error && books.length > 0 ? (
          <div className="glass flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by title..."
                aria-label="Search books by title"
                className="h-9 bg-white/5 pl-9 pr-8 text-foreground placeholder:text-muted-foreground"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div
              role="group"
              aria-label="Filter by format"
              className="flex flex-wrap items-center gap-1.5"
            >
              {FORMAT_FILTERS.map((option) => {
                const active = formatFilter === option.value
                return (
                  <Button
                    key={option.value}
                    type="button"
                    size="xs"
                    variant={active ? 'default' : 'outline'}
                    aria-pressed={active}
                    onClick={() => setFormatFilter(option.value)}
                  >
                    {option.label}
                  </Button>
                )
              })}
            </div>
          </div>
        ) : null}

        {loading ? (
          <div className="glass flex items-center justify-center rounded-2xl px-6 py-12 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            Loading your library...
          </div>
        ) : error ? (
          <Card className="glass mx-auto w-full max-w-md text-center ring-0">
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
        ) : filteredBooks.length === 0 ? (
          <Card className="glass mx-auto w-full max-w-md text-center ring-0">
            <CardHeader className="items-center">
              <CardTitle>No matching books</CardTitle>
              <CardDescription>
                Try a different title search or format filter.
              </CardDescription>
            </CardHeader>
            <CardFooter className="justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('')
                  setFormatFilter('all')
                }}
              >
                Clear filters
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBooks.map((book) => (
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
