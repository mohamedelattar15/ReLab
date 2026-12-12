# Cahier des charges fonctionnel ReLab

[Le prompt initial](../relab_prompt.md) définit les écrans et les exigences utilisateur. [La présentation de conception](../relab.pdf) détaille les règles de gestion du cycle d’emprunt (p. 4 à 10). Les parcours ci-dessous décrivent la cible. Le dépôt contient à ce stade la documentation et la configuration du projet.

## Acteurs

- **Visiteur** : consulte les pages publiques et peut créer un compte.
- **Étudiant connecté** : agit comme emprunteur sur le matériel d’un autre étudiant et comme propriétaire sur le sien.
- **Administrateur ReLab** : valide la remise en disponibilité d’un matériel signalé défectueux après réparation. La route d’administration reste à définir.

| Page | URL | Accès |
|---|---|---|
| Accueil | `/` | public |
| Catalogue (recherche, filtres) | `/catalogue` | public |
| Fiche équipement + réservation | `/equipement/:slug` | public (réserver : connecté) |
| Kits projet | `/kits` | public |
| Passeport matériel | `/passeport/:slug` | public |
| Inscription / Connexion | `/inscription`, `/connexion` | public |
| Mot de passe oublié | `/mot-de-passe-oublie`, `/reset-password` | public |
| Espace personnel (profil) | `/espace` | connecté |
| Tableau de bord | `/tableau-de-bord` | connecté |
| Restitution + avis | `/restitution/:id` | emprunteur et propriétaire de la réservation |

## Accueil, catalogue et kits

- L’accueil affiche le slogan « Le matériel dont vous avez besoin, au moment où vous en avez besoin. » et des photos réalistes de matériel d’ingénierie et d’étudiants en laboratoire.
- Le catalogue présente notamment Arduino Uno, capteur HC-SR04, moteur pas à pas, multimètre numérique, Raspberry Pi et kit robotique. Chaque carte affiche la photo, le prix en **DH** ou la mention **Gratuit**, la disponibilité et la note. Une absence d’avis est indiquée comme telle.
- La fiche matériel présente les caractéristiques, les accessoires, l’état, les avis, le calendrier et le bouton **Réserver**. Les kits Arduino, robotique, domotique et instrumentation indiquent leurs composants.
- L’interface est en français et respecte la palette et la typographie du [guide de design](07-design.md).

## Compte et espace étudiant

- L’inscription valide le nom, le prénom, l’e-mail, le mot de passe et l’établissement, puis conserve le compte dans la base. L’étudiant peut se connecter, se déconnecter et réinitialiser son mot de passe.
- **Mon espace étudiant** affiche le profil du compte actif, ses équipements, ses réservations, ses emprunts, son historique et ses avis. Les modifications de profil sont enregistrées et restent visibles à la reconnexion.
- Le tableau de bord distingue les demandes de réservation, les emprunts en cours, le matériel proposé et les restitutions à effectuer. Le propriétaire peut publier son matériel et gérer les demandes le concernant.
- Le serveur vérifie l’identité du compte actif et son droit d’accéder à chaque donnée personnelle ou action.

## Disponibilités et réservation (PDF p. 5–6)

1. L’emprunteur sélectionne un équipement empruntable et une période valide. Le serveur vérifie les dates et calcule le total en DH à partir du tarif de l’équipement. Le calendrier signale les périodes déjà bloquées.
2. Si la période est libre, la demande est enregistrée **en attente** et transmise au propriétaire. Une demande en attente ne bloque pas les dates.
3. Le propriétaire peut refuser la demande. L’emprunteur est informé et les dates restent disponibles si aucune réservation confirmée ne les bloque.
4. Si le propriétaire accepte, le serveur vérifie à nouveau les dates et l’état du matériel. Cette vérification et la confirmation sont réalisées dans une seule opération protégée contre les accès concurrents. Si deux demandes se chevauchent, une seule peut être confirmée et l’autre emprunteur peut choisir une nouvelle période.
5. La confirmation bloque les dates dans le calendrier et déclenche une notification aux deux parties.

La convention de calcul des jours facturés et des bornes de chevauchement reste à valider. Le calcul du prix et le calendrier doivent appliquer la même convention.

## Emprunt et passeport (PDF p. 7)

- À la remise effective du matériel, le propriétaire vérifie l’état et les accessoires, enregistre les observations et marque l’emprunt **en cours**. La remise est distincte de la confirmation de réservation.
- L’historique étudiant et le passeport sont mis à jour. Le suivi de l’emprunt permet d’envoyer les notifications et rappels prévus.
- Le passeport contient un **QR code**, les photos, l’état et l’historique du matériel. La vue publique exclut les coordonnées et l’identité des emprunteurs. Les dossiers privés de contrôle et les photos qui en relèvent suivent les règles d’accès du serveur.

## Restitution, disponibilité et avis (PDF p. 8–10)

1. Le propriétaire vérifie le matériel rendu et les accessoires. En cas d’anomalie, il l’enregistre puis effectue un nouveau contrôle avant de conclure. À la confirmation du retour, le serveur met à jour l’historique et le passeport.
2. Si le matériel est utilisable, il peut être proposé pour de nouveaux créneaux libres. S’il est défectueux, il reste indisponible. Le propriétaire organise la réparation et l’administrateur doit valider la remise en disponibilité. Un refus de validation maintient l’indisponibilité. Les réservations déjà confirmées restent prises en compte par le calendrier.
3. Dès la confirmation du retour, l’application invite l’emprunteur à évaluer le matériel et propose une évaluation réciproque aux deux étudiants. Les avis sont réservés aux participants de cet emprunt. **L’absence d’avis ne bloque ni la clôture de l’emprunt ni la décision de remise en disponibilité du matériel.**

Si un défaut empêche d’honorer une réservation future déjà confirmée, le traitement de cette réservation et l’information de l’emprunteur restent à définir.

## Scénarios de recette

| Scénario | Résultat attendu |
|---|---|
| Un étudiant modifie son profil puis se reconnecte | Les données sont conservées et un autre étudiant ne peut pas les consulter. |
| Deux demandes se chevauchent et sont acceptées simultanément | Une seule devient confirmée. Le calendrier et les notifications reflètent cette décision. |
| Le propriétaire refuse une demande en attente | L’emprunteur est informé. La demande refusée ne bloque aucune date. |
| Le propriétaire remet un équipement réservé | Le contrôle initial et l’état des accessoires sont enregistrés. L’emprunt passe en cours et le passeport est mis à jour. |
| Le matériel est rendu défectueux | Le défaut est enregistré. Le matériel reste indisponible après réparation tant que l’administrateur ne l’a pas validé. |
| Un retour est confirmé et aucun avis n’est soumis | L’invitation est envoyée et le retour reste clôturé. La disponibilité suit l’état du matériel et le calendrier. |
| Un visiteur scanne le QR code | Le passeport public s’affiche sans identité ni coordonnées d’emprunteur. |
| Un équipement est payant ou gratuit | Le prix est affiché en DH ou la carte affiche Gratuit. La réservation reprend le total calculé par le serveur. |
