# Base de données

Le [schéma Drizzle](../src/db/schema.ts) et la [migration initiale](../drizzle/migrations/0000_initial_schema.sql) définissent le modèle persistant. Le [guide local](08-developpement.md#base-de-données) décrit le démarrage Docker et l’application des migrations.

## users
Compte d’authentification associé à un profil. Conserver un identifiant de compte, l’e-mail unique et le mot de passe haché. Les jetons de réinitialisation sont à usage unique et expirent.

## profiles
Profil de l'étudiant, créé automatiquement à l'inscription.
`nom`, `prenom`, `email`, `etablissement`, `filiere`, `telephone`.

## equipment
Matériel publié.
`slug`, `name`, `category`, `description`, `price_per_day`, `condition`, `rating`, `review_count`, `image_key`, `specs` (JSON), `accessories` (liste), `owner_id`, `owner_name`, `location`, `available`.

## reservations
`equipment_id`, `borrower_id`, `owner_id`, `start_date`, `end_date`, `status` (ex. `confirmee`), `total`, `returned_at`.

Le cycle couvre les états en attente, refusée, confirmée, en cours et restituée. Les demandes en attente et refusées ne bloquent aucun créneau. À l’acceptation, les réservations qui bloquent le calendrier sont contrôlées dans une transaction qui empêche les doubles confirmations.

## Contrôles et remise en disponibilité

Associer à l’équipement et, lorsque pertinent, à la réservation les contrôles de remise et de retour, l’état des accessoires, les observations, les photos et les défauts constatés. Conserver la décision de validation après réparation et l’identité de l’administrateur responsable. La vue publique du passeport ne publie pas les identités des emprunteurs ni les dossiers privés.

## reviews
`equipment_id`, `reservation_id`, `author_id`, `kind` (matériel ou étudiant), `reviewed_user_id` pour un avis sur un étudiant, `rating` (1–5), `comment`.

Un participant ne peut soumettre qu’un avis par cible pour une réservation restituée. Le serveur valide la cible d’après la réservation.

## Relations
```text
equipment 1 ── n reservations
equipment 1 ── n reviews
reservations 1 ── n reviews
users 1 ── 1 profiles
```

## Fonctions
- `get_booked_ranges(equipment_id)` renvoie les créneaux bloqués sans divulguer l’identité des emprunteurs.
- Les fonctions serveur vérifient les autorisations. La base garantit l’intégrité et la cohérence des confirmations concurrentes. Voir le [guide de sécurité](05-securite.md).
