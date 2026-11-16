# Fonctionnalités

| Page | URL | Accès |
|---|---|---|
| Accueil | `/` | public |
| Catalogue (recherche, filtres) | `/catalogue` | public |
| Fiche équipement + réservation | `/equipement/:slug` | public (réserver : connecté) |
| Kits projet | `/kits` | public |
| Passeport matériel | `/passeport/:slug` | public |
| Inscription / Connexion | `/inscription`, `/connexion` | public |
| Mot de passe oublié | `/mot-de-passe-oublie`, `/reset-password` | public |
| Espace personnel (profil) | `/espace` | connecté |
| Tableau de bord | `/tableau-de-bord` | connecté |
| Restitution + avis | `/restitution/:id` | connecté |

## Parcours emprunteur
Catalogue → fiche → choix des dates → réservation → tableau de bord → retour → avis.

## Parcours propriétaire
Publication du matériel → réception des réservations → confirmation de la restitution.
