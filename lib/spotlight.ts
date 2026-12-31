import type { PointerEvent } from 'react'

export function updateSpotlightVars(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return
  const rect = event.currentTarget.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  event.currentTarget.style.setProperty('--mx', `${x}px`)
  event.currentTarget.style.setProperty('--my', `${y}px`)
}
