import { redirect } from 'next/navigation'

import { createClient } from '@/lib/server'

export default async function HomePage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()

  if (data?.claims) {
    redirect('/dashboard')
  }

  redirect('/auth/login')
}
