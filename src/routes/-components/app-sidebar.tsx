import { Link } from "@tanstack/react-router"
import { KanbanSquareIcon } from "lucide-react"
import type { ReactNode } from "react"

export function AppSidebar({ children }: { children?: ReactNode }) {
  return (
    <aside className="flex w-full flex-col gap-8 border-b border-sidebar-border bg-sidebar px-4 py-8 text-sidebar-foreground md:sticky md:top-0 md:h-dvh md:w-70 md:shrink-0 md:border-r md:border-b-0">
      <div className="flex flex-col gap-1.5 px-3">
        <span className="font-serif text-4xl leading-none italic">
          Pipeline
        </span>
        <span className="text-xs text-muted-foreground">Mini CRM</span>
      </div>
      <nav aria-label="Navigation principale">
        <ul className="flex flex-col gap-1">
          <li>
            <Link
              to="/"
              activeOptions={{ exact: true }}
              className="flex min-h-11 items-center gap-3 rounded-full px-3 text-sm hover:bg-sidebar-accent data-[status=active]:bg-sidebar-accent data-[status=active]:font-medium"
            >
              <KanbanSquareIcon aria-hidden className="size-4.5" />
              Kanban
            </Link>
          </li>
        </ul>
      </nav>
      {children}
    </aside>
  )
}
