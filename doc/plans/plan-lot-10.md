# Lot 10 · Archiver et restaurer

Issue: #20. Branch: `lot-10`.

## Scope

- Screens (already coded by the mockups): person panel (« Archiver cette fiche », « Archivé · date » box with « Restaurer »), Prospects and Clients (filter « Archivés », « Archivé » badge in Prospects).
- No new entity wired: Person and HistoryEntry are on SQLite since Lot 6. No schema change, no migration (`archivedAt` and the `archived` / `restored` history kinds exist).
- The service (`archivePerson`, `restorePerson`, archived people left out of Today, the pipeline, the lists and the counters, kept in the dashboard figures), the server functions and the screens already implement the lot. Missing:
  1. **Atomicity**: `archivePerson` and `restorePerson` write the person, then their history entry, in two queries.
  2. **Proofs**: no test of the atomic write, of the counters and the pipeline columns once archived, of a restored person back at its stage, of the dashboard keeping an archived person's signatures and refusals, of the panel's archive and restore buttons, of the Clients « Archivés » filter, and no e2e of the lot.

## Data layer

No change: `PersonRepository.update(id, patch, entry)` writes the person and its entry in one `db.transaction()`.

## Service layer

- Tests first (red), `person.service.test.ts`:
  - « archiver écrit la fiche et son entrée « Archivé » en une seule écriture »: `people.update` called once with `{ archivedAt: today }` and the entry.
  - « restaurer écrit la fiche et son entrée « Restauré » en une seule écriture »: same with `{ archivedAt: null }`.
  - « une fiche archivée n'est plus comptée nulle part, puis revient à sa place une fois restaurée »: navigation counts, Today, pipeline column and list totals.
  - « archiver ou restaurer une fiche inconnue échoue sans rien écrire ».
- `dashboard.service.test.ts`: « compte toujours les signatures et refus d'une personne archivée ».
- `archivePerson` / `restorePerson` pass their entry to `people.update`.

## Presentation layer

No change expected. New jsdom tests:

- `shell.test.tsx` (« Fiche d'une personne »): « archive la fiche avec « Archiver cette fiche » », « une fiche archivée l'annonce et se restaure avec « Restaurer » ».
- `clients.test.tsx`: « montre un client archivé seulement avec le filtre Archivés » (Prospects already has its test).

## Acceptance criteria → tests

| Criterion                                                                     | Tests                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Archived person → out of Today, the pipeline and the lists, no longer counted | Service: « une fiche archivée n'est plus comptée nulle part … », « archiver écrit … en une seule écriture ». jsdom: « archive la fiche … ». e2e `lot-10.spec.ts`: « une personne archivée quitte Aujourd'hui, le pipeline et les listes, et n'est plus comptée » (nav counters, column count, list total). |
| « Archivés » filter shows them; restoring puts them back                      | Service: « … puis revient à sa place une fois restaurée », « restaurer écrit … en une seule écriture ». jsdom: « une fiche archivée … se restaure … », Clients « montre un client archivé seulement avec le filtre Archivés ». e2e: prospect back in Négociation, client back in Clients.                  |
| Archived person → signatures and refusals still count in the dashboard        | Service: « compte toujours les signatures et refus d'une personne archivée ». e2e: « les signatures et refus d'une personne archivée comptent toujours au tableau de bord ».                                                                                                                               |
| Lot rule: phone, tablet, desktop                                              | e2e: « Archivés » filter and archived panel without horizontal page scroll at 375, 768 and 1280 px.                                                                                                                                                                                                        |

## Verification

`vp check`, `vp test` (100% on services), `E2E_PORT=3110 vp run test:e2e` (port made configurable through `E2E_PORT` so lots run in parallel). One commit `feat(lot-10): Archiver et restaurer`. No push, no PR.
