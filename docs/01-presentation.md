# Présentation du projet ReLab

## Description du projet (cahier des charges)

**ReLab** est un projet de plateforme web dédiée au **partage et à la location temporaire de matériel universitaire entre étudiants**.

L’application doit permettre aux étudiants de **prêter, emprunter et louer temporairement** du matériel universitaire, notamment des cartes Arduino, des kits électroniques, des instruments de mesure, des capteurs et des Raspberry Pi.

Le [prompt initial](../relab_prompt.md) décrit le besoin utilisateur. La [présentation de conception](../relab.pdf) décrit les règles métier. Le dépôt contient actuellement le socle de configuration et la documentation. Le développement de l’application et son déploiement restent à réaliser.

## Problème

Les étudiants ont besoin ponctuellement de matériel coûteux pour leurs projets (Arduino, Raspberry Pi, oscilloscopes, capteurs…), alors que du matériel dort inutilisé chez d'autres étudiants.

## Solution

- Un **catalogue** de matériel publié par les étudiants, avec recherche et filtres.
- Une **demande de réservation** avec prix calculé en DH, validation par le propriétaire et vérification finale des dates.
- Une **restitution contrôlée** par le propriétaire, suivie d’une invitation à l’évaluation. Un matériel défectueux passe par une réparation et une validation administrative avant sa remise en disponibilité.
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
| Violet doux | `#8274C9` | Accents |

Interface adaptée mobile, tablette et ordinateur. Voir [07-design.md](07-design.md) et [09-styles.md](09-styles.md).

## Fonctionnalités demandées

Les pages, les règles d’accès et les scénarios de recette sont décrits dans le [cahier des charges fonctionnel](06-fonctionnalites.md).

## Exigences techniques du brief

- Navigation interactive entre plusieurs pages en français.
- Photos et données de démonstration réalistes issues du domaine de l’ingénierie.
- Conservation des comptes et des opérations dans une base PostgreSQL.
- Formulaires et actions utilisables de bout en bout, avec authentification et autorisations vérifiées côté serveur.

## Objectif mesuré

Les étudiants obtiennent le matériel de laboratoire dont leurs projets ont besoin, au moment voulu.
**Indicateur :** nombre d'emprunts dont la restitution est confirmée par le propriétaire, chaque semaine.

## Utilisateurs

- **Emprunteur** : cherche et réserve du matériel.
- **Propriétaire** : publie son matériel et confirme les retours.
- **Administrateur** : valide la remise en disponibilité après réparation.

## Stack technique cible

React 19 · TypeScript · TanStack Start v1 · Vite · Tailwind CSS v4 · shadcn/ui · TanStack Query · Vercel (Functions, Blob) · Neon (PostgreSQL) · Resend · Vitest.

Détail complet dans [02-stack.md](02-stack.md).
