import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, BookX, FileWarning } from 'lucide-react'

import { ReaderLoader } from '@/components/reader/reader-loader'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { createClient } from '@/lib/server'
import type { Book } from '@/lib/types'

interface ReadPageProps {
  params: Promise<{ id: string }>
}

export default async function ReadPage({ params }: ReadPageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()

  if (error || !data?.claims || typeof data.claims.sub !== 'string') {
    redirect('/auth/login')
  }

  const { data: bookRow, error: bookError } = await supabase
    .from('books')
    .select(
      'id, user_id, title, file_name, format, file_size, storage_path, created_at, updated_at'
    )
    .eq('id', id)
    .maybeSingle()

  if (bookError || !bookRow) {
    return (
      <main className="flex min-h-svh items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="items-center">
            <BookX
              className="mb-2 size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <CardTitle>Book not found</CardTitle>
            <CardDescription>
              This book may have been deleted or you may not have access to it.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to library
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </main>
    )
  }

  const book = bookRow as Book

  if (book.format === 'mobi') {
    return (
      <main className="flex min-h-svh items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="items-center">
            <FileWarning
              className="mb-2 size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <CardTitle>{book.title}</CardTitle>
            <CardDescription>
              MOBI books are download-only and cannot be opened in the browser
              reader.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to library
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </main>
    )
  }

  return <ReaderLoader book={book} userId={data.claims.sub} />
}
