# Lots · Pipeline

Ordre : 2 → 3 → 4, puis 5 → 6 → 7, puis 8 → 9. 10 après 3. 11 après 6 et 7. 12 en dernier.
Chaque lot vérifie ses écrans sur téléphone, tablette et ordinateur, et la conservation des données après rechargement.

## Lot 1 · Ajouter une fiche (fait, ancien modèle « fiche », remplacé par le lot 2)

L'utilisateur ouvre le kanban, remplit le formulaire (prénom, nom, email, téléphone, entreprise facultative) et valide. La fiche apparaît dans la colonne « Prospect ».

Règles de saisie (espaces en début et fin ignorés) :

- Prénom, nom : obligatoires, 3 caractères minimum.
- Email : obligatoire, adresse bien formée.
- Téléphone : obligatoire, 6 à 20 caractères : chiffres, espaces, points, tirets, avec un + facultatif en tête.
- Entreprise : facultative.

- [ ] Étant donné un kanban vide, quand j'ajoute une fiche complète, alors elle apparaît dans la colonne « Prospect ».
- [ ] Étant donné le formulaire sans email (ou prénom, nom, téléphone), quand je valide, alors la fiche n'est pas créée et le champ manquant est signalé.
- [ ] Étant donné un prénom ou un nom de moins de 3 caractères, un email mal formé ou un téléphone avec des lettres, quand je valide, alors la fiche n'est pas créée et le champ est signalé.
- [ ] Étant donné le formulaire sans entreprise, quand je valide, alors la fiche est créée.
- [ ] Étant donné une fiche ajoutée, quand je recharge la page, alors elle est toujours dans « Prospect ».

## Lot 2 · Ajouter une personne

L'utilisateur clique sur « Nouvelle personne », choisit Prospect ou Client existant, remplit prénom, nom, entreprise, téléphone ou email, la première relance, la source et, pour un client existant, « Client depuis ». La personne est enregistrée en base.

Règles de saisie (espaces en début et fin ignorés) :

- Prénom, nom : obligatoires.
- Téléphone, email : au moins un des deux ; chacun validé s'il est rempli.
- « Recommandé par » : seulement si la source est « Recommandation ».
- Première relance : aucune (par défaut), aujourd'hui, demain ou une date ; motif facultatif, « Premier appel » ou « Prendre des nouvelles » par défaut.

Écrans : formulaire d'ajout (coque), Prospects, Clients, Aujourd'hui. Entités branchées : Person, HistoryEntry. Commande `db:seed` créée.

- [ ] Étant donné le formulaire rempli pour un prospect, quand j'ajoute, alors il apparaît dans Prospects et dans la colonne « À contacter » du pipeline.
- [ ] Étant donné un client existant ajouté, quand j'ouvre Clients, alors il y est, sans projet, avec « Client depuis » ou « Client existant ».
- [ ] Étant donné ni téléphone ni email, quand j'ajoute, alors l'ajout est refusé avec un message.
- [ ] Étant donné « Pas de relance », quand j'ajoute, alors la personne n'est pas dans Aujourd'hui ; avec « Aujourd'hui », elle y est.
- [ ] Étant donné un téléphone, un email ou un nom déjà connus, quand je les saisis, alors un avertissement de doublon s'affiche sans bloquer l'ajout.
- [ ] Étant donné une personne ajoutée, quand je recharge la page, alors elle est toujours là, avec « Ajouté » dans son historique.

## Lot 3 · Consulter les prospects et les clients

L'utilisateur ouvre Prospects ou Clients, cherche par nom ou entreprise, filtre, et ouvre une fiche pour voir ses coordonnées, son étape, sa prochaine action, « À savoir » et son historique. Il peut modifier « À savoir ».

Écrans : Prospects, Clients, fiche.

- [ ] Étant donné des prospects avec et sans relance, quand j'ouvre Prospects, alors ils sont triés par relance la plus proche, puis par ordre alphabétique.
- [ ] Étant donné une recherche « besson », quand je tape, alors seules les personnes correspondantes restent.
- [ ] Étant donné les filtres Tous / En cours / Pas intéressés (Prospects) et Tous / Avec projet / Sans projet (Clients), quand j'en choisis un, alors la liste suit.
- [ ] Étant donné une ligne, quand je clique n'importe où dessus, alors la fiche s'ouvre avec son historique daté.
- [ ] Étant donné « À savoir » modifié puis enregistré, quand je recharge, alors la note est conservée.

## Lot 4 · Modifier une personne

Depuis la fiche, l'utilisateur clique sur « Modifier », corrige les coordonnées, la source ou « Client depuis », et enregistre.

Écrans : fiche, formulaire de modification.

- [ ] Étant donné une fiche, quand je change son téléphone et enregistre, alors la nouvelle valeur apparaît partout et « Coordonnées modifiées » est ajouté à l'historique.
- [ ] Étant donné une modification qui vide téléphone et email, quand j'enregistre, alors elle est refusée.
- [ ] Étant donné ses propres coordonnées, quand je modifie une personne, alors aucun avertissement de doublon ne la vise elle-même.
- [ ] Étant donné une modification enregistrée, quand je recharge, alors elle est conservée.

## Lot 5 · Faire avancer un projet

Dans le pipeline, l'utilisateur déplace une carte par glisser-déposer ou avec les flèches, filtre Tout / Prospects / Clients et inverse le tri. Dans la fiche, il choisit une étape et un montant, appliqués avec « Enregistrer ».

Écrans : Pipeline, fiche.

- [ ] Étant donné une carte en « En discussion », quand je la glisse dans « Négociation », alors elle y apparaît et l'historique note « Passé en Négociation ».
- [ ] Étant donné une étape choisie dans la fiche, quand je n'enregistre pas, alors rien ne change ; quand j'enregistre, alors l'étape change.
- [ ] Étant donné un client, quand je tente « À contacter », alors c'est impossible.
- [ ] Étant donné un montant saisi, quand j'enregistre, alors il apparaît sur la carte et dans le total de la colonne.
- [ ] Étant donné les colonnes, quand j'ouvre le pipeline, alors chacune affiche son nombre de projets et le total de ses montants ; le tri par défaut est le plus récent d'abord et s'inverse.

## Lot 6 · Signer puis terminer un projet

L'utilisateur passe un projet en « Signé » : un prospect devient client et une signature datée est enregistrée. Il peut corriger la date de signature, puis marquer « Projet terminé ».

Écrans : Pipeline, fiche, Clients. Entité branchée : Signature.

- [ ] Étant donné un prospect, quand je le passe en « Signé », alors il devient client, garde son historique et sa relance, et une signature datée du jour est enregistrée.
- [ ] Étant donné une signature, quand je change sa date, alors elle compte dans le nouveau mois.
- [ ] Étant donné un projet signé, quand je clique « Projet terminé », alors la personne n'a plus de projet et l'historique note le montant.
- [ ] Étant donné un projet terminé, quand un nouveau projet démarre, alors l'ancienne signature reste comptée.

## Lot 7 · Marquer pas intéressé ou projet abandonné, puis relancer

Depuis la fiche, l'utilisateur marque un prospect « Pas intéressé » ou un projet client « Projet abandonné », avec un motif. Pour relancer, il choisit une étape et enregistre.

Écrans : fiche, Prospects, Pipeline, Aujourd'hui.

- [ ] Étant donné « Pas intéressé » sans motif, quand je confirme, alors c'est impossible.
- [ ] Étant donné un prospect marqué « Pas intéressé · Prix », quand j'ouvre Prospects, alors il porte ce badge et n'est plus dans le pipeline ni dans Aujourd'hui.
- [ ] Étant donné un client avec un projet, quand je marque « Projet abandonné », alors il perd le projet et reste client.
- [ ] Étant donné un prospect pas intéressé, quand je choisis une étape et enregistre, alors il revient dans le pipeline.
- [ ] Étant donné un projet signé, quand j'ouvre la fiche, alors ni « Pas intéressé » ni « Projet abandonné » ne sont proposés.

## Lot 8 · Planifier et modifier une relance

Depuis la fiche, l'utilisateur planifie une relance (motif, date, heure facultative), la modifie sans retaper le motif, ou n'en garde aucune, et ajoute un compte rendu d'appel.

Écrans : fiche, Aujourd'hui, listes.

- [ ] Étant donné une relance planifiée pour demain, quand j'enregistre, alors elle apparaît dans la fiche et dans les listes.
- [ ] Étant donné « Modifier » sur la prochaine action, quand j'ouvre la planification, alors motif, date et heure sont préremplis.
- [ ] Étant donné un compte rendu saisi, quand j'enregistre, alors il apparaît en tête de l'historique.
- [ ] Étant donné une relance planifiée, quand je recharge, alors elle est conservée.

## Lot 9 · Voir qui appeler aujourd'hui

L'utilisateur ouvre Aujourd'hui : les relances en retard puis celles du jour. Il marque un appel « Fait » ou le reporte à « Demain ».

Écrans : Aujourd'hui, fiche.

- [ ] Étant donné des relances en retard et du jour, quand j'ouvre Aujourd'hui, alors les retards viennent en premier.
- [ ] Étant donné « Fait », quand je clique, alors la ligne est grisée, l'appel est dans l'historique et « Demain » n'est plus proposé ; annuler « Fait » le rend de nouveau possible.
- [ ] Étant donné « Fait » hier, quand j'ouvre Aujourd'hui, alors la personne n'y est plus sauf nouvelle relance.
- [ ] Étant donné « Demain », quand je clique, alors la ligne quitte Aujourd'hui.
- [ ] Étant donné « Aujourd'hui », quand le jour change, alors c'est le jour local qui compte.

## Lot 10 · Archiver et restaurer

Depuis la fiche, l'utilisateur archive une personne ; il la retrouve avec le filtre « Archivés » et la restaure.

Écrans : fiche, Prospects, Clients.

- [ ] Étant donné une personne archivée, quand j'ouvre Aujourd'hui, le pipeline ou les listes, alors elle n'y est plus et n'est plus comptée.
- [ ] Étant donné le filtre « Archivés », quand je le choisis, alors elle y est ; quand je la restaure, alors elle revient à sa place.
- [ ] Étant donné une personne archivée, quand j'ouvre le tableau de bord, alors ses signatures et refus comptent toujours.

## Lot 11 · Consulter le tableau de bord

L'utilisateur ouvre le tableau de bord et passe entre Le mois, Ce qui marche et L'année.

Écran : Tableau de bord.

- [ ] Étant donné des signatures ce mois-ci, quand j'ouvre « Le mois », alors le montant signé, le montant en jeu, les relances en retard et le taux de signature de l'année s'affichent.
- [ ] Étant donné des sources et des refus, quand j'ouvre « Ce qui marche », alors le montant signé et le taux par source, puis les refus par motif s'affichent.
- [ ] Étant donné des signatures sur l'année, quand j'ouvre « L'année », alors le total, le montant par mois, la moyenne, le meilleur mois et les mois sans signature s'affichent.
- [ ] Étant donné un projet signé ou refusé, quand je reviens au tableau de bord, alors les chiffres ont changé.

## Lot 12 · Activer l'authentification

Une variable d'environnement active l'authentification. Activée, toutes les pages et server functions exigent une connexion par email et mot de passe, avec un seul compte défini dans la configuration.

Écrans : Connexion, coque (Se déconnecter).

- [ ] Étant donné l'authentification désactivée, quand j'ouvre l'appli, alors aucun écran de connexion n'apparaît.
- [ ] Étant donné l'authentification activée, quand j'ouvre une page sans être connecté, alors je suis renvoyé à la connexion.
- [ ] Étant donné de mauvais identifiants, quand je me connecte, alors une erreur s'affiche.
- [ ] Étant donné une session, quand je me déconnecte, alors je reviens à la connexion.
- [ ] Étant donné l'authentification activée, quand j'appelle une server function sans session, alors elle est refusée.
