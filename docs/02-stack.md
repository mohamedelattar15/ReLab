# Stack technique

Les dépendances déclarées figurent dans [package.json](../package.json). Les composants d’interface, les intégrations et les services d’hébergement décrits ici font partie de la cible.

## Frontend
| Outil | Rôle |
|---|---|
| **React 19** | Construction de l'interface |
| **TypeScript** | Typage statique, moins d'erreurs |
| **TanStack Start v1** | Framework full-stack : routage par fichiers, SSR, fonctions serveur |
| **TanStack Router** | Navigation typée entre les pages |
| **TanStack Query** | Chargement, cache et rafraîchissement des données |
| **Vite 8** | Serveur de développement et build |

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
| **`pg`** | Pilote PostgreSQL déclaré dans le projet pour le runtime Node.js |
| **Vercel Blob** | Stockage des photos (équipements, passeport) |
| **Resend** (via le Marketplace Vercel) | E-mails de vérification et de réinitialisation |
| **Sessions signées + `scrypt`** | Authentification par cookie `httpOnly`, mots de passe hachés |

## Qualité
| Outil | Rôle |
|---|---|
| **Vitest** | Tests unitaires des règles métier |
| **ESLint / Prettier (envisagés)** | Qualité et formatage |

## Pourquoi ce choix ?
- **Rapide** : SSR + CDN Vercel = pages servies près de l'utilisateur.
- **Contrôle des accès** : chaque fonction serveur doit vérifier les autorisations.
- **Maintenable** : typage de bout en bout.
- **Coût de départ limité** : les offres gratuites sont envisageables pour la démonstration, selon les quotas et conditions.

## Hébergement
La cible de déploiement est **Vercel**. Neon et Resend seront configurés au moment du déploiement. Détail dans [10-deploiement.md](10-deploiement.md).
