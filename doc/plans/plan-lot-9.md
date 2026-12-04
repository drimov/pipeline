# Lot 9 · Voir qui appeler aujourd'hui

Issue: #19. Branch: `lots/8-12`, after Lot 8 (`a766627`).

## Scope

- Screens (already coded by the mockups): Today (groups « En retard » then « Aujourd’hui », « Fait », « Fait ✓ », « Demain », progress counter), person panel (history).
- No new entity wired: Person and HistoryEntry are on SQLite since Lot 2.
- The service (`getToday`, `markDone`, `undoDone`, `postpone`), the Today screen and the local day (`DateTime.layerCurrentZoneLocal` in `runtime.ts`: the server runs in the user's time zone) already exist. Missing:
  1. **Atomicity of « Fait »**: `markDone` updates the person, then writes the call entry with a separate `history.create`, outside the transaction.
  2. **Atomicity of the undo**: `undoDone` reopens the follow-up, then removes the call entry with a separate `history.remove`.
  3. **Proofs**: no e2e of the lot; no service proof of the day after « Fait » with a new follow-up; no proof that each action is one write.

## Data layer

- `PersonRepository.update(id, patch, entry, signature, removedEntryId)`: the optional fifth argument deletes that history entry of the person in the same `db.transaction()`. Fake updated the same way. No schema change, no migration.
- Contract test first (fake and Drizzle), `person.repository.test.ts`: « modifie une personne et retire une de ses entrées d'historique ensemble ».

## Service layer

- Tests first, `person.service.test.ts`, block « PersonService · Aujourd'hui »:
  - « Fait clôture la relance et note l'appel en une seule écriture ».
  - « annuler Fait rouvre la relance et retire l'appel en une seule écriture ».
  - « Demain reporte la relance en une seule écriture ».
  - « le lendemain de Fait, la personne n'est plus dans Aujourd'hui sauf nouvelle relance ».
- `markDone` passes the call entry to `people.update`; `undoDone` finds today's call entry, then one `people.update` with its id.
- « Demain » writes no history entry: INTENT's history lists call notes and stage, signature, project finished, refusal, archiving and restoring events, not a postponement.

## Presentation layer

- No change expected: the Today screen already orders the groups, greys a done row (`opacity-45`), hides « Demain » and offers « Fait ✓ ».
- New jsdom test in `today-screen.test.tsx`: « le groupe « En retard » vient avant « Aujourd’hui » ».

## End-to-end (`e2e/lot-9.spec.ts`)

- People are created with a follow-up « Aujourd’hui » through the dialog; an overdue follow-up or « the next day » is obtained by moving that person's dates back in the e2e database (`e2e/move-back.ts`, node:sqlite on `e2e/.data/e2e.db`), so no date is computed from the wall clock.
- Midnight: each test first waits out the last minute before local midnight, so a run never sees the day change between two steps (a lot-8 run crossed midnight and failed).

## Acceptance criteria → tests

| Criterion                                                       | Tests                                                                                                                                                                                                                                                               |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overdue first, then today                                       | Service (existing): « liste les relances en retard puis celles du jour … ». jsdom: « le groupe « En retard » vient avant « Aujourd’hui » ». e2e: « les relances en retard viennent avant celles du jour ».                                                          |
| « Fait » greys, adds the call, hides « Demain »; undo re-allows | Data: « … retire une de ses entrées d'historique ensemble » (fake, Drizzle). Service: « Fait … en une seule écriture », « annuler Fait … en une seule écriture ». e2e: « « Fait » grise la ligne, note l’appel et retire « Demain » ; l’annuler le rend possible ». |
| The day after « Fait », gone unless a new follow-up             | Service: « le lendemain de Fait … sauf nouvelle relance ». e2e: « le lendemain de « Fait », la personne n’est plus dans Aujourd’hui sauf nouvelle relance ».                                                                                                        |
| « Demain » removes the row                                      | Service: « Demain reporte la relance en une seule écriture ». e2e: « « Demain » retire la ligne d’Aujourd’hui, même après rechargement ».                                                                                                                           |
| « Today » is the local day                                      | Service (existing): « suit le jour local de l'utilisateur, pas le jour UTC ». e2e: « Aujourd’hui affiche le jour local ».                                                                                                                                           |
| Lot rule: phone, tablet, desktop; reload                        | e2e: Today with a done row, without horizontal page scroll at 375, 768 and 1280 px; reload kept in the « Fait » and « Demain » tests.                                                                                                                               |

## Verification

`vp check`, `vp test` (100% on services), `vp run test:e2e`. One commit `feat(lot-9): Voir qui appeler aujourd'hui`. No push, no PR.
