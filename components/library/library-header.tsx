import { BookOpen } from 'lucide-react'

import { LogoutButton } from '@/components/logout-button'

interface LibraryHeaderProps {
  email?: string | null
}

export function LibraryHeader({ email }: LibraryHeaderProps) {
  return (
    <header className="glass sticky top-0 z-20 border-x-0 border-t-0">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6">
        <div className="flex items-center gap-2 font-semibold tracking-tight text-foreground">
          <BookOpen className="size-5 shrink-0" aria-hidden="true" />
          <span>BookSync</span>
        </div>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {email ? (
            <span className="max-w-36 truncate text-xs text-muted-foreground sm:max-w-56 sm:text-sm">
              {email}
            </span>
          ) : null}
          <LogoutButton />
        </div>
      </div>
    </header>
  )
}
