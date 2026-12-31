import { BookOpen } from 'lucide-react'

import { LogoutButton } from '@/components/logout-button'

interface LibraryHeaderProps {
  email?: string | null
}

export function LibraryHeader({ email }: LibraryHeaderProps) {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 font-semibold tracking-tight">
          <BookOpen className="size-5" aria-hidden="true" />
          <span>BookSync</span>
        </div>
        <div className="flex min-w-0 items-center gap-3">
          {email ? (
            <span className="truncate text-sm text-muted-foreground max-sm:max-w-44">
              {email}
            </span>
          ) : null}
          <LogoutButton />
        </div>
      </div>
    </header>
  )
}
