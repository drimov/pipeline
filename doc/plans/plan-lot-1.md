# Lot 1 · Ajouter une fiche

## Contexte

Premier code métier. On suit la tranche `example` (repository → service → `*-server.ts` → route + composant). TDD, de bas en haut. Kanban vide par défaut, 4 colonnes affichées (Prospect, Contact, Négociation, Gagné) ; tri et filtre restent au lot 2. Validation par schéma Effect. Tests UI avec jsdom + Testing Library, y compris migration des tests `renderToString` existants.

## Outillage de test

1. `pnpm add -D jsdom @testing-library/react @testing-library/user-event` (versions vérifiées à l'installation).
2. jsdom pour les tests UI seulement (data/service restent en Node pour `node:sqlite`). Mécanisme à confirmer dans `node_modules/vite-plus/docs` : `test.projects` dans `vite.config.ts` (préféré, pas de commentaire dans les fichiers) ou directive par fichier.
3. Setup file avec `cleanup()` après chaque test si l'auto-cleanup ne s'active pas.
4. Migration vers `render`/`screen` : `button.test.tsx`, `example-list.test.tsx`, `index.test.tsx` (devient le test du kanban). `theme.test.ts` à vérifier, migré s'il fait du rendu.

## Couche données (`src/data/`) — sur le modèle `example-repository.ts`

1. `schema.ts` : table `record` — `id` (text PK, `$defaultFn(() => crypto.randomUUID())`), `firstName`, `lastName`, `email`, `phone` (text not null), `company` (text nullable), `status` (text enum `prospect | contact | negotiation | won`, not null), `createdAt` (timestamp, not null). Puis `vp run db:generate`.
2. `record-repository.ts` : `RecordRepository { create(input: NewRecord): Promise<Record>; list(): Promise<Record[]> }`, `createRecordRepository(db)`, `getRecordRepository()`.
3. `record-repository-fake.ts` : `createInMemoryRecordRepository()`.
4. `__tests__/record-repository.test.ts` — contrat sur fake **et** Drizzle `:memory:` (`describe.each`) :
   - « renvoie une liste vide sur une base neuve »
   - « renvoie la fiche créée avec un id, entreprise comprise »
   - « accepte une fiche sans entreprise »
   - Drizzle seul, fichier temporaire : « relit la fiche après réouverture de la base ».

## Couche service (`src/services/`)

1. `record-service.ts` :
   - `RecordInputSchema` (Effect Schema) : prénom, nom, email, téléphone = chaîne trimée non vide, message FR « Champ obligatoire » ; `company` optionnelle, vide → `null`. Noms exacts de l'API Effect 4.2 (`Trim`, `NonEmptyString`, annotations de message, `toStandardSchemaV1`) vérifiés dans `node_modules/effect`.
   - `createRecordService(repository, now: () => Date)` : `create(input: RecordInput)` → statut `prospect`, `createdAt = now()` ; `getBoard()` → 4 colonnes `[{ status, label, records }]`, libellés FR.
   - Types exportés : `Record`, `Board`, `RecordInput`.
2. `record-server.ts` : `getBoard` (GET), `createRecord` (POST, `.validator(Schema.toStandardSchemaV1(RecordInputSchema))`), injection `getRecordRepository()` + `() => new Date()`.
3. Signalement du champ : le validator rejette avec les issues Standard Schema (`path` = champ). Le formulaire lit ces issues pour afficher l'erreur sous le champ. Forme exacte de l'erreur renvoyée par TanStack Start au client à vérifier ; l'extraction (issues → `{ champ: message }`) est une fonction pure dans `record-server.ts`, pas dans le composant.
4. `__tests__/record-service.test.ts` (avant le code, fake + date fixe) : décodage du schéma + `create` + `getBoard`. Couverture 100 %.

## Couche présentation

1. shadcn : ajouter `card`.
2. `src/components/record-form.tsx` : `Label` + `Input` par champ (entreprise « facultatif »), bouton « Ajouter ». Props `onSubmit` (route : `createRecord`) et `onCreated` (route : `router.invalidate()`). En erreur : message sous le champ, `aria-invalid`, `aria-describedby`, `text-destructive`.
3. `src/components/kanban-board.tsx` : une `section aria-labelledby` par colonne (région nommée), une `Card` par fiche (prénom nom, entreprise si présente), état vide par colonne.
4. `src/routes/index.tsx` : `loader: () => getBoard()`, rend `RecordForm` + `KanbanBoard`.

## Critères d'acceptation → tests

| Critère                                                                            | Test(s)                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kanban vide + fiche complète → dans « Prospect »                                   | Service : « une fiche complète créée apparaît dans la colonne Prospect » (4 colonnes vides avant, 1 carte Prospect après). UI : saisie des 5 champs, clic « Ajouter », la carte apparaît dans la région « Prospect » ; les 4 colonnes sont rendues vides au départ.                                                 |
| Sans email / prénom / nom / téléphone → non créée, champ signalé                   | Service : `it.each` sur les 4 champs (vide, espaces seuls) « le schéma rejette et désigne le champ X ». Server : extraction issues → erreurs par champ. UI : `it.each`, champ X vide, clic → `aria-invalid="true"` + message sur X, aucune carte.                                                                   |
| Prénom/nom < 3 caractères, email ou téléphone mal formé → non créée, champ signalé | Service : `isMinLength(3)` sur prénom et nom ; emails mal formés rejetés ; téléphones acceptés (espaces, points, tirets, `+33`) et rejetés (lettres, parenthèses, `+` mal placé, < 6 ou > 20 caractères) ; un champ vide ne montre que « Champ obligatoire ». UI : chaque cas signalé sous son champ, aucune carte. |
| Sans entreprise → créée                                                            | Service : « le schéma accepte une fiche sans entreprise » (absente et `""` → `null`) + création. Repository : « accepte une fiche sans entreprise ». UI : saisie sans entreprise → carte dans « Prospect ».                                                                                                         |
| Ajoutée puis rechargement → toujours dans « Prospect »                             | Repository Drizzle : « relit la fiche après réouverture de la base ». Route : loader sur `getBoard` (aucun état client). Vérif manuelle.                                                                                                                                                                            |

Les tests UI branchent `onSubmit` sur le vrai service + fake repository, validation par le même schéma, pour couvrir le parcours sans base.

## Vérification

- `vp check`, `vp test --coverage`.
- `vp dev` : fiche complète, sans entreprise, sans email (erreur affichée), rechargement → fiches toujours en Prospect.
