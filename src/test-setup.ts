import { cleanup } from "@testing-library/react"
import { afterEach } from "vite-plus/test"

// jsdom does not implement scrolling; TanStack Router resets the scroll on every navigation.
window.scrollTo = () => {}

// jsdom has no matchMedia; screens render their desktop layout in tests.
// The deprecated addListener/removeListener are left out: only legacy fallbacks call them.
window.matchMedia = (query: string) => {
  const list: Omit<MediaQueryList, "addListener" | "removeListener"> = {
    matches: true,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false
  }
  return list as MediaQueryList
}

afterEach(cleanup)
