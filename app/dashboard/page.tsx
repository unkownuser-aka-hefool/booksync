import { redirect } from 'next/navigation'

import { AmbientBackground } from '@/components/ambient-background'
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
    <div className="ambient-shell flex min-h-svh flex-col">
      <AmbientBackground />
      <div className="relative z-10 flex min-h-svh flex-col">
        <LibraryHeader email={email} />
        <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-6 sm:px-6 sm:py-8">
          <LibraryClient userId={data.claims.sub} />
        </main>
      </div>
    </div>
  )
}
