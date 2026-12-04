import { TanStackDevtools } from "@tanstack/react-devtools"
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  redirect,
  useRouter,
  useRouterState
} from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"

import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { signOut } from "@/lib/auth-client"
import { AppShell } from "@/routes/-components/app-shell"
import { ThemeIconToggle } from "@/routes/-components/theme-toggle"
import { getAuthState } from "@/services/auth.functions"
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
  beforeLoad: async ({ location }) => {
    const auth = await getAuthState()
    const mustSignIn = auth.required && !auth.signedIn
    const onSignInPage = location.pathname.startsWith("/connexion")
    if (mustSignIn && !onSignInPage) throw redirect({ to: "/connexion" })
    if (!mustSignIn && onSignInPage) throw redirect({ to: "/" })
    return { auth }
  },
  loader: ({ context }) =>
    context.auth.required && !context.auth.signedIn
      ? null
      : getNavigationCounts(),
  shellComponent: RootDocument,
  component: RootLayout
})

function RootLayout() {
  const counts = Route.useLoaderData()
  const { auth } = Route.useRouteContext()
  const router = useRouter()
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  })

  if (pagesWithoutShell.includes(pathname) || !counts)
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
      onSignOut={
        auth.required
          ? () =>
              void signOut()
                .then(() => router.invalidate())
                .then(() => router.navigate({ to: "/connexion" }))
          : undefined
      }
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
