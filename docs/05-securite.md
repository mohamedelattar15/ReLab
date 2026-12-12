# Sécurité

Règles à appliquer lors de l’implémentation.

## Authentification
- Comptes par e-mail + mot de passe, mots de passe hachés avec `scrypt` (sel unique par compte).
- Session stockée dans un cookie `httpOnly`, `secure`, `sameSite=lax`, signé avec `SESSION_SECRET`.
- Confirmation par e-mail (Resend) et réinitialisation du mot de passe par lien à durée limitée.
- Les pages sous `_authenticated/` redirigent vers `/connexion` si l'utilisateur n'est pas connecté.

## Contrôle d'accès
Les fonctions serveur vérifient les autorisations pour chaque action. Neon prend en charge la sécurité au niveau des lignes avec PostgreSQL. Le recours à ces politiques en complément des contrôles serveur reste à décider.

| Donnée | Lecture | Création | Modification | Suppression |
|---|---|---|---|---|
| profiles | soi-même | soi-même | soi-même | interdite |
| equipment | si disponible, ou propriétaire / emprunteur | propriétaire | propriétaire | propriétaire |
| reservations | emprunteur ou propriétaire de la réservation | emprunteur | propriétaire pour la décision et le suivi du retour, selon l’état de la réservation | interdite |
| reviews | avis matériel pour les équipements visibles, avis étudiant limité à son auteur et à sa cible | participant après restitution, selon la cible autorisée | interdite | interdite |

## Bonnes pratiques
- Aucune requête de données personnelles depuis le navigateur : le client appelle des fonctions serveur.
- Identité toujours relue depuis la session serveur, jamais depuis des données envoyées par le client.
- Validation des entrées avec Zod avant toute écriture en base.
- Données personnelles (téléphone, e-mail) visibles par leur seul propriétaire.
- Uploads de photos limités en type (JPEG/PNG/WebP) et en taille, stockés dans Vercel Blob.
- Aucun secret dans le bundle client : les variables `DATABASE_URL`, `SESSION_SECRET`, `BLOB_READ_WRITE_TOKEN` et `RESEND_API_KEY` restent côté serveur.

## Contrôles à vérifier

- Le passeport et le calendrier publics ne révèlent ni l’identité ni les coordonnées des emprunteurs.
- Seul le propriétaire peut confirmer la restitution de son matériel. Seul un administrateur peut autoriser la remise en disponibilité après réparation.
- Deux confirmations simultanées ne peuvent pas réserver le même équipement sur des dates qui se chevauchent.
