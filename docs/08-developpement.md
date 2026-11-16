# Développement

## Prérequis
Node.js 20+ (ou Bun).

## Installation
```sh
npm install
npm run dev        # http://localhost:8080
```

## Variables d'environnement
Fichier `.env` (voir `.env.example`) :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Chaîne de connexion Neon (utiliser le **pooler**, port `6543`) |
| `SESSION_SECRET` | Signature des cookies de session (32 caractères minimum) |
| `BLOB_READ_WRITE_TOKEN` | Upload des photos vers Vercel Blob |
| `RESEND_API_KEY` | Envoi des e-mails de vérification et de réinitialisation |
| `APP_URL` | URL publique du site (liens dans les e-mails) |

Sur Vercel, ces variables se définissent dans **Settings → Environment Variables** (ou sont ajoutées automatiquement par les intégrations du Marketplace).

## Tests
```sh
npx vitest run
```
Les tests (`src/lib/relab.test.ts`) vérifient les règles métier (calcul du prix, dates…).

## Base de données
Les changements de schéma sont des fichiers SQL dans `drizzle/migrations/`, appliqués dans l'ordre.

```sh
npm run db:apply   # applique les migrations sur DATABASE_URL
npm run db:seed    # insère les données de démonstration
```

## Déploiement
Le projet est déployé sur **Vercel** (plan Hobby, gratuit) : chaque push sur `main` publie en production, chaque branche obtient une URL de préversion. Le plugin Nitro compile le serveur en Vercel Functions. Procédure complète dans [10-deploiement.md](10-deploiement.md).
