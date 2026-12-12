# ReLab

ReLab est un projet universitaire de plateforme web de partage et de location de matériel entre étudiants. Il vise à faciliter l’accès au matériel nécessaire aux projets, comme les cartes Arduino, les capteurs, les multimètres et les kits de robotique.

> Le matériel dont vous avez besoin, au moment où vous en avez besoin.

## État du projet

Le dépôt contient le cahier des charges, la présentation de conception et le socle technique. L’interface, les fonctions serveur, le schéma de données, les migrations et les tests métier restent à développer.

## Parcours prévus

- **Trouver du matériel** — consulter le catalogue et les kits, voir les caractéristiques, les avis, le calendrier et le prix en DH ou la mention « Gratuit ».
- **Réserver** — choisir des dates et envoyer une demande au propriétaire. Les dates sont bloquées après validation et vérification finale de la disponibilité.
- **Emprunter et restituer** — contrôler l’état et les accessoires à la remise et au retour. Le passeport numérique, accessible par QR code, retrace l’historique du matériel.
- **Traiter les anomalies** — enregistrer les défauts et attendre la validation d’un administrateur avant de remettre en circulation un matériel réparé.
- **Gérer son espace étudiant** — retrouver ses réservations, ses emprunts et ses équipements. Après le retour, les étudiants peuvent s’évaluer sans bloquer la clôture de l’emprunt.

## Socle technique

React et TypeScript pour l’interface, TanStack Start et Vite pour le routage et l’exécution, Tailwind CSS pour les styles, PostgreSQL et Drizzle pour les données, Vitest pour les tests. Le déploiement sur Vercel est prévu.

## Préparer l’environnement local

Prérequis : **Node.js 24.x** et npm.

```sh
npm ci
```

Une fois les sources ajoutées, les commandes suivantes serviront au développement.

| Commande | Usage |
|---|---|
| `npm run dev` | Démarrer le serveur de développement sur le port `8080`. |
| `npm run build` | Générer le build et vérifier les types. |
| `npm test` | Exécuter les tests Vitest. |
| `npm run db:generate` | Générer les migrations à partir du schéma Drizzle. |

Le fichier [`.env.example`](.env.example) liste les variables à renseigner lors de l’intégration de la base, des sessions, des photos et des e-mails.

## Documentation

- [Prompt initial](relab_prompt.md) — besoins utilisateur et écrans attendus.
- [Présentation de conception](relab.pdf) — algorithmes et règles métier du cycle d’emprunt.
- [Cahier des charges fonctionnel](docs/06-fonctionnalites.md) — parcours, règles d’accès et scénarios de recette.
- [Documentation du projet](docs/README.md) — architecture, données, sécurité, design et déploiement.
