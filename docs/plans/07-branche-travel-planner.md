# Plan 07 (Branche 2/3) — Travel Agenda / Planner (« Listes de choses à faire »)

## Branche Git cible

- Branche dédiée : **`feat/travel-planner`** (indépendante de `feat/monetization` et `feat/personalized-events`, conçue comme fonctionnalité commercialisable activable par flag/entitlement).

---

## Vue d'ensemble

Permettre au voyageur de préparer et rythmer son séjour directement dans Détour :
1. **Listes d'envies (« À faire »)** : épingler en 1 tap un POI, une balade, une fête ou un événement dans des listes thématiques (« Cafés à tester », « S'il pleut », « Week-end à Turku »).
2. **Travel Agenda jour par jour** : répartir ses envies sur les journées de son voyage (*Jour 1, Jour 2…* ou dates réelles), ajouter une note personnelle et cocher ce qui est fait (avec cochage automatique quand un lieu est validé par photo).
3. **Projection sur la Carte** : bouton « Voir ma journée sur la carte » qui affiche les étapes numérotées de la journée ou de la liste sélectionnée.
4. **Prêt à commercialiser** : hook `usePlannerAccess()` permettant un mode découverte gratuit (ex. 1 liste jusqu'à 5 envies) et le mode complet (listes & agenda multi-jours illimités) lors du raccordement à `feat/monetization`.

---

## Liste des tâches (tranches verticales)

### Tâche 7.1 : Branche `feat/travel-planner`, Schéma SQLite local & Requêtes du Planner
**Taille :** M (4 fichiers) · **Dépendances :** Plans 01–02 recommandés

**Description :** Créer la branche `feat/travel-planner`. Ajouter dans `app/src/db/migrations.ts` les tables locales `planner_lists` (`id`, `city_id`, `title`, `start_date`, `end_date`, `created_at`) et `planner_items` (`id`, `list_id`, `day_index` nullable, `item_type: 'place' | 'walk' | 'event' | 'feast'`, `target_id`, `position`, `note`, `done_at`). Implémenter `app/src/db/planner.ts` (CRUD, réordonnancement en transaction unique, synchronisation automatique de `done_at` avec `discovered_places`).

**Critères d'acceptation :**
- [ ] 100 % stocké en SQLite sur le téléphone (fonctionne hors-ligne, aucune donnée personnelle envoyée au serveur).
- [ ] Utilise la poignée unique `useSQLiteContext` (règle de `lessons.md` contre la fermeture prématurée de connexion).
- [ ] Tests de migration et CRUD passent au vert.

**Vérification :**
- [ ] Tests : `npm test -- app/src/db/planner.test.ts app/src/db/migrations.test.ts`
- [ ] Typecheck : `npm run typecheck`

**Fichiers touchés :**
- `app/src/db/migrations.ts`
- `app/src/db/migrations.test.ts`
- `app/src/db/planner.ts` (nouveau)
- `app/src/db/planner.test.ts` (nouveau)

---

### Tâche 7.2 : Bouton rapide « + Ajouter à mon agenda » sur POIs, Balades et Événements
**Taille :** M (5 fichiers) · **Dépendances :** Tâche 7.1

**Description :** Créer `AddToPlannerButton.tsx` et sa mini-feuille de sélection rapide (ajout immédiat dans la liste par défaut de la ville, ou choix d'une liste existante / d'un Jour 1..N / création d'une nouvelle liste avec `KeyboardAvoidingView behavior="padding"`). L'intégrer dans `PlaceBubble`, `PlaceDetailScreen`, `WalkBubble` et `EventVenueCard`.

**Critères d'acceptation :**
- [ ] En 1 tap sur un POI, une balade ou un événement, l'élément est enregistré dans l'agenda de la ville active avec retour visuel immédiat.
- [ ] Tout champ de saisie de titre/note est encapsulé dans un `KeyboardAvoidingView` (`behavior="padding"` — règle Android plein écran de `lessons.md`).

**Vérification :**
- [ ] Tests composants : `npm test -- app/src/components/AddToPlannerButton.test.tsx`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/components/AddToPlannerButton.tsx` (nouveau)
- `app/src/components/AddToPlannerButton.test.tsx` (nouveau)
- `app/src/components/MapBubbles.tsx`
- `app/src/components/EventVenueCard.tsx`
- `app/src/lib/i18n/{fr,en,fi,sv}.ts`

---

### Tâche 7.3 : Écran Travel Agenda (`PlannerScreen`), Vue Carte de la journée & Gate commercialisable
**Taille :** M (5 fichiers) · **Dépendances :** Tâche 7.2

**Description :** Créer `PlannerScreen.tsx` (route `app/src/app/planner.tsx`, accessible depuis Explorer / Profil, piloté par `FEATURES.travelPlanner`), avec bascule entre **« Mes listes d'envies »** et **« Mon agenda jour par jour »**, estimation de distance à pied entre étapes consécutives d'une journée, action **« Afficher ce jour sur la carte »** (repères numérotés sur `MapScreen`), et barrière freemium propre (`usePlannerAccess` : quota découverte vs agenda complet).

**Critères d'acceptation :**
- [ ] L'utilisateur peut glisser/déplacer une envie vers « Jour 1 », « Jour 2 », la cocher comme faite et visualiser les étapes du jour numérotées sur la carte.
- [ ] Liste bornée/virtualisée (`FlatList`), contrastes clair/sombre ≥ 4,5:1 et traductions `fr`, `en`, `fi`, `sv` complètes.
- [ ] Le mode `commercialGate` (aperçu gratuit vs illimité) est testable indépendamment avant fusion avec `feat/monetization`.

**Vérification :**
- [ ] Tests : `npm test -- app/src/screens/PlannerScreen.test.tsx`
- [ ] Suite complète : `npm run format && npm run typecheck && npm run lint && npm test`

**Fichiers touchés :**
- `app/src/features/flags/features.ts`
- `app/src/screens/PlannerScreen.tsx` (nouveau, < 350 lignes)
- `app/src/screens/PlannerScreen.test.tsx` (nouveau)
- `app/src/app/planner.tsx` (nouveau, 1 ligne)
- `app/src/screens/MapScreen.tsx`
