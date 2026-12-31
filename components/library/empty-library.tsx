import { BookOpen } from 'lucide-react'

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function EmptyLibrary() {
  return (
    <Card className="glass mx-auto w-full max-w-md text-center ring-0">
      <CardHeader className="items-center">
        <BookOpen
          className="mb-2 size-8 text-muted-foreground"
          aria-hidden="true"
        />
        <CardTitle>No books yet</CardTitle>
        <CardDescription>
          Your uploaded PDF, EPUB, and MOBI books will appear here.
        </CardDescription>
      </CardHeader>
    </Card>
  )
}
