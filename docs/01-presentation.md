# Présentation du projet ReLab

## Description du projet (cahier des charges)

**ReLab** est une véritable plateforme web dédiée au **partage et à la location temporaire de matériel universitaire entre étudiants**.

Elle permet aux étudiants de **prêter, emprunter et louer temporairement** du matériel universitaire : cartes Arduino, kits électroniques, instruments de mesure, capteurs, Raspberry Pi…

## Problème

Les étudiants ont besoin ponctuellement de matériel coûteux pour leurs projets (Arduino, Raspberry Pi, oscilloscopes, capteurs…), alors que du matériel dort inutilisé chez d'autres étudiants.

## Solution

- Un **catalogue** de matériel publié par les étudiants, avec recherche et filtres.
- La **réservation** sur des dates précises, avec calcul automatique du prix total.
- Une **restitution confirmée** par le propriétaire, suivie du dépôt d'un avis.
- Un **passeport matériel** qui retrace l'historique et la traçabilité de chaque équipement.
- Des **kits projet** : ensembles de matériel prêts à l'emploi.

## Identité visuelle

Une interface **SaaS moderne et professionnelle** :

| Couleur | Hex | Usage |
|---|---|---|
| Blanc | `#FFFFFF` | Fond principal |
| Bleu marine | `#173B67` | Titres et navigation |
| Bleu moyen | `#3979C9` | Boutons et actions |
| Bleu très clair | `#EAF3FC` | Fonds de sections |

Interface adaptée mobile, tablette et ordinateur. Voir [07-design.md](07-design.md) et [09-styles.md](09-styles.md).

## Fonctionnalités demandées

| Page | URL | Accès |
|---|---|---|
| Accueil (présentation) | `/` | public |
| Catalogue (recherche, filtres) | `/catalogue` | public |
| Fiche équipement + réservation | `/equipement/:slug` | public (réserver : connecté) |
| Kits projet | `/kits` | public |
| Passeport matériel | `/passeport/:slug` | public |
| Inscription / Connexion | `/inscription`, `/connexion` | public |
| Mot de passe oublié | `/mot-de-passe-oublie`, `/reset-password` | public |
| Espace personnel (profil) | `/espace` | connecté |
| Tableau de bord | `/tableau-de-bord` | connecté |
| Restitution + avis | `/restitution/:id` | connecté |

## Exigences techniques du brief

- ✅ **Navigation interactive** entre les pages.
- ✅ **Exemples réalistes** et données fictives (cartes Arduino, kits électroniques, instruments de mesure…).
- ✅ **Vraie base de données** (PostgreSQL Neon via Vercel) pour la sauvegarde persistante des informations.
- ✅ **Formulaires, boutons et fonctionnalités réellement opérationnels** (inscription, connexion, réservation, avis, profil…).
- ✅ **Sécurité** : authentification par e-mail, autorisations vérifiées côté serveur, audit de sécurité corrigé.
- ✅ Le résultat ressemble à une **véritable plateforme universitaire**, prête à être présentée dans le cadre d'un **projet d'ingénieur**.

## Objectif mesuré

Les étudiants obtiennent le matériel de laboratoire dont leurs projets ont besoin, au moment voulu.
**Indicateur :** nombre d'emprunts dont la restitution est confirmée par le propriétaire, chaque semaine.

## Utilisateurs

- **Emprunteur** : cherche et réserve du matériel.
- **Propriétaire** : publie son matériel et confirme les retours.

## Stack technique (résumé)

React 19 · TypeScript · TanStack Start v1 · Vite · Tailwind CSS v4 · shadcn/ui · TanStack Query · Vercel (Functions, Blob) · Neon (PostgreSQL) · Resend · Vitest.

Détail complet dans [02-stack.md](02-stack.md).
