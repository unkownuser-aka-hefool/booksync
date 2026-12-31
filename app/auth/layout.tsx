import { AmbientBackground } from '@/components/ambient-background'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="ambient-shell min-h-svh">
      <AmbientBackground />
      <div className="relative z-10 min-h-svh">{children}</div>
    </div>
  )
}
