# Architecture

Cette page décrit l’architecture cible. Les chemins sous `src/`, les migrations et les scripts ci-dessous sont à implémenter.

```text
┌──────────────────────────────┐
│ Navigateur                   │
│ React + Router + Query       │
└──────────────┬───────────────┘
               │ HTTPS + cookie de session
┌──────────────▼───────────────┐
│ Vercel                       │
│ CDN  │  Functions (SSR +     │
│      │  fonctions serveur)  │
└───┬──────────┬───────────┬───┘
    │          │           │
┌───▼────┐ ┌───▼─────┐ ┌───▼──────┐
│ Neon   │ │ Vercel  │ │ Resend   │
│ (SQL)  │ │ Blob    │ │ (e-mails)│
└────────┘ └─────────┘ └──────────┘
```

Neon et Resend sont installés depuis le **Marketplace Vercel** : leur configuration et leurs clés sont gérées dans le même projet Vercel.

## Arborescence
```text
src/
├── routes/                  # 1 fichier = 1 page
│   ├── __root.tsx           # Layout global, en-tête, pied de page
│   ├── index.tsx            # Accueil
│   ├── catalogue.tsx
│   ├── equipement.$slug.tsx
│   ├── kits.tsx
│   ├── passeport.$slug.tsx
│   ├── connexion.tsx / inscription.tsx
│   ├── mot-de-passe-oublie.tsx / reset-password.tsx
│   └── _authenticated/      # Pages protégées
│       ├── route.tsx        # Garde : redirige si non connecté
│       ├── espace.tsx
│       ├── tableau-de-bord.tsx
│       └── restitution.$id.tsx
├── components/relab/        # Composants métier (layout, cartes, auth)
├── components/ui/           # Composants shadcn/ui
├── lib/
│   ├── auth.tsx             # Contexte de session
│   ├── relab.ts             # Types + règles métier
│   ├── my-data.ts           # Requêtes de l'utilisateur
│   └── relab.test.ts        # Tests
├── db/
│   ├── schema.ts            # Schéma Drizzle
│   └── client.ts            # Connexion Neon
└── server/                  # Fonctions serveur (auth, réservation, upload)
drizzle/migrations/          # Historique du schéma
scripts/                     # Application des migrations et données de démonstration
```

## Flux d'une réservation
1. La fiche charge les périodes confirmées sans divulguer l’identité des emprunteurs. Le serveur valide les dates et calcule le total en DH.
2. Une fonction serveur relit la session et enregistre la demande en attente. Le propriétaire peut l’accepter ou la refuser.
3. À l’acceptation, le serveur contrôle les droits du propriétaire, l’état du matériel et les chevauchements. La vérification des disponibilités et le passage à l’état confirmé sont protégés par la base dans la même opération.
4. La remise déclenche le contrôle initial et l’ouverture de l’emprunt. La confirmation du retour enregistre `returned_at`, met à jour le passeport et déclenche les invitations à évaluer.
5. Un défaut empêche la remise en disponibilité jusqu’à la validation administrative après réparation. Les avis restent indépendants de cette décision.

Les conditions et résultats attendus figurent dans le [cahier des charges fonctionnel](06-fonctionnalites.md).

## Sécurité côté serveur
Aucune requête de données personnelles n'est faite depuis le navigateur : chaque fonction serveur relit la session (cookie signé), vérifie les droits, puis interroge Neon. Le client ne reçoit que les données autorisées.
