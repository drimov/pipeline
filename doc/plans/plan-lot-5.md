# Lot 5 · Faire avancer un projet

Issue: #15. Branch: `lot-5` from `lot-4`.

## Scope

- Screens (already coded by the mockups): Pipeline (columns, cards, drag and drop, arrows, filters, sort, phone tabs), person panel (stage, amount, « Enregistrer »).
- No new entity wired. Person and HistoryEntry are on SQLite since Lot 2; Signature stays in memory until Lot 6.
- The service (`moveStage`, `save`, `getPipeline`) and the screens already implement the lot. Missing:
  1. **Atomicity**: a stage change writes the person, then its history entry, in two queries. `save` writes its fields, then applies the stage in a second update: a refused stage (client to « À contacter ») is thrown after the amount is already written.
  2. **Proofs**: no drag and drop test, no test of the amount reaching the card and the column total, no e2e of the lot.

## Data layer

No change: `PersonRepository.update(id, patch, entry)` (Lot 4) already writes the person and its entry in one `db.transaction()`. No schema change, no migration.

## Service layer

- Tests first (red), `person.service.test.ts`:
  - « déplace une carte en Négociation et le note dans l'historique en une seule écriture »: `moveStage` calls `people.update` once, with the stage patch and the entry « Passé en Négociation ».
  - « enregistre le montant et l'étape en une seule écriture »: `save({ amount, stage })` calls `people.update` once with both and the stage entry.
  - « n'enregistre rien quand l'étape choisie est impossible »: `save({ amount, stage: "to-contact" })` on a client rejects and leaves the amount unchanged.
- `applyStage` becomes `stageChange(person, target)`: checks the rules and returns the patch and the entry (no write). `moveStage` and `save` write them through `people.update(id, patch, entry)`; `save` merges its own fields into the same update. The signature (`target === "signed"`) keeps its own write until Lot 6.

## Presentation layer

No change expected. New jsdom tests:

- `pipeline-board.test.tsx`: « glisse une carte d'En discussion dans Négociation » (dragStart / dragOver / drop), « inverse le tri et filtre Tout / Prospects / Clients » (callbacks).
- `shell.test.tsx` (« Fiche d'une personne »): « ne propose pas « À contacter » à un client », « enregistre le montant saisi avec Enregistrer ».

## Acceptance criteria → tests

| Criterion                                                                    | Tests                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Card dragged from « En discussion » to « Négociation » → there, history note | Service: new « déplace une carte en Négociation … ». jsdom: new « glisse une carte … ». e2e `lot-5.spec.ts`: « glisser une carte d'En discussion dans Négociation la déplace et l'historique note « Passé en Négociation » » (with reload); « les flèches font avancer et reculer une carte ».                            |
| Stage chosen in the panel: nothing before « Enregistrer », applied after     | Service: « n'applique un changement d'étape qu'à l'enregistrement ». jsdom: « n'applique l'étape choisie qu'avec Enregistrer ». e2e: « une étape choisie dans la fiche ne change rien avant Enregistrer » (reload before and after save).                                                                                 |
| Client → « À contacter » impossible                                          | Service: « refuse de placer un client en « À contacter » », new « n'enregistre rien … ». jsdom: « ne propose pas de revenir en À contacter pour un client », new « ne propose pas « À contacter » à un client ». e2e: « un client ne peut pas aller en « À contacter » » (no panel option, disabled arrow, drop refused). |
| Amount saved → on the card and in the column total                           | Service: new « enregistre le montant et l'étape … ». jsdom: new « enregistre le montant saisi … ». e2e: « un montant enregistré apparaît sur la carte et dans le total de la colonne ».                                                                                                                                   |
| Columns show count and total; newest first by default, reversible            | Service: « range les projets ouverts par étape, avec nombre et total », « filtre par type et trie … ». jsdom: « affiche une colonne par étape … », new « inverse le tri … ». e2e: « chaque colonne affiche son nombre et son total ; le tri … s'inverse », filters.                                                       |
| Lot rule: phone, tablet, desktop                                             | e2e: Pipeline and panel without horizontal page scroll at 375, 768 and 1280 px.                                                                                                                                                                                                                                           |

## Verification

`vp check`, `vp test` (100% on services), `vp run test:e2e`. One commit `feat(lot-5): Faire avancer un projet`. No push, no PR.
