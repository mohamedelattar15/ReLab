# AGENTS.md — ReLab

> Document de référence obligatoire pour Codex et tout agent IA intervenant dans ce dépôt.
> Objectif : développer, tester, sécuriser et déployer ReLab progressivement, avec un budget strict de 0 DH.

---

## 1. Mission du projet

ReLab est une application web de prêt et de location de matériel entre étudiants.

L'application doit permettre notamment :

- La consultation d'un catalogue public de matériel.
- La publication et la gestion d'équipements par leurs propriétaires.
- Les demandes de réservation avec dates et prix.
- L'acceptation ou le refus des demandes.
- La gestion des disponibilités et des conflits de réservation.
- Le suivi de la remise et de la restitution du matériel.
- La déclaration des anomalies et la gestion des réparations.
- La consultation d'un passeport public de l'équipement.
- La gestion des comptes et des rôles.
- Un espace personnel et un tableau de bord.

Avant une modification fonctionnelle, consulter `README.md`, le cahier des charges (`docs/06-fonctionnalites.md`) et les sections pertinentes du plan (`docs/08-developpement.md`). Pour le premier parcours à 0 DH, le plan précise les décisions de périmètre, notamment les dates et les e-mails simulés. Le prompt et la présentation décrivent l’intention d’origine.

Ne jamais inventer une règle métier en cas d'ambiguïté : identifier la contradiction et demander une décision.

## 2. Principes non négociables

1. Lire les instructions du dépôt avant de travailler.
2. Examiner le code existant avant de proposer une architecture.
3. Préserver les modifications non validées de Git.
4. Privilégier les changements petits, ciblés et vérifiables.
5. Ne pas ajouter de dépendance sans justification.
6. Ne pas introduire de nouvelle abstraction prématurément.
7. Ne pas dupliquer une fonctionnalité déjà existante.
8. Ne jamais prétendre qu'un test a réussi sans l'avoir exécuté.
9. Signaler les échecs constatés et distinguer les blocages préexistants des régressions liées à la tâche.
10. Ne pas modifier des fichiers sans rapport avec la tâche.
11. Ne jamais supprimer des données, migrations ou configurations sans autorisation.
12. Ne jamais déployer sans validation explicite de l'utilisateur.

## 3. Stack technique

Le socle déclaré dans `package.json` et verrouillé dans `package-lock.json` utilise Node.js 24.x et npm, React 19, TypeScript, TanStack Start, Router et Query, Vite, Nitro, Tailwind CSS, Zod, Drizzle ORM et Drizzle Kit, le pilote PostgreSQL `pg` et Vitest.

La cible d’hébergement utilise Vercel Hobby, Neon Free et Vercel Blob. Resend est facultatif pour l’envoi réel d’e-mails. La présence d’une configuration ou d’une variable d’exemple ne démontre pas que l’intégration fonctionne.

Avant d'utiliser une API, vérifier sa disponibilité dans la version réellement installée.

Ne pas appliquer automatiquement des exemples Next.js à TanStack Start.

Ne pas remplacer TanStack Router par React Router.

Ne pas supposer qu'une intégration envisagée est déjà opérationnelle.

## 4. Sélection des skills

Sélectionner les skills directement utiles à la tâche. Un audit documentaire peut être réalisé sans skill de développement. Pour une revue, utiliser une seule passe principale et ouvrir les guides spécialisés requis par le changement.

### Développement et architecture

- `.agents/skills/incremental-implementation/SKILL.md` — développement par petites étapes vérifiables.
- `.agents/skills/test-driven-development/SKILL.md` — cycle RED → GREEN → REFACTOR pour les changements de comportement.
- `.agents/skills/api-and-interface-design/SKILL.md` — contrats, interfaces et séparation des responsabilités.

### Interface utilisateur

- `.agents/skills/frontend-design/SKILL.md` — conception des interfaces ReLab selon la charte du projet.
- `.agents/skills/vercel-react-best-practices/SKILL.md` — règles React applicables à la stack ReLab.
- `.agents/skills/building-accessible-ui/SKILL.md` — accessibilité WCAG.

### Backend et sécurité

- `.agents/skills/security-and-hardening/SKILL.md` — authentification, autorisations, validation et protection des données.
- `.agents/skills/supabase-postgres-best-practices/SKILL.md` — règles PostgreSQL génériques applicables à Neon.

### Tests et qualité

- `.agents/skills/playwright-best-practices/SKILL.md` — conception des tests de parcours dans le navigateur.
- `.agents/skills/code-review-and-quality/SKILL.md` — revue des changements de code significatifs.

### TanStack

Consulter les guides officiels livrés avec les dépendances lorsque la tâche touche l’API correspondante. Ces fichiers se lisent directement sous `node_modules/`, après installation des dépendances du projet.

- `react-start` — `node_modules/@tanstack/react-start/skills/react-start/SKILL.md`
- `server-functions` — `node_modules/@tanstack/start-client-core/skills/start-core/server-functions/SKILL.md`
- `react-router` — `node_modules/@tanstack/react-router/skills/react-router/SKILL.md`
- `data-loading` — `node_modules/@tanstack/router-core/skills/router-core/data-loading/SKILL.md`

Les guides locaux et la documentation officielle de la version installée sont prioritaires pour les API TanStack.

### Règles d'utilisation

- Lire intégralement le `SKILL.md` du skill retenu avant de l'utiliser.
- Consulter les références annexes à la demande. Éviter les doublons entre revue générale, sécurité, performance et accessibilité.
- Appliquer les règles de ReLab et les API de la version locale en cas de divergence avec un exemple de skill.
- Ne pas installer un skill supplémentaire sans justification.
- Ne pas modifier les skills existants sans autorisation.

## 5. Architecture et conception

Respecter une architecture claire, modulaire et maintenable.

Séparer autant que possible :

- Interface utilisateur.
- Logique métier.
- Validation des données.
- Fonctions serveur.
- Accès à la base de données.
- Authentification et autorisations.
- Services externes.

Principes :

- Les composants React ne doivent pas contenir toute la logique métier.
- La logique métier doit être testable indépendamment de l'interface.
- Les fonctions serveur doivent vérifier les droits d'accès.
- Les schémas Zod doivent valider les entrées externes.
- Les accès SQL doivent rester contrôlés et cohérents.
- Éviter les dépendances circulaires.
- Éviter les fichiers trop volumineux.
- Ne pas créer de couches inutiles pour une simple opération.

Respecter la structure existante avant de créer de nouveaux dossiers.

## 6. Normes TypeScript et React

- Utiliser TypeScript strict.
- Éviter `any`.
- Ne pas utiliser `@ts-ignore` pour masquer un problème.
- Définir les types aux frontières des modules et conserver l’inférence des API TanStack.
- Éviter les composants trop complexes.
- Respecter les règles des hooks React.
- Ne pas déclencher des effets de bord pendant le rendu.
- Utiliser les mécanismes de chargement de TanStack adaptés au contexte.
- Gérer les états de chargement, d’erreur, de résultat vide et de réussite lorsqu’ils peuvent survenir dans le parcours.
- Prévoir les états d'erreur et les cas limites.
- Ne pas introduire de bibliothèque UI sans besoin réel.

## 7. Sécurité obligatoire

La sécurité est une exigence fonctionnelle.

### Authentification

- Ne jamais stocker les mots de passe en clair.
- Suivre la conception de `docs/05-securite.md` : hachage `scrypt` avec un sel propre à chaque compte et cookie de session signé, `HttpOnly`, `SameSite=Lax` et `Secure` en HTTPS.
- Vérifier l’expiration et la révocation des sessions. Réserver les jetons de réinitialisation à un usage unique et limité dans le temps.
- Ne jamais exposer les secrets dans le frontend.

### Autorisations

Définir et vérifier les droits de chaque rôle :

- Visiteur.
- Étudiant connecté.
- Propriétaire de l’équipement concerné.
- Emprunteur de la réservation concernée.
- Administrateur.

Déterminer les droits depuis la session serveur et la relation avec la ressource. Un étudiant peut être propriétaire dans un prêt et emprunteur dans un autre. Une garde de navigation ne remplace pas le contrôle dans la fonction serveur.

Chaque opération sensible doit vérifier les droits côté serveur.

### Données

- Valider les entrées externes à la frontière serveur et utiliser des requêtes SQL paramétrées.
- Ne jamais exposer les identités ou coordonnées privées des emprunteurs dans les passeports publics.
- Une fiche publiée reste consultable quand l’équipement est indisponible. Contrôler séparément le droit de réserver et filtrer les champs renvoyés dans la vue publique.
- Ne pas retourner de données inutiles au frontend.
- Valider le type, le contenu et la taille des fichiers envoyés. Garder les photos de contrôle privées et vérifier les droits à la lecture.
- Limiter les abus et les tentatives répétées.
- Ne jamais enregistrer les mots de passe, tokens ou secrets dans les logs.

Toute vulnérabilité critique doit être corrigée avant le déploiement.

## 8. PostgreSQL et Drizzle ORM

Utiliser PostgreSQL comme source de vérité.

- Définir des clés primaires et étrangères cohérentes.
- Ajouter les contraintes nécessaires au niveau SQL.
- Utiliser des transactions pour les opérations métier atomiques.
- Prévoir les index adaptés aux requêtes réelles.
- Éviter les requêtes N+1.
- Contrôler les suppressions et les relations.
- Utiliser des migrations versionnées.
- Ne jamais modifier manuellement une migration déjà appliquée sans procédure de correction explicite.
- Vérifier les migrations sur une base de test avant production.

### Réservations et concurrence

La confirmation d'une réservation doit être atomique.

Deux demandes incompatibles pour le même équipement ne peuvent aboutir à deux confirmations, y compris lorsque le propriétaire valide depuis deux sessions concurrentes.

Tester la concurrence avec deux connexions PostgreSQL distinctes et des acceptations parallèles.

Un test en mémoire ne constitue pas une preuve de sécurité transactionnelle PostgreSQL.

### Règles de dates

Respecter les règles métier documentées :

- La date de départ est incluse.
- La date de retour est exclue.
- Les demandes en attente ne bloquent pas les dates.
- Deux réservations adjacentes sont possibles.
- La remise suivante attend le retour confirmé du prêt précédent. Un défaut ou un prêt en retard bloque les nouvelles confirmations selon le plan de développement.
- Les réservations confirmées doivent être protégées contre les chevauchements.

Exemple : du 9 au 12 mars représente trois jours facturables.

Les dates métier doivent être cohérentes avec le calendrier civil marocain.

## 9. Interface et accessibilité

Créer une interface moderne, cohérente et adaptée aux étudiants.

Respecter la charte visuelle définie dans les documents du projet.

Exigences :

- Responsive mobile, tablette et ordinateur.
- Navigation clavier.
- Contraste suffisant.
- Labels explicites.
- Formulaires accessibles.
- Focus visible.
- Messages d'erreur compréhensibles.
- États de chargement et de confirmation.
- Images optimisées.
- Composants cohérents et réutilisables.

Viser WCAG 2.2 AA.

Ne pas sacrifier l'accessibilité au profit de l'esthétique.

## 10. Stratégie de test

Utiliser la stratégie de test adaptée au risque.

### Tests unitaires

Tester notamment :

- Calcul des prix.
- Validation des dates.
- Disponibilités.
- Chevauchements.
- Permissions.
- Transitions de réservation.
- Remise et restitution.
- Anomalies et réparations.

### Tests d'intégration

Tester :

- Fonctions serveur.
- Validation des entrées.
- Accès PostgreSQL.
- Transactions.
- Autorisations.
- Gestion des erreurs.

### Tests navigateur

Quand l’application est accessible et qu’un moteur Playwright et son navigateur sont configurés, tester progressivement :

- Inscription et connexion.
- Consultation du catalogue.
- Publication d'un équipement.
- Demande de réservation.
- Acceptation et refus.
- Remise et restitution.
- Déclaration d'anomalie.
- Navigation sur le passeport public.

Ne pas considérer une interface comme validée uniquement parce qu'elle compile.

Le skill Playwright fournit un guide. Le dépôt ne déclare actuellement ni `@playwright/test` ni script de test navigateur. Toute installation supplémentaire relève d’une tâche autorisée.

## 11. Workflow de développement

Adapter le workflow au périmètre autorisé. Pour les changements documentaires ou les audits, contrôler les faits, les références et le diff. Appliquer les étapes d’implémentation aux tâches qui comportent un changement de code.

### Étape 1 — Comprendre

- Lire les instructions.
- Lire les documents métier concernés.
- Examiner les fichiers existants.
- Vérifier `git status`.
- Identifier les skills utiles.

### Étape 2 — Planifier

Pour un changement en plusieurs étapes ou à risque, présenter un plan court :

- Objectif.
- Fichiers concernés.
- Risques.
- Tests à réaliser.

Ne pas lancer une refonte complète pour une petite fonctionnalité.

### Étape 3 — Tester d'abord un changement de comportement

- Écrire ou adapter les tests.
- Exécuter les tests.
- Vérifier qu'ils détectent correctement le comportement manquant.

### Étape 4 — Implémenter

- Appliquer `incremental-implementation` lorsque la tâche se découpe en plusieurs étapes vérifiables.
- Faire le changement minimal.
- Respecter les conventions du dépôt.
- Ne pas modifier les fonctionnalités non concernées.

### Étape 5 — Vérifier

Exécuter les commandes pertinentes :

- `npm test` lance `vitest run` et découvre `src/**/*.test.ts` selon `vitest.config.ts`.
- `npm run build` lance `vite build && tsc --noEmit`. Le contrôle TypeScript intégré ne démarre que si Vite réussit.
- Pour isoler le contrôle TypeScript sous PowerShell, utiliser la version locale avec `& .\node_modules\.bin\tsc.cmd --noEmit`.
- Lancer le lint lorsqu’un script ou une commande de lint est configuré. Exécuter les tests navigateur lorsqu’ils sont disponibles et que le parcours est concerné.

État constaté lors de l’audit du 12 décembre 2026 : le test de prêt importe `./loans`, dont le module est absent. Le build Vite s’arrête sur l’entrée du routeur TanStack manquante. Le schéma indiqué par `drizzle.config.ts` et ses migrations restent à créer. Réévaluer ces blocages à mesure que le dépôt évolue.

### Étape 6 — Revue

Utiliser `code-review-and-quality` pour les changements de code significatifs. Adapter les vérifications à la nature de la tâche et signaler les problèmes préexistants hors périmètre.

Contrôler :

- Bugs.
- Régressions.
- Sécurité.
- Permissions.
- Qualité TypeScript.
- Architecture.
- Performance.
- Accessibilité.
- Couverture des tests.
- Cohérence avec les règles métier.

Corriger les régressions relevant de la tâche et documenter les blocages qui empêchent sa validation.

### Étape 7 — Rapport

Présenter :

- Ce qui a été modifié.
- Les fichiers concernés.
- Les tests exécutés.
- Les résultats réels.
- Les problèmes restants.
- Les risques éventuels.

Ne jamais annoncer qu'une fonctionnalité est terminée si ses critères d'acceptation ne sont pas satisfaits.

## 12. Politique stricte de coût : 0 DH

Le budget de ReLab est de 0 DH.

Cette contrainte s'applique au développement, aux tests et au déploiement.

### Interdictions

- Ne jamais activer un abonnement payant.
- Ne jamais choisir un plan payant.
- Ne jamais activer de facturation à l'usage.
- Ne jamais acheter un domaine.
- Ne jamais acheter des crédits API.
- Ne jamais dépasser volontairement les limites gratuites.
- Ne jamais ajouter une dépendance payante.

### Fournisseurs envisagés

Les services suivants peuvent être étudiés uniquement dans leurs limites gratuites :

- Vercel Hobby pour le déploiement, sous réserve d'éligibilité et d'utilisation non commerciale.
- Neon Free pour PostgreSQL.
- Resend Free en option, si un domaine d’expédition déjà disponible peut être vérifié sans dépense. Pour la démonstration, simuler les e-mails et afficher les notifications métier dans le tableau de bord.
- Vercel Blob Hobby pour les fichiers, dans les quotas gratuits.

Ne pas supposer que ces offres resteront gratuites ou que leurs limites sont permanentes.

Le guide `docs/10-deploiement.md` décrit aussi une intégration avec envoi réel. Pour la démonstration, suivre le périmètre du plan de développement. Vérifier les quotas et l’éligibilité auprès des fournisseurs avant toute intégration. Vercel Hobby limite notamment l’import Git des dépôts détenus par une organisation.

Avant chaque intégration :

1. Consulter la tarification officielle actuelle.
2. Vérifier les quotas gratuits.
3. Vérifier les conditions d'utilisation.
4. Vérifier les exigences de carte bancaire.
5. Vérifier l'existence d'un dépassement facturable.
6. Vérifier les alternatives gratuites.
7. Présenter les risques et demander confirmation si nécessaire.

### Sécurité financière

- Exclure les offres qui facturent automatiquement un dépassement.
- Ne pas enregistrer de moyen de paiement pour ce périmètre à 0 DH.
- Utiliser les alertes de consommation disponibles.
- Préférer un service qui bloque à la limite gratuite plutôt qu'un service qui facture automatiquement.
- En cas de dépassement, arrêter ou réduire la fonctionnalité au lieu de générer des frais.

### Déploiement

- Utiliser le sous-domaine gratuit fourni par la plateforme.
- Ne pas acheter de nom de domaine.
- Ne pas déployer automatiquement une fonctionnalité nécessitant un service payant.
- Prévoir une solution de secours gratuite lorsque c'est réaliste.

**Important :** Vercel Hobby est réservé à un usage personnel et non commercial. Si ReLab devient commercial, ne pas considérer ce plan comme une solution autorisée. Rechercher une alternative compatible avec 0 DH et demander validation.

Le budget nul est une contrainte stricte, pas une simple préférence.

## 13. Gestion des secrets et de l'environnement

- Utiliser `.env` localement.
- Maintenir `.env.example` sans secrets.
- Ne jamais committer les fichiers `.env`.
- Ne jamais afficher les valeurs secrètes dans les rapports.
- Séparer les secrets et les données des environnements de développement, de prévisualisation et de production.
- Vérifier côté serveur les variables requises par le mode actif. Le mode de démonstration avec e-mails simulés ne requiert pas `RESEND_API_KEY`.
- Ne jamais inventer une valeur secrète.

## 14. Git et gestion des modifications

Avant chaque intervention :

- Exécuter `git status`.
- Identifier les changements existants.
- Ne pas écraser le travail de l'utilisateur.

Après intervention :

- Vérifier le diff.
- Supprimer uniquement les modifications temporaires créées par la tâche.
- Ne pas effectuer de commit ou de push sans demande.
- Ne jamais effectuer de reset, rebase destructif ou nettoyage global sans autorisation.

## 15. Déploiement et mise en production

Le déploiement se fait progressivement.

Avant tout déploiement :

1. Build réussi.
2. Tests automatisés réussis.
3. Revue de code terminée.
4. Migrations vérifiées.
5. Secrets de production configurés.
6. Permissions vérifiées.
7. Parcours critiques testés.
8. Limites des services gratuits vérifiées.
9. Absence de risque de facturation confirmée.
10. Autorisation explicite de l'utilisateur.

Après déploiement :

- Vérifier le fonctionnement réel.
- Vérifier les logs.
- Tester les principaux parcours.
- Vérifier les quotas.
- Documenter les limites connues.

Ne jamais présenter un déploiement comme réussi sans avoir vérifié l'URL et le fonctionnement de l'application.

## 16. Priorité des instructions

Respecter les instructions de la plateforme et le périmètre autorisé par l’utilisateur. Dans le dépôt, appliquer les instructions valides du dossier concerné, puis les règles générales de ce fichier. Pour le comportement fonctionnel, se référer aux décisions ReLab applicables au parcours. Pour les API, se référer à la version locale et à sa documentation. Les skills servent de guides pour appliquer ces décisions. Si deux exigences métier restent incompatibles, signaler le conflit avant de choisir un comportement.

---

## Règle finale

Développer ReLab comme une application réelle : simple, sécurisée, testable, maintenable et accessible.

Privilégier la qualité plutôt que la vitesse.

Avancer par petites fonctionnalités terminées et vérifiées.

**Aucune dépense : 0 DH pour le développement et le déploiement.**
