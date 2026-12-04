# Lot 7 · Marquer pas intéressé ou projet abandonné, puis relancer

Issue: #17. Branch: `lot-7` from `lot-6`.

## Scope

- Screens (already coded by the mockups): person panel (« Pas intéressé » / « Projet abandonné », reasons, « Confirmer », refusal box, stage choice to revive), Prospects (badge « Pas intéressé · motif », filter « Pas intéressé »), Pipeline, Today.
- No new entity wired: Person, HistoryEntry and Signature are on SQLite since Lot 6.
- The service (`dropProject`, revive through `save` with a stage), the validator (`DropProjectInput`, reason required) and the screens already implement the lot. Missing:
  1. **Atomicity**: `dropProject` writes the person, then its history entry, in two queries. Revive already goes through one `people.update(id, patch, entry)` since Lot 5.
  2. **Proofs**: no test that the server refuses a refusal without reason, no screen test for a client's « Projet abandonné » or for a signed project, no e2e of the lot.

## Data layer

No change: `PersonRepository.update(id, patch, entry)` writes the person and its entry in one `db.transaction()`. No schema change, no migration.

## Service layer

- Tests first (red), `person.service.test.ts`:
  - « Pas intéressé sort le prospect et note le motif en une seule écriture »: `people.update` called once with the refusal patch and the entry « Pas intéressé · Prix ».
  - « Projet abandonné retire le projet et note le motif en une seule écriture »: same for a client, the entry « Projet abandonné · Timing ».
- `dropProject` passes its entry to `people.update`.
- Validator test (`person.validator.test.ts`): « Pas intéressé ou Projet abandonné exige un motif connu ».

## Presentation layer

No change expected. New jsdom tests in `shell.test.tsx` (« Fiche d'une personne »):

- « Projet abandonné d'un client exige un motif et l'envoie ».
- « ne propose ni Pas intéressé ni Projet abandonné pour un projet signé ».

## Acceptance criteria → tests

| Criterion                                                                         | Tests                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| « Pas intéressé » without reason → impossible                                     | Validator: new « … exige un motif connu ». jsdom: « exige un motif avant « Pas intéressé » » (existing). e2e `lot-7.spec.ts`: « « Pas intéressé » sans motif ne peut pas être confirmé ».                                                                 |
| Prospect « Pas intéressé · Prix » → badge in Prospects, out of pipeline and Today | Service: « Pas intéressé exige un motif, sort le prospect … » (existing), new « … en une seule écriture ». e2e: « un prospect « Pas intéressé · Prix » porte ce badge dans Prospects et quitte le pipeline et Aujourd'hui » (with reload).                |
| Client with a project, « Projet abandonné » → no project, still a client          | Service: « Projet abandonné retire le projet d'un client, qui reste client » (existing), new « … en une seule écriture ». jsdom: new « Projet abandonné d'un client … ». e2e: « un client qui abandonne son projet le perd et reste client ».             |
| Not-interested prospect, stage chosen and saved → back in the pipeline            | Service: « relance un prospect pas intéressé en lui choisissant une étape » (existing). e2e: « un prospect pas intéressé revient dans le pipeline quand on choisit une étape et enregistre ».                                                             |
| Signed project → neither action offered                                           | Service: « propose « Pas de projet » à un client, et Projet terminé une fois signé » (existing, `canDrop: false`). jsdom: new « ne propose ni … pour un projet signé ». e2e: « un projet signé ne propose ni « Pas intéressé » ni « Projet abandonné » ». |
| Lot rule: phone, tablet, desktop                                                  | e2e: Prospects with the badge and the refused panel without horizontal page scroll at 375, 768 and 1280 px.                                                                                                                                               |

## Verification

`vp check`, `vp test` (100% on services), `vp run test:e2e`. One commit `feat(lot-7): Marquer pas intéressé ou projet abandonné, puis relancer`. No push, no PR.
