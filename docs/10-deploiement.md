# Déploiement sur Vercel

Procédure cible pour déployer ReLab sur **Vercel** une fois l’application implémentée. Les services prévus sont Neon pour la base, Vercel Blob pour les photos et Resend pour les e-mails. Les quotas et conditions des offres doivent être vérifiés avant le déploiement.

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

Utiliser Node.js **24.x**.

## 2. Créer les ressources dans Vercel

1. Pousser le dépôt sur GitHub, puis **Add New → Project** et importer le dépôt.
2. Dans l'onglet **Storage**, installer **Neon** depuis le Marketplace. Vercel ajoute `DATABASE_URL` au projet.
3. Dans **Storage**, créer un store **Blob** public pour les images destinées au catalogue. Prévoir un accès privé et contrôlé pour les photos des dossiers de contrôle. Vercel fournit le jeton du store dans les variables d’environnement.
4. Dans **Integrations**, installer **Resend** et ajouter `RESEND_API_KEY`.

## 3. Variables d'environnement

**Settings → Environment Variables** (Production, Preview, Development) :

| Variable | Origine |
|---|---|
| `DATABASE_URL` | chaîne fournie par Neon. Utiliser l’hôte `-pooler` pour l’application et le port fourni par Neon (`5432` par défaut). |
| `BLOB_READ_WRITE_TOKEN` | ajoutée par Vercel Blob |
| `RESEND_API_KEY` | ajoutée par Resend |
| `SESSION_SECRET` | à générer : `openssl rand -hex 32` |
| `APP_URL` | URL publique, ex. `https://relab.vercel.app` |

Après toute modification d'une variable, **redéployer** : les déploiements existants gardent les anciennes valeurs.

## 4. Initialiser la base

Une fois le schéma créé, générer les migrations avec `npm run db:generate`. Les scripts d’application et de peuplement restent à créer. Utiliser l’URL de connexion directe recommandée par Neon lors de l’application des migrations.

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
| Blob | Les uploads simples, les envois en plusieurs parties et les autres opérations consomment le quota selon leur type. | Suivre la consommation dans le tableau de bord. |
| Blob : quota dépassé = blocage 30 jours | Pas de dépassement payant sur Hobby | Surveiller l'usage dans le dashboard |
| Neon : veille après inactivité | ~1 s à la première requête | Acceptable |
| 1 membre d'équipe | Un seul compte déploie | Collaborer via GitHub |
| Usage non commercial | Projet académique = OK | Plan Pro si monétisation |

## Coût

Le déploiement peut rester dans les offres gratuites si l’usage respecte leurs limites. Vérifier les conditions au moment de créer les ressources.
