# Lot 11 · Consulter le tableau de bord

Issue: #21. Branch: `lot-11` (worktree, in parallel with lots 8, 10 and 12).

## Scope

- Screen (already coded by the mockups, on real data since lots 2 and 6): Tableau de bord, tabs « Le mois », « Ce qui marche », « L’année » (`?vue=`).
- No new entity wired: Person, HistoryEntry and Signature are on SQLite since Lot 6.
- Checked against INTENT.md (dashboard: three tabs over the current calendar year; signing rate = signed ÷ (signed + refused), abandoned client projects count as refusals):
  - `getDashboard` already computes every figure of the three tabs over the current calendar year, from the signatures and the refusal entries (« Pas intéressé » and « Projet abandonné ») of the year, archived people included.
  - Missing: on « Ce qui marche », the amount signed and the rate per source only exist inside the chart (`aria-hidden`); the accessible list and the tooltip of each source give neither. Fix: the source line reads « Salon : 1 500 € signés, 1 signature sur 2 réponses (50 %), 1 prospect en cours ».
  - Missing proofs: no service test of a refusal through `dropProject` changing the dashboard, no screen test of the rate, the per-source rate, the average, best month and months without signature, no e2e of the lot.

## Data layer

No change, no migration.

## Service layer

No code change expected. Test first, `dashboard.service.test.ts`:

- « « Pas intéressé » et « Projet abandonné » comptent comme refus dans le taux, la source et le motif ».

## Presentation layer

- `sources-view.tsx`: the line of each source (accessible list and tooltip) gives the amount signed, signatures over responses and the rate.
- Tests first, `dashboard-screen.test.tsx`:
  - « montre sur « Le mois » le taux de signature de l'année, refus compris ».
  - « donne sur « Ce qui marche » le montant signé et le taux de chaque source, puis les refus par motif ».
  - « montre sur « L'année » la moyenne, le meilleur mois et les mois sans signature ».

## Acceptance criteria → tests

| Criterion                                                                           | Tests                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| « Le mois »: amount signed, at stake, overdue follow-ups, signing rate of the year  | Service: « calcule les chiffres du mois… » (existing). jsdom: « montre le mois… » (existing), new « … taux de signature de l'année, refus compris ». e2e `lot-11.spec.ts`: « « Le mois » montre le signé du mois, … ».                   |
| « Ce qui marche »: amount signed and rate per source, refusals per reason           | Service: existing. jsdom: new « donne sur « Ce qui marche » le montant signé et le taux de chaque source… ». e2e: « « Ce qui marche » montre le montant signé et le taux par source… ».                                                  |
| « L’année »: total, amount per month, average, best month, months without signature | Service: existing. jsdom: « montre l'année… » (existing), new « … la moyenne, le meilleur mois et les mois sans signature ». e2e: « « L’année » montre le total, … » (with reload).                                                      |
| A project signed or refused → the figures changed when coming back                  | Service: « une signature dont la date change… » (existing), new « « Pas intéressé » et « Projet abandonné » comptent comme refus… ». e2e: the « Le mois » (signature) and « Ce qui marche » (refusal) tests, back through the menu link. |
| Lot rule: phone, tablet, desktop                                                    | e2e: the three tabs without horizontal page scroll at 375, 768 and 1280 px.                                                                                                                                                              |

Overdue follow-up in e2e: a prospect added with a follow-up dated yesterday (« Choisir une date… »).

## Verification

`vp check`, `vp test` (100% on services), `E2E_PORT=3120 vp run test:e2e`. One commit `feat(lot-11): Consulter le tableau de bord`. No push, no PR.
