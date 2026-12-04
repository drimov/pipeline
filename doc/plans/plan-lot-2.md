# Lot 2 · Ajouter une personne

Issue: #12. Branch: `lot-2` from `dev`.

## Scope

- Screens (already coded by the mockups): add form (shell, `PersonFormDialog`), Prospects, Clients, Today, Pipeline ("To contact" column).
- Entities wired to real data: **Person**, **HistoryEntry** (`wire-entity`). Signature stays in memory until Lot 6.
- `db:seed` script created: loads `src/data/fakes/person.seed.ts` and `history-entry.seed.ts` into `pipeline.db`.
- The service (`createPerson`, rules, validator) and the screens already implement the lot on in-memory data: they do not change. The old `records` table and its migrations are replaced.

## Data layer (`src/data/`)

1. Contract tests first (red), `describe.each` over the test fake and Drizzle on `openDatabase(":memory:")`:
   - `__tests__/person.repository.test.ts`: list in insertion order, get (unknown → `undefined`), create (returns an id, all fields kept, nulls kept), update (patch, empty patch returns the row, unknown id rejects), returned rows are copies. Drizzle only, file database: a person is read back after reopening the database.
   - `__tests__/history-entry.repository.test.ts`: create, list, `listByPerson` newest first (same date: last added first), remove. Drizzle only: deleting a person cascades to its history.
   - `__tests__/seed-database.test.ts`: seeding an empty database loads every seeded person and history entry; seeding twice does not duplicate.
   - `__tests__/repositories.test.ts` keeps only Signature (still in memory) and the seed consistency checks.
2. `schema.ts`: remove `records`; add `people` and `history_entries` (fields of the entity types; `id` as `crypto.randomUUID()`, `createdAt` as `integer({ mode: "timestamp_ms" })`, enums as `text({ enum })`, calendar dates as ISO text like today; `history_entries.personId` references `people.id` with `onDelete: "cascade"`). Enum lists move to `schema.ts`; validators and the dashboard service import them from there, since the repositories now import the database driver and validators run in the browser.
3. `person.repository.ts`, `history-entry.repository.ts`: types become `typeof <table>.$inferSelect`; `create<Name>Repository(db)` with Drizzle and `get<Name>Repository()` on `getDatabase()`; no seed import. Insertion order via SQLite `rowid` (the in-memory fake keeps insertion order; no column holds it).
4. `vp run db:generate`: new migration generated (creates `people` and `history_entries`, drops `records`); earlier migrations kept, never edited.
5. `seed-database.ts` (`seedDatabase(db, now)`: in one transaction, empties both tables then inserts the seeds) and `seed.ts` (script on the shared database). `package.json`: `"db:seed": "tsx src/data/seed.ts"` (`tsx` added as devDependency: Node alone cannot resolve the `@/` alias).

## Service layer

No change: `create` already validates, sets "To contact" / no project, the first follow-up and logs « Ajouté ». Existing tests in `person.service.test.ts` / `person.validator.test.ts` stay the unit proof; 100% coverage kept.

## Presentation layer

No change expected. `shell.test.tsx` already covers the form (refusal without phone/email, duplicate warning).

## Acceptance criteria → tests

| Criterion                                                                       | Tests                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prospect added → in Prospects and in « À contacter »                            | Service: « ajoute un prospect en « À contacter », sans relance par défaut ». jsdom: shell « refuse … puis l'ajoute dans Prospects ». e2e: `lot-2.spec.ts` « un prospect ajouté apparaît dans Prospects et dans « À contacter » ». |
| Existing client → Clients, no project, « Client depuis » or « Client existant » | Service: « ajoute un client existant sans projet, avec « Client depuis » ». e2e: « un client existant ajouté est dans Clients, sans projet » (with and without month).                                                            |
| No phone nor email → refused with a message                                     | Validator: « exige au moins un téléphone ou un email ». jsdom: shell. e2e: « sans téléphone ni email, l'ajout est refusé avec un message ».                                                                                       |
| « Pas de relance » → not in Today; « Aujourd'hui » → in Today                   | Service: « planifie la première relance : today » and the default case. e2e: « … pas dans Aujourd'hui ; avec Aujourd'hui, elle y est ».                                                                                           |
| Known phone / email / name → duplicate warning, not blocking                    | Service: « repère un doublon … ». jsdom: « prévient d'un doublon sans bloquer ». e2e: « un doublon est signalé sans bloquer l'ajout ».                                                                                            |
| Reload → still there, « Ajouté » in history                                     | Data: contract tests + « relit la personne après réouverture de la base ». e2e: « après rechargement, la personne est toujours là avec « Ajouté » dans son historique ».                                                          |
| Lot rule: phone, tablet, desktop                                                | e2e: form, Prospects, Clients, Today without horizontal page scroll at 375, 768 and 1280 px.                                                                                                                                      |

Note: e2e runs against a dev server whose in-memory repositories also survive a page reload, so the real persistence proof is the file-database data test; the e2e checks the browser → server function → database → browser path on a fresh database.

## Verification

`vp check`, `vp test` (100% on services), `vp run test:e2e`, `vp run db:seed` on a scratch database. One commit `feat(lot-2): Ajouter une personne`. No push, no PR.
