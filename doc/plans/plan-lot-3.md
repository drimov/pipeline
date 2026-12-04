# Lot 3 · Consulter les prospects et les clients

Issue: #13. Branch: `lot-3` from `lot-2`.

## Scope

- Screens (already coded by the mockups): Prospects, Clients, person panel (`PersonPanelSlot`: side panel on desktop, sheet below `lg`).
- No new entity wired: Person and HistoryEntry are on SQLite since Lot 2; « À savoir » is the `people.about` column. Signature stays in memory.
- The service (`listPeople`, `getPerson`, `save` with `about`) and the screens already implement the lot: the work is to check each criterion against INTENT.md, prove it with a test, and fix what a test shows missing.

## Data layer

No change. `about` is already a column; `person.repository.test.ts` proves an update is read back, including after reopening a file database.

## Service layer

- `listPeople`: sorted by nearest active follow-up, then by name (`fr` collation); search by name or company, accent and case insensitive; filters per type (Prospects: all, active, not interested, archived; Clients: all, with project, without project, archived).
- `getPerson`: history newest first; `save({ about })` stores the note, an empty note becomes `null`.
- Add the missing proof: Clients are sorted like Prospects (only Prospects had a sort test).

## Presentation layer

- `people-list.tsx`: the whole row opens the panel (`?personne=<id>`), the search is debounced into `?q=`, the filters into `?filtre=`.
- `person-panel.tsx`: contact details, stage, next action, « À savoir » textarea saved with « Enregistrer », dated history.
- Add the missing jsdom proofs: the panel shows each history entry with its date; editing « À savoir » enables « Enregistrer » and sends `about`.

## Acceptance criteria → tests

| Criterion                                                                   | Tests                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prospects with and without follow-up: nearest follow-up first, then by name | Service: « trie les prospects par relance la plus proche, puis par nom », new « trie les clients … ». jsdom: clients « garde l'ordre du service ». e2e `lot-3.spec.ts`: « les prospects sont triés par relance la plus proche, puis par ordre alphabétique ».               |
| Search « besson »: only matching people stay                                | Service: « cherche par nom ou entreprise, sans tenir compte des accents ». jsdom: clients « filtre par projet et cherche par nom ». e2e: « une recherche ne garde que les personnes correspondantes » (name and company, case-insensitive).                                 |
| Filters All / Active / Not interested, All / With project / Without project | Service: « filtre les prospects / les clients : … ». jsdom: prospects « filtre par état », clients « filtre par projet ». e2e: « les filtres de Prospects suivent l'état » and « les filtres de Clients suivent le projet » (the state is set through the panel and saved). |
| Click anywhere on a row → panel opens with its dated history                | jsdom: « ouvre la fiche en cliquant n'importe où sur la ligne » (Prospects, Clients), new « affiche l'historique daté ». e2e: « cliquer n'importe où sur une ligne ouvre la fiche avec son historique daté ».                                                               |
| « À savoir » edited and saved → kept after reload                           | Service: « enregistre note, à savoir, montant et relance planifiée ». jsdom: new « enregistre « À savoir » ». Data: « relit la personne après réouverture de la base ». e2e: « « À savoir » enregistré est conservé après rechargement ».                                   |
| Lot rule: phone, tablet, desktop                                            | e2e: « sur téléphone, tablette et ordinateur, la fiche tient sans défilement horizontal » (lists already covered by `lot-2.spec.ts`).                                                                                                                                       |

Note: the e2e runs on a fresh database (one per run); each test isolates its rows with a unique company searched for in the list.

## Verification

`vp check`, `vp test` (100% on services), `vp run test:e2e`. One commit `feat(lot-3): Consulter les prospects et les clients`. No push, no PR.
