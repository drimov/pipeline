# Lot 4 · Modifier une personne

Issue: #14. Branch: `lot-4` from `lot-3`.

## Scope

- Screens (already coded by the mockups): person panel (« Modifier » button), edit form (`PersonFormDialog` in `edit` mode: same fields and rules as creation, without type and first follow-up).
- No new entity wired. Person and HistoryEntry are on SQLite since Lot 2.
- The service (`editDetails`, `findDuplicate` with `excludeId`), the validator (`PersonDetailsInput`) and the screens already implement the lot. Two things are missing:
  1. **Atomicity**: `create` and `editDetails` write the person, then its history entry, through two repositories and two queries without a transaction. The data rule wants multi-query writes in `db.transaction()`.
  2. **Proofs**: no screen test of the edit form, no e2e of the edit path.

## Data layer (`src/data/`)

1. Contract tests first (red), in `__tests__/person.repository.test.ts`, over the fake and Drizzle:
   - « crée une personne avec son entrée d'historique »: `create(person, entry)` returns the person; the history repository lists the entry for that person.
   - « modifie une personne avec son entrée d'historique »: `update(id, patch, entry)` returns the updated person and the entry is listed.
   - Drizzle only: « n'écrit ni la personne ni la modification si l'entrée d'historique échoue » (an entry that breaks a `NOT NULL` constraint: no person created, the update rolled back).
2. `history-entry.repository.ts`: `PersonEntry = Omit<NewHistoryEntry, "personId">`.
3. `person.repository.ts`: `create(input, entry?)` and `update(id, patch, entry?)`. Drizzle: one `db.transaction()` (synchronous, as `node:sqlite` requires) writes the person row and the entry. Fake: `createInMemoryPersonRepository(history, rows)` writes the entry into the history fake it is given (a fake cannot import another fake: lint rule).
4. No schema change, no migration.

## Service layer

- Test first (red), `person.service.test.ts`: « ajoute la personne et son entrée « Ajouté » en une seule écriture » and « modifie les coordonnées et leur entrée d'historique en une seule écriture » (the person repository receives the entry).
- `create` and `editDetails` pass their history entry to `people.create` / `people.update` instead of calling `history.create` afterwards.
- `person-fixtures.ts`: the person fake is wired to the history fake.
- Other multi-write actions (stage change, project finished, refusal, Done, archive, restore) keep their two writes: they belong to Lots 5 to 8, which can use the same `entry` parameter. Flagged, not coded here.

## Presentation layer

No change expected. New jsdom tests in `shell.test.tsx` (« Fiche d'une personne »):

- « Modifier » opens the form pre-filled; a new phone is saved through `editPersonDetails`.
- Emptying phone and email shows « Indique au moins un téléphone ou un email. » and sends nothing.
- The person's own phone, email and name raise no duplicate warning; another person's phone does.

## Acceptance criteria → tests

| Criterion                                                                | Tests                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New phone saved → shown everywhere, « Coordonnées modifiées » in history | Service: « modifie les coordonnées et le note dans l'historique », new « … en une seule écriture ». Data: new contract tests. jsdom: new « enregistre un nouveau téléphone ». e2e `lot-4.spec.ts`: « un nouveau téléphone apparaît partout et « Coordonnées modifiées » est ajouté à l'historique » (panel, Today row, Prospects). |
| Emptying phone and email → refused                                       | Validator: « valide les coordonnées modifiées avec la même règle de contact ». jsdom: new « refuse de vider téléphone et email ». e2e: « vider téléphone et email est refusé ».                                                                                                                                                    |
| Own details → no duplicate warning on itself                             | Service: « repère un doublon … » (`excludeId`). jsdom: new « ne signale pas la personne elle-même comme doublon ». e2e: « ses propres coordonnées ne déclenchent aucun avertissement de doublon ».                                                                                                                                 |
| Saved edit → kept after reload                                           | Data: contract tests + « relit la personne après réouverture de la base ». e2e: « une modification enregistrée est conservée après rechargement ».                                                                                                                                                                                 |
| Lot rule: phone, tablet, desktop                                         | e2e: « sur téléphone, tablette et ordinateur, le formulaire de modification tient sans défilement horizontal ».                                                                                                                                                                                                                    |

## Open question

`editDetails` keeps the previous « Client depuis » when the field is emptied (existing test « modifie les coordonnées … » asserts it), while INTENT.md says edits follow the creation rules, where an empty field means « Client existant ». Left as is; to confirm.

## Verification

`vp check`, `vp test` (100% on services), `vp run test:e2e`. One commit `feat(lot-4): Modifier une personne`. No push, no PR.
