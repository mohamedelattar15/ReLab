# Architecture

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
scripts/                     # db:apply, db:seed
```

## Flux d'une réservation
1. L'étudiant ouvre une fiche → chargement de l'équipement et des plages réservées (`get_booked_ranges`).
2. Il choisit des dates → le prix total est calculé (`relab.ts`).
3. Appel d'une fonction serveur `reserverEquipement` → la session est relue côté serveur, la base vérifie que `borrower_id` = utilisateur connecté et qu'aucune réservation ne se chevauche.
4. Le propriétaire confirme le retour → `returned_at` est renseigné.
5. Un avis peut être déposé.

## Sécurité côté serveur
Aucune requête de données personnelles n'est faite depuis le navigateur : chaque fonction serveur relit la session (cookie signé), vérifie les droits, puis interroge Neon. Le client ne reçoit que les données autorisées.
