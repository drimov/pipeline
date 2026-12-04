# Lot 6 · Signer puis terminer un projet

Issue: #16. Branch: `lot-6` from `lot-5`.

## Scope

- Screens (already coded by the mockups): Pipeline (« Signé » column), person panel (stage « Signé », « Date de signature », « Changer la date », « Projet terminé »), Clients, Dashboard (where signatures are counted).
- Entity wired to real data: **Signature** (`wire-entity`). Person and HistoryEntry are on SQLite since Lot 2.
- The service already signs, dates, finishes and keeps signatures. Missing:
  1. **Real data**: signatures live in memory and are lost on server restart.
  2. **Atomicity**: signing writes the person (with its entry), then the signature, in two writes; « Projet terminé » writes the person, then its entry; editing the amount of a signed project writes the person, then the signature.
  3. **« Client depuis »**: INTENT says it is the month of the first signature. Correcting the date of that first signature leaves « Client depuis » on the old month.
  4. **Panel**: after signing from the panel, « Date de signature » stays empty (its state is read once, when the panel opens, before the signature exists) until the page is reloaded.

## Data layer

1. Contract tests first (red), `describe.each` over the fake and Drizzle on `openDatabase(":memory:")`:
   - `__tests__/signature.repository.test.ts`: empty list, create keeps every field, `listByPerson` by date, update returns the patched row, unknown id rejects.
   - `__tests__/person.repository.test.ts` (« PersonRepository avec signature »): `update(id, patch, entry, { create })` writes the person, its entry and the signature; `update(id, patch, undefined, { update, patch })` patches the signature. Drizzle only: a signature that breaks a `NOT NULL` constraint rolls back the person update and its entry.
   - `__tests__/seed-database.test.ts`: seeding loads the signatures.
2. `schema.ts`: `signatures` table (`id` UUID, `personId` → `people.id` `onDelete: "cascade"`, `signedOn` ISO text, `amount` integer, `source` `text({ enum: sources })`).
3. `signature.repository.ts`: type `typeof signatures.$inferSelect`, `createSignatureRepository(db)` with Drizzle, `getSignatureRepository()` on the shared database; no seed import. Fake unchanged.
4. `person.repository.ts`: `update(id, patch, entry?, signature?)` where `signature` is `{ create: PersonSignature }` or `{ update: id, patch }`, written in the same `db.transaction()`. The person fake receives the signature fake (`createInMemoryPersonRepository(history, rows, signatures)`).
5. `vp run db:generate`: new migration. `seed-database.ts` also loads `fakes/signature.seed.ts` (the `db:seed` script then loads it). `repositories.test.ts` keeps only the seed consistency checks (its in-memory Signature suite is replaced by the contract test).

## Service layer

Tests first (red), `person.service.test.ts` and `dashboard.service.test.ts`:

- « signer un prospect écrit le client, son entrée et sa signature datée du jour en une seule écriture ».
- « Projet terminé retire le projet et note le montant en une seule écriture ».
- « modifie le montant d'un projet signé et sa signature en une seule écriture ».
- « corriger la date de la première signature déplace « Client depuis » » (and leaves the month entered for an existing client).
- « garde « Client depuis » quand une signature plus récente change de date » (only the first signature sets the month).
- Dashboard: « une signature dont la date change compte dans le nouveau mois », « un projet terminé puis un nouveau projet gardent l'ancienne signature comptée ».

Code: signing passes `{ create }` to `people.update`; `finishProject` passes its entry; `save` on a signed project passes `{ update }`; `setSignatureDate` updates the signature and, when it is the first one and « Client depuis » is its month, « Client depuis » in one write.

## Presentation layer

- `person-panel.tsx`: « Date de signature » shows the signature date as soon as the panel receives it (local state only once the user types).
- jsdom (`shell.test.tsx`): « affiche la date de signature dès que le projet est signé ».

## Acceptance criteria → tests

| Criterion                                                                       | Tests                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prospect → « Signé »: client, history and follow-up kept, signature dated today | Service: « signer un prospect en fait un client … » (existing), new « … en une seule écriture ». Data: new contract tests. jsdom: new « affiche la date de signature … ». e2e `lot-6.spec.ts`: « passer un prospect en Signé en fait un client, garde son historique et sa relance, et enregistre une signature datée du jour » (panel, Clients, dashboard, reload). |
| Signature date changed → counts in the new month                                | Service: new « corriger la date … « Client depuis » », dashboard new « une signature dont la date change … ». e2e: « changer la date de signature la fait compter dans le nouveau mois ».                                                                                                                                                                            |
| « Projet terminé » → no project, amount in history                              | Service: « Projet terminé retire le projet … » (existing), new « … en une seule écriture ». e2e: « Projet terminé retire le projet et note le montant dans l'historique ».                                                                                                                                                                                           |
| Finished, then new project → old signature still counted                        | Dashboard: new « un projet terminé puis un nouveau projet … ». e2e: « après Projet terminé, un nouveau projet garde l'ancienne signature comptée ».                                                                                                                                                                                                                  |
| Lot rule: phone, tablet, desktop                                                | e2e: signed panel and Clients without horizontal page scroll at 375, 768 and 1280 px.                                                                                                                                                                                                                                                                                |

## Verification

`vp check`, `vp test` (100% on services), `vp run test:e2e`, `db:seed` run on a scratch database only (`DATABASE_PATH`), never on `pipeline.db`. One commit `feat(lot-6): Signer puis terminer un projet`. No push, no PR.
