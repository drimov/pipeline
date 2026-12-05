import tailwindcss from "@tailwindcss/vite"
import { devtools } from "@tanstack/devtools-vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig, lazyPlugins } from "vite-plus"

const config = defineConfig({
  // doc/visuels mirrors the published design canvases byte for byte.
  fmt: {
    printWidth: 80,
    semi: false,
    trailingComma: "none",
    sortImports: true,
    sortTailwindcss: {
      stylesheet: "./src/styles.css",
      functions: ["cn", "cva"]
    },
    ignorePatterns: ["src/routeTree.gen.ts", "doc/visuels/**", "drizzle/**"]
  },
  lint: {
    ignorePatterns: ["src/routeTree.gen.ts"],
    plugins: [
      "typescript",
      "unicorn",
      "oxc",
      "import",
      "react",
      "jsx-a11y",
      "node"
    ],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      eqeqeq: "error",
      "unicorn/filename-case": ["error", { case: "kebabCase" }],
      "no-console": ["warn", { allow: ["error"] }],
      "typescript/no-explicit-any": "error",
      "typescript/no-non-null-assertion": "error",
      "typescript/consistent-type-imports": "error",
      "typescript/no-floating-promises": "error",
      "typescript/no-misused-promises": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "typescript/no-deprecated": "error",
      "import/no-cycle": "error",
      "import/no-relative-parent-imports": "error",
      "react/jsx-key": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "react/set-state-in-effect": "error",
      "react/no-deriving-state-in-effects": "error",
      "jsx-a11y/alt-text": "error",
      "jsx-a11y/label-has-associated-control": [
        "error",
        {
          labelComponents: ["Label"],
          controlComponents: ["Input", "Textarea", "SelectTrigger"]
        }
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@tanstack/react-start",
              importNames: [
                "createServerFn",
                "createMiddleware",
                "createServerOnlyFn"
              ],
              message:
                "Server functions and middleware only in *.functions.ts files (see .claude/rules/naming.md)."
            },
            {
              name: "effect",
              importNames: ["Schema"],
              message:
                "Effect Schema only in *.validator.ts files (see .claude/rules/validation.md)."
            }
          ],
          patterns: [
            {
              group: ["@libsql/client"],
              message:
                "Import forbidden by the layered architecture (see .claude/rules/)."
            },
            {
              group: ["@/data/*.repository.fake", "./*.repository.fake"],
              message:
                "In-memory fakes are for tests only (see .claude/rules/data.md)."
            }
          ]
        }
      ]
    },
    overrides: [
      {
        files: ["src/routes/**", "src/components/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "@tanstack/react-start",
                  importNames: [
                    "createServerFn",
                    "createMiddleware",
                    "createServerOnlyFn"
                  ],
                  message:
                    "Server functions and middleware only in *.functions.ts files (see .claude/rules/naming.md)."
                },
                {
                  name: "effect",
                  importNames: ["Schema"],
                  message:
                    "Effect Schema only in *.validator.ts files (see .claude/rules/validation.md)."
                }
              ],
              patterns: [
                {
                  group: ["@libsql/client", "@/data/*"],
                  message:
                    "Import forbidden by the layered architecture (see .claude/rules/)."
                },
                {
                  group: ["@/services/*.service"],
                  allowTypeImports: true,
                  message:
                    "Only types from services: call them through *.functions (see .claude/rules/presentation.md)."
                }
              ]
            }
          ],
          // Colors come from theme classes only: no inline style.
          "react/forbid-dom-props": ["error", { forbid: ["style"] }],
          // Native elements that have a shadcn component in src/components/ui/.
          "react/forbid-elements": [
            "error",
            {
              forbid: [
                "button",
                "input",
                "select",
                "textarea",
                "label",
                "dialog",
                "progress",
                "table"
              ]
            }
          ],
          "node/no-process-env": "error",
          "no-restricted-properties": [
            "error",
            {
              object: "Effect",
              property: "runPromise",
              message: "Effects run through the services runtime only."
            },
            {
              object: "Effect",
              property: "runSync",
              message: "Effects run through the services runtime only."
            }
          ]
        }
      },
      {
        files: ["src/services/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "@tanstack/react-start",
                  importNames: [
                    "createServerFn",
                    "createMiddleware",
                    "createServerOnlyFn"
                  ],
                  message:
                    "Server functions and middleware only in *.functions.ts files (see .claude/rules/naming.md)."
                },
                {
                  name: "effect",
                  importNames: ["Schema"],
                  message:
                    "Effect Schema only in *.validator.ts files (see .claude/rules/validation.md)."
                }
              ],
              patterns: [
                {
                  group: [
                    "@libsql/client",
                    "@/data/db",
                    "@/components/*",
                    "@/routes/*"
                  ],
                  message:
                    "Import forbidden by the layered architecture (see .claude/rules/)."
                },
                {
                  group: ["@/data/*.repository.fake", "@/data/fakes/*"],
                  message:
                    "In-memory fakes and seeds are for tests only (see .claude/rules/data.md)."
                }
              ]
            }
          ],
          "no-restricted-globals": [
            "error",
            {
              name: "Date",
              message: "Get the current date from Effect's clock (DateTime)."
            }
          ],
          "node/no-process-env": "error",
          "no-restricted-properties": [
            "error",
            {
              object: "Effect",
              property: "runPromise",
              message: "Effects run through the services runtime only."
            },
            {
              object: "Effect",
              property: "runSync",
              message: "Effects run through the services runtime only."
            }
          ]
        }
      },
      // The runtime is the one place that runs effects.
      {
        files: ["src/services/runtime.ts"],
        rules: { "no-restricted-properties": "off" }
      },
      {
        files: ["src/services/*.functions.ts"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "effect",
                  importNames: ["Schema"],
                  message:
                    "Effect Schema only in *.validator.ts files (see .claude/rules/validation.md)."
                }
              ],
              patterns: [
                {
                  group: [
                    "@libsql/client",
                    "@/data/db",
                    "@/components/*",
                    "@/routes/*"
                  ],
                  message:
                    "Import forbidden by the layered architecture (see .claude/rules/)."
                },
                {
                  group: ["@/data/*.repository.fake", "@/data/fakes/*"],
                  message:
                    "In-memory fakes and seeds are for tests only (see .claude/rules/data.md)."
                }
              ]
            }
          ]
        }
      },
      {
        files: ["src/services/*.validator.ts"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "@tanstack/react-start",
                  importNames: [
                    "createServerFn",
                    "createMiddleware",
                    "createServerOnlyFn"
                  ],
                  message:
                    "Server functions and middleware only in *.functions.ts files (see .claude/rules/naming.md)."
                }
              ],
              patterns: [
                {
                  group: [
                    "@libsql/client",
                    "@/data/db",
                    "@/components/*",
                    "@/routes/*"
                  ],
                  message:
                    "Import forbidden by the layered architecture (see .claude/rules/)."
                },
                {
                  group: ["@/data/*.repository.fake", "@/data/fakes/*"],
                  message:
                    "In-memory fakes and seeds are for tests only (see .claude/rules/data.md)."
                }
              ]
            }
          ]
        }
      },
      {
        files: ["src/data/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "@tanstack/react-start",
                  importNames: [
                    "createServerFn",
                    "createMiddleware",
                    "createServerOnlyFn"
                  ],
                  message:
                    "Server functions and middleware only in *.functions.ts files (see .claude/rules/naming.md)."
                },
                {
                  name: "effect",
                  importNames: ["Schema"],
                  message:
                    "Effect Schema only in *.validator.ts files (see .claude/rules/validation.md)."
                }
              ],
              patterns: [
                {
                  group: ["@/services/*", "@/components/*", "@/routes/*"],
                  message:
                    "Import forbidden by the layered architecture (see .claude/rules/)."
                },
                {
                  group: ["@/data/*.repository.fake", "./*.repository.fake"],
                  message:
                    "In-memory fakes are for tests only (see .claude/rules/data.md)."
                }
              ]
            }
          ]
        }
      },
      {
        files: ["**/__tests__/**"],
        rules: {
          "no-restricted-globals": "off",
          "no-restricted-properties": "off",
          "typescript/no-non-null-assertion": "off"
        }
      },
      {
        files: ["src/data/__tests__/**"],
        rules: { "no-restricted-imports": "off" }
      },
      // Service tests build their repositories from the in-memory fakes.
      {
        files: ["src/services/__tests__/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                {
                  group: [
                    "@libsql/client",
                    "@/data/db",
                    "@/components/*",
                    "@/routes/*"
                  ],
                  message:
                    "Import forbidden by the layered architecture (see .claude/rules/)."
                }
              ]
            }
          ]
        }
      },
      {
        files: ["src/routes/**/__tests__/**", "src/components/**/__tests__/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "@tanstack/react-start",
                  importNames: [
                    "createServerFn",
                    "createMiddleware",
                    "createServerOnlyFn"
                  ],
                  message:
                    "Server functions and middleware only in *.functions.ts files (see .claude/rules/naming.md)."
                },
                {
                  name: "effect",
                  importNames: ["Schema"],
                  message:
                    "Effect Schema only in *.validator.ts files (see .claude/rules/validation.md)."
                }
              ],
              patterns: [
                {
                  group: ["@libsql/client", "@/data/db", "@/data/*.repository"],
                  message:
                    "Import forbidden by the layered architecture (see .claude/rules/)."
                }
              ]
            }
          ]
        }
      },
      {
        files: ["src/components/ui/**"],
        rules: { "react/forbid-elements": "off" }
      },
      // chart.tsx is kept as generated by shadcn: its style props carry the chart colors as CSS variables.
      {
        files: ["src/components/ui/chart.tsx"],
        rules: {
          "react/forbid-dom-props": "off",
          eqeqeq: "off",
          "typescript/restrict-template-expressions": "off"
        }
      },
      // The Base UI Label is a bare <label> receiving htmlFor through props; call sites are checked via labelComponents.
      {
        files: ["src/components/ui/label.tsx"],
        rules: { "jsx-a11y/label-has-associated-control": "off" }
      }
    ],
    options: { typeAware: true, typeCheck: true }
  },
  test: {
    // Tests never touch the development database: the app layers open a throwaway one.
    env: { TURSO_DATABASE_URL: ":memory:" },
    coverage: {
      provider: "v8",
      include: ["src/services/**/*.service.ts"],
      thresholds: { 100: true }
    },
    projects: [
      {
        test: {
          name: "node",
          include: ["src/**/__tests__/**/*.test.ts"],
          environment: "node",
          // libSQL's native driver keeps a closed database file locked until garbage collection, and Windows refuses to delete a locked file.
          execArgv: ["--expose-gc"]
        }
      },
      {
        test: {
          name: "dom",
          include: ["src/**/__tests__/**/*.test.tsx"],
          environment: "jsdom",
          setupFiles: ["src/test-setup.ts"]
        }
      }
    ]
  },
  // The end-to-end runs write databases and traces under e2e/ continuously: watching them slowed the dev server.
  server: { watch: { ignored: ["**/e2e/**"] } },
  resolve: { tsconfigPaths: true },
  plugins: lazyPlugins(() => [
    // The devtools server bus and console pipe answered any website: a cross-site request could rewrite src/routes/__root.tsx (security audit, December 2026).
    devtools({
      eventBusConfig: { enabled: false },
      consolePiping: { enabled: false }
    }),
    tailwindcss(),
    tanstackStart({ router: { routeFileIgnorePattern: "__tests__" } }),
    nitro({ preset: "vercel" }),
    viteReact()
  ])
})

export default config
