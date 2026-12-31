import { redirect } from 'next/navigation'

import { LibraryClient } from '@/components/library/library-client'
import { LibraryHeader } from '@/components/library/library-header'
import { createClient } from '@/lib/server'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()

  if (error || !data?.claims || typeof data.claims.sub !== 'string') {
    redirect('/auth/login')
  }

  const email =
    typeof data.claims.email === 'string' ? data.claims.email : undefined

  return (
    <div className="flex min-h-svh flex-col">
      <LibraryHeader email={email} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <LibraryClient userId={data.claims.sub} />
      </main>
    </div>
  )
}
