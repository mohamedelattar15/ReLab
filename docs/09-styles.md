# Système de styles

Le système de styles cible centralise les couleurs dans `src/styles.css`, à créer avec l’interface. Les composants réutilisent les variables du thème.

## Comment ça marche

```text
src/styles.css
   │  définit les variables : --primary, --navy, --soft…
   ▼
Tailwind CSS v4
   │  transforme les variables en classes : bg-primary, text-navy…
   ▼
Composants
   │  utilisent les classes : <Button className="bg-primary">
```

## Les couleurs

| Jeton | Classe Tailwind | Usage |
|---|---|---|
| `--primary` | `bg-primary`, `text-primary` | Boutons et actions principales (bleu moyen) |
| `--navy` | `text-navy`, `bg-navy` | Titres et navigation (bleu marine) |
| `--soft` | `bg-soft` | Fonds de sections (bleu très clair) |
| `--muted` | `bg-muted`, `text-muted-foreground` | Textes secondaires, zones discrètes |
| `--accent` | `bg-accent` | Accent violet `#8274C9` (badges, mises en avant) |
| `--destructive` | `bg-destructive` | Actions dangereuses (suppression) |
| `--success` / `--warning` | `text-success`, `text-warning` | États de succès et d'avertissement |
| `--border` | `border` | Bordures des cartes et champs |

Les valeurs sont à définir en **oklch** dans le bloc `:root`. Un bloc `.dark` peut les remplacer si un thème sombre est ajouté.

## Les polices

| Police | Usage |
|---|---|
| **Plus Jakarta Sans** | Titres (`h1`–`h4`), via `--font-display` |
| **Manrope** | Texte courant, via `--font-sans` |

Charger les polices avec une balise `<link>` dans le futur layout `src/routes/__root.tsx`.

## Ombres et dégradés

| Jeton | Classe | Usage |
|---|---|---|
| `--shadow-card` | `shadow-card` | Ombre douce des cartes |
| `--shadow-lift` | `shadow-lift` | Ombre prononcée au survol |
| `--gradient-hero` | `bg-hero` | Dégradé bleu de la bannière d'accueil |

## Ajouter une nouvelle couleur

1. Ajouter la variable dans `:root` (et dans `.dark` pour le thème sombre) :
   ```css
   :root { --ma-couleur: oklch(0.7 0.1 200); }
   ```
2. L'enregistrer dans le bloc `@theme inline` :
   ```css
   --color-ma-couleur: var(--ma-couleur);
   ```
3. L'utiliser partout : `bg-ma-couleur`, `text-ma-couleur`…

## Règle d'or

❌ `className="bg-[#3979C9]"` — interdit, casse le thème.
✅ `className="bg-primary"` — correct, suit le thème automatiquement.
