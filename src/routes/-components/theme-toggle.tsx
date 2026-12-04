import { MoonIcon, SunIcon } from "lucide-react"

import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const choices = [
  ["light", "Clair"],
  ["dark", "Sombre"],
  ["system", "Système"]
] as const

type Theme = (typeof choices)[number][0]

function isTheme(value: unknown): value is Theme {
  return choices.some(([choice]) => choice === value)
}

export function ThemeChoice() {
  const { theme, setTheme } = useTheme()

  return (
    <ToggleGroup
      aria-label="Thème"
      variant="outline"
      spacing={0}
      value={[theme]}
      onValueChange={(value: string[]) => {
        const next = value[0]
        if (!isTheme(next)) return
        setTheme(next)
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
  const { setTheme } = useTheme()

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Basculer le thème clair / sombre"
      onClick={() =>
        setTheme(
          document.documentElement.classList.contains("dark") ? "light" : "dark"
        )
      }
    >
      <SunIcon aria-hidden className="dark:hidden" />
      <MoonIcon aria-hidden className="hidden dark:block" />
    </Button>
  )
}
