import { MoonIcon, SunIcon } from "lucide-react"
import { useSyncExternalStore } from "react"

import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const STORAGE_KEY = "theme"

const choices = [
  ["light", "Clair"],
  ["dark", "Sombre"],
  ["system", "Système"]
] as const

type Theme = (typeof choices)[number][0]

export const themeInitScript = `(function(){try{var t=localStorage.getItem("${STORAGE_KEY}");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})()`

function isTheme(value: unknown): value is Theme {
  return choices.some(([choice]) => choice === value)
}

function applyTheme(theme: Theme) {
  if (theme === "system") localStorage.removeItem(STORAGE_KEY)
  else localStorage.setItem(STORAGE_KEY, theme)
  const dark =
    theme === "dark" ||
    (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches)
  document.documentElement.classList.toggle("dark", dark)
  for (const listener of listeners) listener()
}

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

function readTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY)
  return isTheme(stored) ? stored : "system"
}

export function ThemeChoice() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system")

  return (
    <ToggleGroup
      aria-label="Thème"
      variant="outline"
      spacing={0}
      value={[theme]}
      onValueChange={(value: string[]) => {
        const next = value[0]
        if (!isTheme(next)) return
        applyTheme(next)
      }}
      className="w-full"
    >
      {choices.map(([value, label]) => (
        <ToggleGroupItem key={value} value={value} className="h-9 flex-1 px-2">
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function ThemeIconToggle() {
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Basculer le thème clair / sombre"
      onClick={() =>
        applyTheme(
          document.documentElement.classList.contains("dark") ? "light" : "dark"
        )
      }
    >
      <SunIcon aria-hidden className="dark:hidden" />
      <MoonIcon aria-hidden className="hidden dark:block" />
    </Button>
  )
}
