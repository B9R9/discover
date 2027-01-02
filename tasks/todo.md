# Checklist — 10 destinations et transition ville

Référence : `tasks/plan.md` et `docs/plans/05-navigation-pays-villes-et-destinations.md`.

> État actuel : les contenus, balades, illustrations, la sélection et les transitions sont intégrés pour les 12 destinations. Les packs audio/événements des nouvelles destinations restent à finaliser. Sur décision de Baptiste, les tests audio sont isolés sur Helsinki/Paris via `AUDIO_CITY_IDS`, tandis que les 12 destinations restent dans `CITY_IDS`. Les tests app (91 suites, 404 tests), serveur (120 tests), typecheck et lint sont verts ; la revue manuelle sur téléphone et le formatage global restent ouverts (fichiers hors tâche déjà non formatés).

## Phase 1 — Fondations

- [x] **T1 — Unifier le catalogue**
  - Acceptance : les 12 identifiants sont présents dans `CityId`/`CITIES`, les métadonnées restent cohérentes avec `DESTINATIONS`, les réglages existants conservent leurs IDs.
  - Verify : tests `cities` et `destinations`, typecheck, lint.
  - Files likely touched : `app/src/features/city/cities.ts`, `app/src/features/city/destinations.ts`, tests associés.
- [x] **T2 — Supprimer les hypothèses Helsinki/Paris**
  - Acceptance : pays, fuseau et événements ne sont pas déduits d’une comparaison à `paris` ou d’un repli à Helsinki ; une destination sans événements affiche un état vide.
  - Verify : tests Explorer/événements et typecheck.
  - Files likely touched : `app/src/app/explore.tsx`, `app/src/components/CityEventsSection.tsx`, `app/src/features/events/useCityEvents.ts`, `app/src/features/events/cityEvents.ts`, tests associés.
- [x] **T3 — Définir le contrat de pack**
  - Acceptance : un validateur commun contrôle les champs locaux, les IDs de moods, les bounds, les URLs et les assets ; les messages d’erreur identifient la destination.
  - Verify : tests du validateur et tests de non-régression Helsinki/Paris.
  - Files likely touched : `app/src/features/places/useGuidePlaces.ts`, `app/src/features/places/guideMoods.ts`, validateur et test dédiés.

- [x] **Isolation de l’audio existant** : `AUDIO_CITY_IDS` ne contient que Helsinki et Paris ; les tests audio ne demandent pas de packs inexistants aux autres destinations. Le changement de ville ne rend plus l’ancien pack pendant le chargement (`useCityPack`).

**Checkpoint 1 :** tests ciblés, `npm run typecheck`, `npm run lint`.

## Phase 2 — Pilote Porvoo

- [x] **T4 — Porvoo content**
  - Acceptance : le guide local contient les fiches localisées et les moods/host picks Porvoo ; chaque lieu est dans les bounds et renvoie à une source officielle.
  - Verify : validateur de destination et tests `GUIDES`/`MOODS`.
  - Files likely touched : guide Porvoo, moods Porvoo, registres partagés et tests.
- [ ] **T5 — Porvoo experience**
  - Acceptance : les balades ont des waypoints et tracés valides ; les audio/événements requis sont localisés et utilisent `Europe/Helsinki`.
  - Verify : tests de scènes, validation des seeds et routes.
  - Files likely touched : seeds serveur, assets de balades, catalogue audio et tests ; splitter par balade si nécessaire.
- [x] **T6 — Porvoo media**
  - Acceptance : l’illustration Porvoo a les dimensions attendues, une source/licence/crédit documenté, et Porvoo est activé dans le sélecteur.
  - Verify : test du registre d’images et parcours de sélection.
  - Files likely touched : `app/assets/images/porvoo.png`, `app/src/features/city/skylines.ts`, `app/src/features/city/destinations.ts`, tests associés.
- [x] **T7 — Transition générique**
  - Acceptance : `CityChangeOverlay` affiche la destination demandée avec la même durée, les mêmes fondus/brume et le respect du mouvement réduit ; le changement de ville attend que l’écran soit couvert.
  - Verify : tests `CityChangeOverlay`, tests de `cityChange`, contrôle sur téléphone.
  - Files likely touched : `app/src/components/CityChangeOverlay.tsx`, `app/src/features/city/cityChange.ts`, `app/src/features/city/skylines.ts`, tests associés.

**Checkpoint 2 :** Porvoo sélectionnable, contenus visibles, transition validée, revue humaine.

## Phase 3 — Réplication

Pour chaque destination, exécuter les trois sous-tâches dans l’ordre `content` → `experience` → `media`. Chaque sous-tâche doit rester S/M ; une destination avec plusieurs balades est divisée par balade avant implémentation.

> Les balades sont déjà intégrées. Les cases `experience` restent ouvertes pour les packs audio/événements, pas pour les tracés eux-mêmes.

### Turku

- [x] **T8a — Turku content** : guides/moods localisés, sources et bounds validés.
- [ ] **T8b — Turku experience** : balades/audio/événements avec `Europe/Helsinki`.
- [x] **T8c — Turku media** : visuel validé, sélection et transition fonctionnelles.

### Tampere

- [x] **T9a — Tampere content** : guides/moods localisés, sources et bounds validés.
- [ ] **T9b — Tampere experience** : balades/audio/événements avec `Europe/Helsinki`.
- [x] **T9c — Tampere media** : visuel validé, sélection et transition fonctionnelles.

### Rovaniemi

- [x] **T10a — Rovaniemi content** : guides/moods localisés, sources et bounds validés.
- [ ] **T10b — Rovaniemi experience** : balades/audio/événements avec `Europe/Helsinki`.
- [x] **T10c — Rovaniemi media** : visuel validé, sélection et transition fonctionnelles.

### Fiskars

- [x] **T11a — Fiskars content** : guides/moods localisés, sources et bounds validés.
- [ ] **T11b — Fiskars experience** : balades/audio/événements avec `Europe/Helsinki`.
- [x] **T11c — Fiskars media** : visuel validé, sélection et transition fonctionnelles.

### Billnäs

- [x] **T12a — Billnäs content** : guides/moods localisés, sources et bounds validés.
- [ ] **T12b — Billnäs experience** : balades/audio/événements avec `Europe/Helsinki`.
- [x] **T12c — Billnäs media** : visuel validé, sélection et transition fonctionnelles.

### Mathildedal

- [x] **T13a — Mathildedal content** : guides/moods localisés, sources et bounds validés.
- [ ] **T13b — Mathildedal experience** : balades/audio/événements avec `Europe/Helsinki`.
- [x] **T13c — Mathildedal media** : visuel validé, sélection et transition fonctionnelles.

### Le Blanc-Mesnil

- [x] **T14a — Blanc-Mesnil content** : guides/moods localisés, sources et bounds validés.
- [ ] **T14b — Blanc-Mesnil experience** : balades/audio/événements avec `Europe/Paris`.
- [x] **T14c — Blanc-Mesnil media** : visuel validé, sélection et transition fonctionnelles.

### Bordeaux

- [x] **T15a — Bordeaux content** : guides/moods localisés, sources et bounds validés.
- [ ] **T15b — Bordeaux experience** : balades/audio/événements avec `Europe/Paris`.
- [x] **T15c — Bordeaux media** : visuel validé, sélection et transition fonctionnelles.

### New York

- [x] **T16a — New York content** : guides/moods localisés, sources et bounds validés.
- [ ] **T16b — New York experience** : balades Cinéma/audio/événements avec `America/New_York`.
- [x] **T16c — New York media** : visuel validé, sélection et transition fonctionnelles.

**Checkpoints :** après chaque pays, tests de contenu, typecheck, lint et parcours de sélection ; après les 10 destinations, validateur commun au vert.

## Phase 4 — Validation finale

- [ ] **T17 — Vérification et documentation**
  - Acceptance : tous les packs sont validés, Helsinki/Paris ne régressent pas, les 10 transitions sont fonctionnelles et la documentation reflète l’état réel.
  - Verify : `npm run format`, `npm run typecheck`, `npm run lint`, `npm test`, tests serveur et contrôle manuel sur téléphone.
  - Files likely touched : `docs/README.md`, `docs/runbook.md`, `docs/roadmap.md` et fichiers de tests concernés.
