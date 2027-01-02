# Plan 08 (Branche 3/3) — Recommandations d'événements basées sur les visites & goûts

## Branche Git cible

- Branche dédiée : **`feat/personalized-events`** (indépendante de `feat/monetization` et `feat/travel-planner`, prête à être commercialisée).

---

## Vue d'ensemble

Proposer à chaque utilisateur une sélection personnalisée d'événements actifs (**« Pour toi aujourd'hui » / « Choisis selon tes détours »**) basée sur :
1. **Ses visites réelles** (`discovered_places` en SQLite : catégories de lieux découverts, quartiers explorés, balades suivies/écoutées).
2. **Ce qu'il aime explicitement** (favoris cochés dans Explorer, puces d'affinités rapides et retours « Pas mon style »).

---

## Décisions d'architecture

- **100 % On-Device dans SQLite (vie privée préservée)** :
  Conformément à `.claude/CLAUDE.md` (*« le serveur ne reçoit jamais l'historique des déplacements »*), tout le croisement entre les lieux visités et le catalogue d'événements de la ville s'exécute en local sur le téléphone (< 5 ms), sans aucun envoi réseau de l'historique de visites.
- **Scoring explicable (`scoreEventForUser`)** :
  1. *Affinité thématique (0 à 50 pts)* : correspondance entre `event.kind` / `event.theme` / salle et les catégories de `discovered_places`, favoris Explorer et balades écoutées.
  2. *Affinité explicite (-100 à +40 pts)* : table locale `taste_preferences` (puces « Expos d'art », « Concerts », « Gratuit », « Insolite », « Plein air » + rejet « Pas mon style »).
  3. *Pertinence temporelle (0 à 30 pts)* : bonus si actif aujourd'hui ou dans ses derniers jours, ou programmé dans un lieu favori non encore visité.
  Chaque suggestion affiche sa raison (*« Lié à tes visites culturelles »*, *« Dans un lieu de tes favoris »*).
- **Prêt à commercialiser** : flag `FEATURES.personalizedEvents` + mode `commercialGate` (ex. 1re recommandation offerte en aperçu, sélection complète déblocable).

---

## Liste des tâches (tranches verticales)

### Tâche 8.1 : Branche `feat/personalized-events` & Profil de goûts local (`tasteProfile.ts`)
**Taille :** M (4 fichiers) · **Dépendances :** Plan 01 (événements actifs Helsinki & Paris)

**Description :** Créer la branche `feat/personalized-events`. Ajouter la table SQLite locale `taste_preferences` et implémenter `buildUserTasteProfile(discoveries, favorites, listenedWalks, explicitPrefs)` avec gestion fluide du *cold start* (0 visite → invitation légère à cocher 2–3 envies rapides).

**Critères d'acceptation :**
- [ ] 0 appel réseau émis ; fonctionne hors-ligne.
- [ ] Gestion propre du *cold start* (0 lieu découvert) et montée déterministe des scores après découvertes ou favoris.

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/events/tasteProfile.test.ts`
- [ ] Typecheck : `npm run typecheck`

**Fichiers touchés :**
- `app/src/db/migrations.ts`
- `app/src/db/tastePreferences.ts` (nouveau)
- `app/src/features/events/tasteProfile.ts` (nouveau)
- `app/src/features/events/tasteProfile.test.ts` (nouveau)

---

### Tâche 8.2 : Moteur de classement, diversité & explication (`recommendEvents.ts`)
**Taille :** S (3 fichiers) · **Dépendances :** Tâche 8.1

**Description :** Implémenter `recommendEvents(events, feasts, tasteProfile, now, cityTimeZone)` classant les événements actifs, garantissant la diversité des lieux (max 2 par salle dans le top 5), filtrant les rejets utilisateur et produisant la clé i18n explicative `reasonKey`.

**Critères d'acceptation :**
- [ ] Calcul < 10 ms (mesure relative, sans seuil absolu fragile en CI — règle de `lessons.md`).
- [ ] Diversité des salles respectée et explication présente sur chaque carte recommandée.

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/events/recommendEvents.test.ts`
- [ ] Typecheck : `npm run typecheck`

**Fichiers touchés :**
- `app/src/features/events/recommendEvents.ts` (nouveau)
- `app/src/features/events/recommendEvents.test.ts` (nouveau)
- `app/src/lib/i18n/{fr,en,fi,sv}Events.ts`

---

### Tâche 8.3 : Encart « Choisis selon tes détours » (Explorer & filtre Carte) + Gate commercial
**Taille :** M (5 fichiers) · **Dépendances :** Tâche 8.2

**Description :** Créer `PersonalizedEventsSection.tsx` dans `Explorer` (vignette photo de l'événement, horaire local, badge « Pourquoi pour toi », réglage des envies en 1 tap, bouton « Pas mon style »), ajouter la puce filtre **« Pour moi »** sur la carte pour ne voir que ses événements recommandés du jour, et câbler l'état d'aperçu commercialisable.

**Critères d'acceptation :**
- [ ] Section fonctionnelle dans Explorer et filtre « Pour moi » actif sur la carte.
- [ ] État `lockedPreview` opérationnel et testé pour la future commercialisation.
- [ ] Contraste clair/sombre ≥ 4,5:1 et traductions `fr`, `en`, `fi`, `sv` complètes.

**Vérification :**
- [ ] Tests : `npm test -- app/src/components/PersonalizedEventsSection.test.tsx`
- [ ] Suite complète : `npm run format && npm run typecheck && npm run lint && npm test`

**Fichiers touchés :**
- `app/src/features/flags/features.ts`
- `app/src/components/PersonalizedEventsSection.tsx` (nouveau)
- `app/src/components/PersonalizedEventsSection.test.tsx` (nouveau)
- `app/src/app/explore.tsx`
- `app/src/screens/MapScreen.tsx`
