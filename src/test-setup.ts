import { cleanup } from "@testing-library/react"
import { afterEach } from "vite-plus/test"

// jsdom does not implement scrolling; TanStack Router resets the scroll on every navigation.
window.scrollTo = () => {}

// jsdom has no matchMedia; screens render their desktop layout in tests.
window.matchMedia = (query: string) =>
  ({
    matches: true,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false
  }) satisfies MediaQueryList

afterEach(cleanup)
