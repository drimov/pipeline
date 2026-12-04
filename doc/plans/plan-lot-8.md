# Lot 8 · Planifier et modifier une relance

Issue: #18. Branch: `lots/8-12` from `lot-7`.

## Scope

- Screens (already coded by the mockups): person panel (« Prochaine action » with « Modifier », « + Planifier une relance » / « Modifier la relance », « Sans relance » / « Garder la relance actuelle », reason, quick due dates, date, optional time, « Compte rendu de l’appel »), Prospects and Clients lists (« Prochaine relance » column), Today.
- No new entity wired: Person and HistoryEntry are on SQLite since Lot 2.
- The service (`savePerson` with `followUpReason`, `followUpDate`, `followUpTime`, `note`), the validator (reason and date required together, time format) and the panel already plan, edit and pre-fill a follow-up. Missing:
  1. **Call report at the top of the history**: `savePerson` logs the note first, then writes the stage-change entry, so a note saved together with a stage change lands second, not at the top.
  2. **Atomicity**: the note is written by a separate `history.create`, outside the person update's transaction.
  3. **Landmark**: the « Prochaine action » box has no accessible name, so its « Modifier » cannot be told apart from the contact details' « Modifier ».
  4. **Proofs**: no e2e of the lot, no screen test of planning or of the pre-filled edit.

## Data layer

- `PersonRepository.update(id, patch, entry, signature)`: `entry` also accepts a list of entries, written in order in the same `db.transaction()` (the last one is the newest). Fake updated the same way. No schema change, no migration.
- Contract test first (fake and Drizzle), `person.repository.test.ts`: « modifie une personne avec plusieurs entrées d'historique, la dernière en tête ».

## Service layer

- Tests first (red), `person.service.test.ts`, new block « PersonService · Relance et compte rendu »:
  - « planifie une relance pour demain, visible dans la fiche et dans les listes ».
  - « le compte rendu passe en tête de l'historique, même avec un changement d'étape ».
  - « écrit la fiche, l'étape et le compte rendu en une seule écriture ».
- `savePerson` builds the stage entry then the note entry and passes both to one `people.update`.

## Presentation layer

- « Prochaine action » becomes a `section` labelled by its heading (as « Historique »).
- New jsdom tests in `shell.test.tsx` (« Fiche d'une personne »):
  - « planifie une relance pour demain avec Enregistrer ».
  - « « Modifier » sur la prochaine action préremplit motif, date et heure, et garde le motif ».

## Acceptance criteria → tests

| Criterion                                                       | Tests                                                                                                                                                                                                                             |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Follow-up planned for tomorrow, saved → in the panel and lists  | Service: « planifie une relance pour demain … ». jsdom: « planifie une relance pour demain avec Enregistrer ». e2e `lot-8.spec.ts`: « une relance planifiée pour demain apparaît dans la fiche et dans les listes ».              |
| « Modifier » on the next action → reason, date, time pre-filled | jsdom: « « Modifier » sur la prochaine action préremplit … ». e2e: « « Modifier » sur la prochaine action préremplit motif, date et heure ».                                                                                      |
| Call report saved → at the top of the history                   | Data: « … plusieurs entrées d'historique, la dernière en tête » (fake, Drizzle). Service: « le compte rendu passe en tête … », « … en une seule écriture ». e2e: « un compte rendu enregistré apparaît en tête de l'historique ». |
| Follow-up planned, reload → kept                                | e2e: « une relance planifiée est conservée après rechargement ».                                                                                                                                                                  |
| Lot rule: phone, tablet, desktop                                | e2e: panel with planning open and Prospects with the follow-up, without horizontal page scroll at 375, 768 and 1280 px.                                                                                                           |

## Verification

`vp check`, `vp test` (100% on services), `vp run test:e2e`. One commit `feat(lot-8): Planifier et modifier une relance`. No push, no PR.
