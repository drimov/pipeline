import { TanStackDevtools } from "@tanstack/react-devtools"
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  useRouterState
} from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"

import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { AppShell } from "@/routes/-components/app-shell"
import { ThemeIconToggle } from "@/routes/-components/theme-toggle"
import { getNavigationCounts } from "@/services/person.functions"

import appCss from "@/styles.css?url"

const pagesWithoutShell = ["/connexion", "/design-system"]

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: "utf-8"
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1"
      },
      {
        title: "Pipeline"
      }
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss
      }
    ]
  }),
  loader: () => getNavigationCounts(),
  shellComponent: RootDocument,
  component: RootLayout
})

function RootLayout() {
  const counts = Route.useLoaderData()
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  })

  if (pagesWithoutShell.includes(pathname))
    return (
      <>
        <div className="fixed top-3 right-3 z-50">
          <ThemeIconToggle />
        </div>
        <Outlet />
      </>
    )

  return (
    <AppShell
      counts={counts}
      defaultType={pathname.startsWith("/clients") ? "client" : "prospect"}
    >
      <Outlet />
    </AppShell>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeProvider defaultTheme="system" storageKey="theme">
          {children}
          <Toaster position="bottom-center" />
        </ThemeProvider>
        <TanStackDevtools
          config={{
            position: "bottom-right"
          }}
          plugins={[
            {
              name: "Tanstack Router",
              render: <TanStackRouterDevtoolsPanel />
            }
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}
