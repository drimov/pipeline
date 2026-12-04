import { Link, useNavigate, useRouter } from "@tanstack/react-router"
import {
  CalendarCheckIcon,
  ChartColumnIcon,
  KanbanSquareIcon,
  LogOutIcon,
  PlusIcon,
  UserSearchIcon,
  UsersIcon
} from "lucide-react"
import { useState, type ReactNode } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { PersonFormDialog } from "@/routes/-components/person-form-dialog"
import { ThemeChoice, ThemeIconToggle } from "@/routes/-components/theme-toggle"
import {
  createPerson,
  editPersonDetails,
  findDuplicate
} from "@/services/person.functions"
import type { NavigationCounts, PersonType } from "@/services/person.service"

const links = [
  {
    to: "/",
    label: "Aujourd’hui",
    icon: CalendarCheckIcon,
    count: (counts: NavigationCounts) => counts.todayRemaining,
    accent: true
  },
  {
    to: "/pipeline",
    label: "Pipeline",
    icon: KanbanSquareIcon,
    count: (counts: NavigationCounts) => counts.openDeals,
    accent: false
  },
  {
    to: "/prospects",
    label: "Prospects",
    icon: UserSearchIcon,
    count: (counts: NavigationCounts) => counts.prospects,
    accent: false
  },
  {
    to: "/clients",
    label: "Clients",
    icon: UsersIcon,
    count: (counts: NavigationCounts) => counts.clients,
    accent: false
  },
  {
    to: "/tableau-de-bord",
    label: "Tableau de bord",
    icon: ChartColumnIcon,
    count: () => null,
    accent: false
  }
] as const

function SignOutIconButton({ onSignOut }: { onSignOut: () => void }) {
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Se déconnecter"
      onClick={onSignOut}
    >
      <LogOutIcon aria-hidden />
    </Button>
  )
}

export function AppShell({
  counts,
  defaultType = "prospect",
  onSignOut,
  children
}: {
  counts: NavigationCounts
  defaultType?: PersonType
  onSignOut?: () => void
  children: ReactNode
}) {
  const router = useRouter()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <header className="sticky top-0 z-30 border-b border-sidebar-border bg-sidebar text-sidebar-foreground sm:flex sm:items-center sm:gap-4 sm:px-4 sm:py-3 lg:h-dvh lg:w-70 lg:shrink-0 lg:flex-col lg:items-stretch lg:gap-8 lg:border-r lg:border-b-0 lg:px-4 lg:py-8">
        <div className="flex items-center justify-between px-4 py-2.5 sm:hidden">
          <span className="font-serif text-2xl leading-none italic">
            Pipeline
          </span>
          <div className="flex items-center gap-2">
            <ThemeIconToggle />
            {onSignOut && <SignOutIconButton onSignOut={onSignOut} />}
          </div>
        </div>
        <div className="hidden flex-col gap-1.5 sm:flex lg:px-3">
          <span className="font-serif text-2xl leading-none italic lg:text-4xl">
            Pipeline
          </span>
          <span className="hidden text-xs text-muted-foreground lg:block">
            Prospection et clients
          </span>
        </div>
        <nav
          aria-label="Navigation principale"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-sidebar-border bg-sidebar sm:static sm:min-w-0 sm:flex-1 sm:overflow-x-auto sm:border-0 sm:bg-transparent"
        >
          <ul className="grid grid-cols-5 sm:flex sm:gap-1 lg:flex-col">
            {links.map(({ to, label, icon: Icon, count, accent }) => {
              const value = count(counts)
              return (
                <li key={to} className="min-w-0 sm:shrink-0">
                  <Link
                    to={to}
                    activeOptions={{ exact: to === "/", includeSearch: false }}
                    className="flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-center text-[0.6875rem] leading-tight hover:bg-sidebar-accent data-[status=active]:bg-sidebar-accent data-[status=active]:font-medium sm:min-h-11 sm:flex-row sm:gap-2 sm:rounded-full sm:px-3 sm:text-sm sm:whitespace-nowrap lg:justify-between"
                  >
                    <span className="flex flex-col items-center gap-0.5 sm:flex-row sm:gap-2">
                      <Icon aria-hidden className="size-5 sm:size-4" />
                      {label}
                    </span>
                    {value !== null && (
                      <span
                        className={
                          accent
                            ? "font-mono text-[0.6875rem] text-ring sm:text-xs"
                            : "font-mono text-[0.6875rem] text-muted-foreground sm:text-xs"
                        }
                      >
                        {value}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <Button
          aria-label="Nouvelle personne"
          onClick={() => setAdding(true)}
          className="fixed right-4 bottom-20 z-40 size-14 rounded-full shadow-lg sm:right-6 sm:bottom-6 lg:static lg:mx-3 lg:h-11 lg:w-auto lg:rounded-none lg:font-medium lg:shadow-none"
        >
          <PlusIcon aria-hidden className="size-6 lg:size-4" />
          <span className="hidden lg:inline">Nouvelle personne</span>
        </Button>
        <div className="hidden items-center gap-2 sm:flex lg:hidden">
          <ThemeIconToggle />
          {onSignOut && <SignOutIconButton onSignOut={onSignOut} />}
        </div>
        <div className="hidden lg:mt-auto lg:flex lg:flex-col lg:gap-2 lg:px-3">
          <span className="font-mono text-xs tracking-wider text-muted-foreground uppercase italic">
            Thème
          </span>
          <ThemeChoice />
          {onSignOut && (
            <Button variant="outline" onClick={onSignOut} className="mt-2">
              <LogOutIcon aria-hidden />
              Se déconnecter
            </Button>
          )}
        </div>
      </header>
      <main className="flex min-w-0 flex-1 flex-col gap-8 px-4 pt-6 pb-40 sm:px-6 sm:pb-28 lg:px-12 lg:py-10">
        {children}
      </main>
      <PersonFormDialog
        mode={{ kind: "create", defaultType }}
        open={adding}
        onOpenChange={setAdding}
        onCreate={(data) => createPerson({ data })}
        onEdit={(data) => editPersonDetails({ data })}
        onFindDuplicate={(data) => findDuplicate({ data })}
        onOpenDuplicate={(duplicate) => {
          setAdding(false)
          void navigate({
            to: ".",
            search: (previous: Record<string, unknown>) => ({
              ...previous,
              personne: duplicate.id
            })
          })
        }}
        onSaved={async ({ id, type, followUp }) => {
          toast.success(
            followUp === "today"
              ? "Ajouté, à appeler aujourd’hui"
              : followUp === "none"
                ? "Ajouté, sans relance"
                : "Ajouté, relance planifiée"
          )
          await router.invalidate()
          await navigate({
            to:
              followUp === "today"
                ? "/"
                : type === "client"
                  ? "/clients"
                  : "/prospects",
            search: { personne: id }
          })
        }}
      />
    </div>
  )
}
