import { useSyncExternalStore } from "react"

const query = "(min-width: 640px)"

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

// Same breakpoint as Tailwind's `sm`; server render assumes a wider screen.
export function useIsPhone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !window.matchMedia(query).matches,
    () => false
  )
}
