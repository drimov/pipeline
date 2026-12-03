# Lots · Pipeline

Ordre : 1 → 2 → 3 → 4 → 5 (fiches), puis 6 → 7 → 8 (tâches), 9 après 6 (cascade des tâches), 10 en dernier.

## Lot 1 · Ajouter une fiche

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

## Lot 2 · Déplacer une fiche entre les statuts

Sur le kanban (quatre colonnes), l'utilisateur change le statut d'une carte en la glissant-déposant dans une autre colonne, à la souris ou au clavier. Il peut inverser l'ordre des cartes, triées par défaut de la plus récente à la plus ancienne.

- [ ] Étant donné une fiche en « Prospect », quand je la glisse dans « Négociation », alors elle apparaît dans « Négociation » et plus dans « Prospect ».
- [ ] Étant donné une fiche en « Gagné », quand je la glisse dans « Prospect », alors elle apparaît dans « Prospect » (déplacement libre).
- [ ] Étant donné une fiche sélectionnée au clavier, quand je la déplace vers une autre colonne et confirme, alors elle apparaît dans cette colonne.
- [ ] Étant donné deux fiches dans une colonne, quand j'ouvre le kanban, alors la plus récente est en premier ; quand j'active le filtre, alors l'ordre s'inverse.
- [ ] Étant donné un statut changé, quand je recharge la page, alors la fiche est toujours dans la nouvelle colonne.

## Lot 3 · Consulter les fiches

L'utilisateur ouvre la vue Fiches, séparée du kanban, qui liste toutes les fiches avec leur statut et un badge « Active ». Il ouvre une fiche pour en voir le détail.

- [ ] Étant donné des fiches dans plusieurs statuts, quand j'ouvre la vue Fiches, alors toutes sont listées avec le badge « Active ».
- [ ] Étant donné une fiche avec entreprise, quand je l'ouvre, alors tous ses champs sont affichés.
- [ ] Étant donné aucune fiche, quand j'ouvre la vue Fiches, alors un état vide invite à en ajouter une.

## Lot 4 · Modifier une fiche

Depuis la vue Fiches, l'utilisateur ouvre une fiche (prospect, contact ou autre statut), corrige ses coordonnées et enregistre. Les nouvelles valeurs apparaissent partout.

- [ ] Étant donné une fiche, quand je modifie son téléphone et enregistre, alors la vue Fiches et le kanban affichent la nouvelle valeur.
- [ ] Étant donné une fiche sans entreprise, quand j'ajoute une entreprise, alors elle est enregistrée ; quand je la vide ensuite, alors la fiche reste valide.
- [ ] Étant donné une modification qui vide un champ obligatoire, quand j'enregistre, alors elle est refusée et le champ est signalé.
- [ ] Étant donné une modification annulée, quand je ferme le formulaire, alors la fiche est inchangée.
- [ ] Étant donné une fiche modifiée, quand je recharge la page, alors la modification est conservée.

## Lot 5 · Marquer une fiche refusée puis la relancer

L'utilisateur marque une fiche comme refusée : elle quitte le kanban et porte le badge « Refusée » dans la vue Fiches. Quand il la recontacte, il lui choisit un statut et elle revient dans la colonne correspondante.

- [ ] Étant donné une fiche en « Contact », quand je la marque refusée, alors elle disparaît du kanban et affiche le badge « Refusée » dans la vue Fiches.
- [ ] Étant donné une fiche refusée, quand je lui attribue « Négociation », alors elle réapparaît dans cette colonne avec le badge « Active ».
- [ ] Étant donné une fiche refusée, quand je recharge la page, alors elle est toujours absente du kanban et toujours « Refusée ».

## Lot 6 · Planifier une relance

Depuis une fiche, l'utilisateur crée une tâche avec une échéance (date seule) et la voit dans la liste des tâches de la fiche.

- [ ] Étant donné une fiche, quand je crée une tâche avec une échéance, alors elle apparaît, ouverte, dans les tâches de la fiche.
- [ ] Étant donné le formulaire sans échéance, quand je valide, alors la tâche n'est pas créée.
- [ ] Étant donné une tâche créée, quand je recharge la page, alors elle est toujours liée à la fiche avec la même échéance.

## Lot 7 · Terminer et rouvrir une relance

L'utilisateur marque une tâche comme faite ; elle disparaît de la liste par défaut. Un filtre affiche les tâches faites, qu'il peut rouvrir.

- [ ] Étant donné une tâche ouverte, quand je la marque faite, alors elle disparaît de la liste par défaut.
- [ ] Étant donné une tâche faite, quand j'active le filtre « Faites », alors elle s'affiche.
- [ ] Étant donné une tâche faite affichée, quand je la rouvre, alors elle revient dans la liste par défaut.
- [ ] Étant donné une tâche faite, quand je recharge la page, alors elle est toujours faite.

## Lot 8 · Voir qui contacter aujourd'hui

L'utilisateur ouvre « À contacter aujourd'hui » : les tâches ouvertes dues aujourd'hui ou en retard, les retards en premier, avec la fiche associée. « Aujourd'hui » est le jour local de l'utilisateur.

- [ ] Étant donné une tâche en retard et une due aujourd'hui, quand j'ouvre la vue, alors la tâche en retard est en premier.
- [ ] Étant donné une tâche due demain, quand j'ouvre la vue, alors elle n'apparaît pas.
- [ ] Étant donné une tâche faite due hier, quand j'ouvre la vue, alors elle n'apparaît pas.
- [ ] Étant donné une tâche due aujourd'hui en heure locale (UTC décalé), quand j'ouvre la vue, alors elle apparaît.

## Lot 9 · Supprimer une fiche

Depuis la vue Fiches, l'utilisateur demande la suppression ; une boîte de dialogue demande confirmation. S'il confirme, la fiche et ses tâches sont supprimées définitivement.

- [ ] Étant donné une fiche, quand je demande sa suppression, alors une boîte de confirmation s'ouvre.
- [ ] Étant donné la confirmation ouverte, quand j'annule, alors la fiche est intacte.
- [ ] Étant donné une fiche avec deux tâches, quand je confirme, alors la fiche disparaît de toutes les vues et ses tâches aussi (y compris de « À contacter aujourd'hui »).
- [ ] Étant donné une fiche supprimée, quand je recharge la page, alors elle n'existe plus.

## Lot 10 · Consulter le tableau de bord

L'utilisateur ouvre le tableau de bord et voit le nombre de fiches par statut et le nombre de tâches ouvertes dues aujourd'hui ou en retard.

- [ ] Étant donné deux fiches « Prospect » et une « Gagné », quand j'ouvre le tableau de bord, alors il affiche 2 et 1 pour ces statuts.
- [ ] Étant donné une fiche refusée, quand j'ouvre le tableau de bord, alors elle n'est comptée dans aucun statut.
- [ ] Étant donné une tâche en retard, une due aujourd'hui, une faite et une future, quand j'ouvre le tableau de bord, alors il affiche 2 tâches à traiter.
