# Déploiement sur Vercel

ReLab tourne **uniquement sur Vercel**, sur le plan **Hobby (gratuit)**. La base de données, le stockage des photos et l'envoi des e-mails sont fournis par le **Marketplace Vercel** : un seul compte, une seule facture (ici, zéro).

## Architecture d'hébergement

| Brique | Service | Plan gratuit |
|---|---|---|
| Site (SSR) + fonctions serveur | Vercel Functions (Fluid compute) | 1 M invocations, 4 h CPU/mois |
| Base PostgreSQL | Neon (Marketplace) | 512 MB, 190 h compute, 10 bases |
| Photos | Vercel Blob | 1 GB, 10 000 opérations simples, 2 000 avancées |
| E-mails | Resend (Marketplace) | 3 000 mails/mois |

> Vercel Postgres n'existe plus : il a été migré vers Neon en décembre 2024. Le plan Hobby de Vercel correspond au plan **Neon Free**.

## 1. Préparer le projet

```sh
npm install
npm run build      # vérifie que le build local passe avant de déployer
```

`vite.config.ts` doit contenir le plugin `nitro()` : il compile le serveur en Vercel Functions. Vercel détecte ensuite TanStack Start automatiquement (aucune commande de build à saisir).

Node.js **24+** est requis.

## 2. Créer les ressources dans Vercel

1. Pousser le dépôt sur GitHub, puis **Add New → Project** et importer le dépôt.
2. Dans l'onglet **Storage**, installer **Neon** depuis le Marketplace. Vercel ajoute `DATABASE_URL` au projet.
3. Toujours dans **Storage**, créer un store **Blob** (accès public). Vercel ajoute `BLOB_READ_WRITE_TOKEN`.
4. Dans **Integrations**, installer **Resend** et ajouter `RESEND_API_KEY`.

## 3. Variables d'environnement

**Settings → Environment Variables** (Production, Preview, Development) :

| Variable | Origine |
|---|---|
| `DATABASE_URL` | ajoutée par Neon — utiliser la chaîne **pooler** (port `6543`) |
| `BLOB_READ_WRITE_TOKEN` | ajoutée par Vercel Blob |
| `RESEND_API_KEY` | ajoutée par Resend |
| `SESSION_SECRET` | à générer : `openssl rand -hex 32` |
| `APP_URL` | URL publique, ex. `https://relab.vercel.app` |

Après toute modification d'une variable, **redéployer** : les déploiements existants gardent les anciennes valeurs.

## 4. Initialiser la base

Depuis un poste local, avec le `.env` renseigné :

```sh
npm run db:apply   # applique drizzle/migrations sur DATABASE_URL
npm run db:seed    # données de démonstration (équipements, kits, comptes)
```

## 5. Déployer

- **Via Git** : chaque push sur `main` publie en production, chaque branche obtient une URL de préversion.
- **Via CLI** : `npx vercel` (préversion) puis `npx vercel --prod`.

Si Vercel ne détecte pas le framework (monorepo, ancien projet), forcer le preset **TanStack Start** dans les réglages du projet ou dans `vercel.json`.

## 6. Vérifier

- La page d'accueil s'affiche avec du contenu rendu côté serveur.
- La navigation entre les pages fonctionne (si les routes renvoient 404 : le plugin `nitro()` manque).
- Une inscription crée bien une ligne dans `profiles`.
- Un upload de photo arrive dans Vercel Blob.

## Limites du plan gratuit

| Limite | Impact | Contournement |
|---|---|---|
| Blob : 2 000 opérations avancées/mois | 1 opération par upload ≈ 60 photos/mois | Compresser, limiter à 3–4 photos par équipement |
| Blob : quota dépassé = blocage 30 jours | Pas de dépassement payant sur Hobby | Surveiller l'usage dans le dashboard |
| Neon : veille après inactivité | ~1 s à la première requête | Acceptable |
| 1 membre d'équipe | Un seul compte déploie | Collaborer via GitHub |
| Usage non commercial | Projet académique = OK | Plan Pro si monétisation |

## Coût

**0 $** : Vercel Hobby + Neon Free + Vercel Blob + Resend Free.
