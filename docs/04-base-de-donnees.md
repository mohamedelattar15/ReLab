# Base de données

## profiles
Profil de l'étudiant, créé automatiquement à l'inscription.
`nom`, `prenom`, `email`, `etablissement`, `filiere`, `telephone`.

## equipment
Matériel publié.
`slug`, `name`, `category`, `description`, `price_per_day`, `condition`, `rating`, `review_count`, `image_key`, `specs` (JSON), `accessories` (liste), `owner_id`, `owner_name`, `location`, `available`.

## reservations
`equipment_id`, `borrower_id`, `owner_id`, `start_date`, `end_date`, `status` (ex. `confirmee`), `total`, `returned_at`.

## reviews
`equipment_id`, `reservation_id`, `author_id`, `author_name`, `kind` (`materiel`…), `rating` (1–5), `comment`.

## Relations
```text
equipment 1 ── n reservations
equipment 1 ── n reviews
reservations 1 ── n reviews
auth.users 1 ── 1 profiles
```

## Fonctions
- **get_booked_ranges(equipment_id)** : renvoie seulement les dates réservées d'un équipement (pas l'identité des emprunteurs).
- **Contrôle d'accès** : assuré par les fonctions serveur (voir [05-securite.md](05-securite.md)), pas par la base.
