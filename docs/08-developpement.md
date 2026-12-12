# Développement

Ce plan fixe le premier parcours à livrer, du catalogue à la restitution. Les décisions ci-dessous s’appliquent à ce premier périmètre. Les scénarios de recette restent à exécuter.

## Règles du premier parcours

| Sujet | Décision |
|---|---|
| Dates et prix | Utiliser les dates civiles du Maroc. Le jour de remise est inclus et le jour de retour est exclu du calcul. La date de retour doit être postérieure à la date de remise. Du 9 au 12 mars à 20 DH par jour, le total affiché est de 60 DH. Le même calcul s’applique à un prêt gratuit, avec un total de 0 DH. |
| Créneaux | Deux périodes adjacentes peuvent être confirmées. La remise suivante n’a lieu qu’après confirmation du retour précédent. Une demande en attente ne bloque aucun créneau. À la confirmation, une seule opération contrôle l’état du matériel, les chevauchements et les droits du propriétaire. |
| Fiche et disponibilité | Une fiche publiée reste consultable même quand l’équipement est occupé ou défectueux. La fiche indique le motif de l’indisponibilité. Un défaut ou un emprunt en retard bloque les nouvelles confirmations tant que le problème subsiste. |
| Réservation déjà confirmée | Conserver la réservation et son créneau tant que le propriétaire n’a pas statué. Signaler le risque dans l’espace de l’emprunteur dès qu’une réservation est identifiée comme affectée. Si la remise ne peut pas être honorée, le propriétaire annule avec un motif visible par l’emprunteur, qui peut faire une nouvelle demande. |
| Restitution et réparation | Le propriétaire enregistre les contrôles de remise et de retour. Si le contrôle final échoue, il consigne l’anomalie puis contrôle à nouveau. Une fois le retour confirmé, un défaut bloquant maintient le matériel indisponible jusqu’à la validation administrative après réparation. L’absence d’avis laisse le retour clôturé. |

## Premier parcours à livrer

1. Publier un catalogue de démonstration. Depuis une fiche, permettre à un étudiant connecté de sélectionner des dates et d’envoyer une demande avec son total en DH.
2. Permettre au propriétaire de confirmer ou de refuser la demande. Vérifier que deux acceptations concurrentes sur le même créneau donnent une seule confirmation.
3. Enregistrer la remise, le contrôle initial et le retour. Mettre à jour l’historique et le passeport public sans exposer les données privées. Démontrer un retour normal et un retour avec défaut jusqu’à la décision administrative.
4. Afficher dans le tableau de bord les décisions de réservation, l’indisponibilité qui compromet un prêt et l’invitation à évaluer après le retour. Vérifier qu’une réservation annulée pour défaut cesse de bloquer le calendrier, tandis que le défaut continue de bloquer les nouvelles confirmations.

La démonstration utilise des comptes et des données fictifs, des tarifs simulés et l’adresse fournie par Vercel Hobby. La base Neon et les photos restent dans leurs quotas gratuits. Les envois d’e-mails sont simulés pour la démonstration. L’inscription avec confirmation par e-mail et la récupération de mot de passe par e-mail restent à valider séparément.

## Prérequis
Node.js 24.x et npm.

## Installation
```sh
npm ci
```

Une fois les routes créées dans `src/`, lancer `npm run dev` pour démarrer sur `http://localhost:8080`.

## Variables d'environnement
Fichier `.env` (voir `.env.example`) :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Chaîne PostgreSQL. Pour Neon avec pooler, utiliser l’hôte avec le suffixe `-pooler` et conserver le port fourni par Neon (`5432` par défaut). |
| `SESSION_SECRET` | Signature des cookies de session (32 caractères minimum) |
| `BLOB_READ_WRITE_TOKEN` | Upload des photos vers Vercel Blob |
| `RESEND_API_KEY` | Envoi réel des e-mails de vérification et de réinitialisation, facultatif pour la démonstration |
| `APP_URL` | URL publique du site (liens dans les e-mails) |

Sur Vercel, ces variables se définissent dans **Settings → Environment Variables** (ou sont ajoutées automatiquement par les intégrations du Marketplace).

## Tests
```sh
npm test
```
Les scénarios unitaires portent sur le calcul du prix, les chevauchements et les transitions du cycle de prêt. Les deux vérifications suivantes conditionnent la recette du premier parcours.

| Vérification | Procédure | Critère de réussite |
|---|---|---|
| Annulation d’une réservation compromise | Préparer un prêt et une réservation future déjà confirmée pour le même matériel. Enregistrer un défaut bloquant au retour. Depuis le compte propriétaire, annuler la réservation future en renseignant le motif. Relire le tableau de bord de l’emprunteur et le calendrier. | Le motif est visible pour l’emprunteur concerné. La réservation annulée libère son créneau. Le défaut garde le matériel indisponible pour les nouvelles confirmations. |
| Acceptations simultanées | Dans une base PostgreSQL de test, préparer deux demandes en attente sur le même équipement et des dates qui se chevauchent. Lancer les acceptations en parallèle depuis deux connexions distinctes avec les droits du propriétaire, puis relire les états enregistrés et le calendrier. | Une seule demande est confirmée. La seconde opération signale un conflit. Le calendrier reflète la seule confirmation, quel que soit l’ordre des opérations. |

État actuel de la recette. La suite `src/lib/loans.test.ts` s’arrête au chargement, car le module `src/lib/loans.ts` est absent. Il reste à disposer du parcours d’annulation et d’un schéma PostgreSQL de test pour exécuter les deux vérifications ci-dessus. Voir aussi les [scénarios de recette](06-fonctionnalites.md#scénarios-de-recette).

## Base de données
Une fois le schéma créé dans `src/db/schema.ts`, `npm run db:generate` générera les migrations dans `drizzle/migrations/`. La génération ne nécessite pas de connexion à la base. L’application des migrations et le peuplement des données de démonstration restent à implémenter.


## Déploiement
Le déploiement cible est **Vercel**. Configurer la branche de production et les préversions une fois le build applicatif vérifié. Voir [10-deploiement.md](10-deploiement.md).
