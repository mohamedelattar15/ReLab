# Sécurité

## Authentification
- Comptes par e-mail + mot de passe, mots de passe hachés avec `scrypt` (sel unique par compte).
- Session stockée dans un cookie `httpOnly`, `secure`, `sameSite=lax`, signé avec `SESSION_SECRET`.
- Confirmation par e-mail (Resend) et réinitialisation du mot de passe par lien à durée limitée.
- Les pages sous `_authenticated/` redirigent vers `/connexion` si l'utilisateur n'est pas connecté.

## Contrôle d'accès
Neon ne fournit pas de Row Level Security : **toutes les autorisations sont vérifiées côté serveur**, dans chaque fonction serveur.

| Donnée | Lecture | Création | Modification | Suppression |
|---|---|---|---|---|
| profiles | soi-même | soi-même | soi-même | interdite |
| equipment | si disponible, ou propriétaire / emprunteur | propriétaire | propriétaire | propriétaire |
| reservations | emprunteur ou propriétaire | emprunteur | emprunteur ou propriétaire | interdite |
| reviews | si l'équipement est visible, ou auteur | auteur | interdite | interdite |

## Bonnes pratiques
- Aucune requête de données personnelles depuis le navigateur : le client appelle des fonctions serveur.
- Identité toujours relue depuis la session serveur, jamais depuis des données envoyées par le client.
- Validation des entrées avec Zod avant toute écriture en base.
- Données personnelles (téléphone, e-mail) visibles par leur seul propriétaire.
- Uploads de photos limités en type (JPEG/PNG/WebP) et en taille, stockés dans Vercel Blob.
- Aucun secret dans le bundle client : les variables `DATABASE_URL`, `SESSION_SECRET`, `BLOB_READ_WRITE_TOKEN` et `RESEND_API_KEY` restent côté serveur.

## Audit
Un scan de sécurité a signalé des règles de lecture trop larges (`USING (true)`) sur `equipment` et `reviews` dans l'ancienne version Supabase. Elles ont été remplacées par des conditions précises (migration `0002_tighten_public_read_policies.sql`) puis par des contrôles dans les fonctions serveur.
