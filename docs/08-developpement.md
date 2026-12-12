# Développement

Le socle technique est disponible. Les commandes qui nécessitent les sources, les migrations ou les tests s’appliqueront une fois ces éléments implémentés.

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
| `RESEND_API_KEY` | Envoi des e-mails de vérification et de réinitialisation |
| `APP_URL` | URL publique du site (liens dans les e-mails) |

Sur Vercel, ces variables se définissent dans **Settings → Environment Variables** (ou sont ajoutées automatiquement par les intégrations du Marketplace).

## Tests
```sh
npm test
```
Les tests à écrire devront couvrir le calcul du prix, les chevauchements, l’acceptation concurrente des demandes et les transitions de restitution. Voir les [scénarios de recette](06-fonctionnalites.md#scénarios-de-recette).

## Base de données
Une fois le schéma créé dans `src/db/schema.ts`, `npm run db:generate` générera les migrations dans `drizzle/migrations/`. La génération ne nécessite pas de connexion à la base. L’application des migrations et le peuplement des données de démonstration restent à implémenter.


## Déploiement
Le déploiement cible est **Vercel**. Configurer la branche de production et les préversions une fois le build applicatif vérifié. Voir [10-deploiement.md](10-deploiement.md).
