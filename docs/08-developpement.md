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

La suite `src/lib/loans.test.ts` couvre le cycle de prêt en mémoire. Le test PostgreSQL de la contrainte d’exclusion et la recette de l’annulation depuis l’interface portent sur deux niveaux distincts. Le parcours d’annulation dans l’interface reste à réaliser. Voir aussi les [scénarios de recette](06-fonctionnalites.md#scénarios-de-recette).

## Base de données

Pour une nouvelle installation locale, copier `.env.example` vers `.env`, renseigner `POSTGRES_PASSWORD` avec un mot de passe aléatoire et compléter `DATABASE_URL` avec les mêmes identifiants et le port local. Le fichier `.env` reste ignoré par Git. Le port par défaut est `127.0.0.1:5433`.

```sh
docker compose up -d --wait
npm run db:migrate
docker compose ps
```

`npm run db:migrate` lit les variables locales `POSTGRES_*` et cible exclusivement `127.0.0.1`. `npm run db:generate` utilise `drizzle.config.ts` et compare `src/db/schema.ts` aux instantanés dans `drizzle/migrations/` sans connexion à PostgreSQL. La contrainte d’exclusion des créneaux est déclarée directement dans la migration initiale.

Le volume Docker `postgres_data` conserve les données après `docker compose down`. Les identifiants d’initialisation sont pris en compte lors de la création d’un volume vide. Changer les variables par la suite ne change pas les identifiants de la base existante.

Le client Drizzle côté serveur lit `DATABASE_URL`. En hébergement, fournir une URL distincte avec TLS et les droits applicatifs nécessaires. Prévoir une connexion directe et un compte de migration distincts avant toute application de migration en production. La commande locale ne lit pas ces paramètres de production.

## Authentification locale

Appliquer les migrations, définir `SESSION_SECRET` avec au moins 32 octets aléatoires et ouvrir l’origine indiquée par `APP_URL`. Les POST d’authentification vérifient cette origine exacte. Avec la configuration d’exemple, utiliser `http://localhost:8080`.

Les parcours disponibles sont `/inscription`, `/connexion`, `/espace` et la déconnexion depuis l’espace. Les cookies sont sécurisés en HTTPS et le mode HTTP est limité à la boucle locale en développement. L’inscription de démonstration fonctionne sans confirmation par e-mail. La réinitialisation du mot de passe reste hors de ce parcours.

Les tests d’intégration s’exécutent avec `RELAB_TEST_DATABASE_URL` pointant vers PostgreSQL Docker sur la boucle locale. Ils créent et suppriment leur propre base de test.


## Déploiement
Le déploiement cible est **Vercel**. Configurer la branche de production et les préversions une fois le build applicatif vérifié. Voir [10-deploiement.md](10-deploiement.md).
