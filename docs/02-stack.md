# Stack technique

## Frontend
| Outil | Rôle |
|---|---|
| **React 19** | Construction de l'interface |
| **TypeScript** | Typage statique, moins d'erreurs |
| **TanStack Start v1** | Framework full-stack : routage par fichiers, SSR, fonctions serveur |
| **TanStack Router** | Navigation typée entre les pages |
| **TanStack Query** | Chargement, cache et rafraîchissement des données |
| **Vite 7** | Serveur de développement et build |

## Style
| Outil | Rôle |
|---|---|
| **Tailwind CSS v4** | Styles utilitaires, thème défini dans `src/styles.css` |
| **shadcn/ui** (Radix UI) | Composants accessibles : boutons, dialogues, formulaires… |
| **lucide-react** | Icônes |
| **sonner** | Notifications |

## Backend
| Outil | Rôle |
|---|---|
| **Vercel Functions** (Fluid compute) | Exécution du rendu serveur (SSR) et des fonctions serveur |
| **Neon** (via le Marketplace Vercel) | Base PostgreSQL serverless |
| **Drizzle ORM + Drizzle Kit** | Accès typé à la base et migrations SQL versionnées (`drizzle/migrations`) |
| **`@neondatabase/serverless`** | Driver HTTP adapté aux fonctions serverless |
| **Vercel Blob** | Stockage des photos (équipements, passeport) |
| **Resend** (via le Marketplace Vercel) | E-mails de vérification et de réinitialisation |
| **Sessions signées + `scrypt`** | Authentification par cookie `httpOnly`, mots de passe hachés |

## Qualité
| Outil | Rôle |
|---|---|
| **Vitest** | Tests unitaires des règles métier |
| **ESLint / Prettier** | Qualité et formatage |

## Pourquoi ce choix ?
- **Rapide** : SSR + CDN Vercel = pages servies près de l'utilisateur.
- **Sûr** : les autorisations sont vérifiées côté serveur, dans chaque fonction serveur.
- **Maintenable** : typage de bout en bout.
- **Gratuit** : hébergement, base, stockage et e-mails sur les plans gratuits de Vercel, Neon et Resend.

## Hébergement
Tout tourne sur **Vercel** (plan Hobby). La base Neon et les e-mails Resend sont installés depuis le **Marketplace Vercel** : un seul compte, une seule facture, et les clés sont ajoutées automatiquement aux variables d'environnement. Détail dans [10-deploiement.md](10-deploiement.md).
