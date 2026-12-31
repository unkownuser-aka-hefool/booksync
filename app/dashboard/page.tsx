import { redirect } from 'next/navigation'

import { EmptyLibrary } from '@/components/library/empty-library'
import { LibraryHeader } from '@/components/library/library-header'
import { createClient } from '@/lib/server'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()

  if (error || !data?.claims) {
    redirect('/auth/login')
  }

  const email =
    typeof data.claims.email === 'string' ? data.claims.email : undefined

  return (
    <div className="flex min-h-svh flex-col">
      <LibraryHeader email={email} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <EmptyLibrary />
      </main>
    </div>
  )
}
