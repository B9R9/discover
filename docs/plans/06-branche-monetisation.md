# Plan 06 (Branche 1/3) — Monétisation : Offres Ville/Pays, Multi-Audio, Balades & Pub Native

## Branche Git cible

- Branche dédiée : **`feat/monetization`** (indépendante des branches `feat/travel-planner` et `feat/personalized-events`).

> **Point d'alignement avec `.claude/CLAUDE.md` :** `CLAUDE.md` décrit l'ancien modèle (app payante au téléchargement + achat unique de département français uniquement, sans paywall ni pub). Sur `feat/monetization`, chaque levier commercial est isolé derrière un interrupteur dans `app/src/features/flags/features.ts`.

---

## Vue d'ensemble

Mettre en place l'architecture de monétisation freemium de Détour :
1. **Achat à l'unité d'une Ville ou d'un Pays entier** via `expo-iap` (StoreKit / Google Play Billing en direct) : ex. débloquer *Helsinki* seul, ou débloquer *toute la Finlande* (toutes ses villes autonomes + ses villages d'art).
2. **Déblocage du multi-audio / multi-langues et de balades supplémentaires** (quota gratuit de découverte par ville → déblocage complet).
3. **Pub native discrète (version gratuite uniquement)** : cartes éditoriales sponsorisées locales respectant la charte graphique et la vie privée (zéro envoi de position GPS à une régie tierce), automatiquement coupées dès le premier achat.

---

## Liste des tâches (tranches verticales)

### Tâche 6.1 : Branche `feat/monetization` & Moteur de droits (`Ville`, `Pays`, `Multi-Audio`, `Balades`)
**Taille :** M (5 fichiers) · **Dépendances :** Plans 04 et 05 (modèle Pays/Villes et lecteur audio)

**Description :** Créer la branche `feat/monetization`. Étendre `app/src/features/purchases/` (`expo-iap`) et `app/src/features/flags/features.ts` avec le catalogue de SKUs hiérarchique (`city_<id>`, `country_<id>`, `unlock_multi_audio`, `unlock_walks_<cityId>`) et la fonction pure `resolveEntitlements(ownedProductIds, cityId, countryId)` fonctionnant hors-ligne via SQLite + restauration StoreKit / Play Billing.

**Critères d'acceptation :**
- [ ] Acheter `country_finland` débloque automatiquement Helsinki, Porvoo, Turku, Tampere, Rovaniemi, Fiskars, Mathildedal et Billnäs (audios trilingues + toutes les balades + zéro pub).
- [ ] En mode gratuit, l'utilisateur garde un accès découverte non bloquant (carte, POIs, 2 balades découvertes par ville, 3 aperçus audio).
- [ ] Tests unitaires complets sur `resolveEntitlements`.

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/purchases/`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/features/flags/features.ts`
- `app/src/features/purchases/catalog.ts` (nouveau)
- `app/src/features/purchases/entitlements.ts` (nouveau)
- `app/src/features/purchases/entitlements.test.ts` (nouveau)
- `app/src/db/ownedMaps.ts`

---

### Tâche 6.2 : Feuille de déblocage (`UnlockDestinationSheet`) & Cadenas Multi-audio / Balades
**Taille :** M (4–5 fichiers) · **Dépendances :** Tâche 6.1

**Description :** Créer `UnlockDestinationSheet.tsx` fidèle aux styles Nordique et Carnet (clair et sombre) présentant clairement l'achat de la **Ville** face au pack **Pays complet**, l'écoute d'un extrait gratuit avant achat et le bouton « Restaurer mes achats ». Brancher le gating sur les balades additionnelles (`OutingsScreen`) et le multi-audio (`PoiAudioButton`).

**Critères d'acceptation :**
- [ ] Toucher une balade premium ou le déblocage multi-audio ouvre `UnlockDestinationSheet` pré-rempli sur la ville active et son pays.
- [ ] Contraste ≥ 4,5:1 dans `tokens.test.ts` et clés i18n présentes en `fr`, `en`, `fi`, `sv`.

**Vérification :**
- [ ] Tests composants : `npm test -- app/src/components/UnlockDestinationSheet.test.tsx`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/components/UnlockDestinationSheet.tsx` (nouveau)
- `app/src/components/UnlockDestinationSheet.test.tsx` (nouveau)
- `app/src/components/PoiAudioButton.tsx`
- `app/src/screens/OutingsScreen.tsx`
- `app/src/lib/i18n/{fr,en,fi,sv}.ts`

---

### Tâche 6.3 : Pub Native locale non intrusive & Zéro tracking GPS
**Taille :** M (5 fichiers) · **Dépendances :** Tâche 6.1

**Description :** Créer `NativeSponsorCard.tsx` (carte au format éditorial de la charte avec mention légale explicite « Sponsorisé », zéro pop-up, zéro interruption audio, zéro SDK publicitaire collectant le GPS) alimenté par `GET /cities/:cityId/sponsors`. Afficher au plus 1 emplacement discret dans `Explorer` et dans `Balades` uniquement lorsque `entitlements.showNativeAds === true`.

**Critères d'acceptation :**
- [ ] Seuls `cityId` et `lang` sont transmis au serveur (aucun identifiant personnel ni position GPS).
- [ ] Dès qu'un achat (ville ou pays) est présent, toute carte sponsorisée disparaît instantanément.

**Vérification :**
- [ ] Tests : `npm test -- app/src/components/NativeSponsorCard.test.tsx server/src/api/`
- [ ] Suite complète : `npm run format && npm run typecheck && npm run lint && npm test`

**Fichiers touchés :**
- `shared/src/index.ts`
- `server/src/api/sponsors.ts` (nouveau + fake dans `server/src/api/*.test.ts`)
- `app/src/components/NativeSponsorCard.tsx` (nouveau)
- `app/src/components/NativeSponsorCard.test.tsx` (nouveau)
- `app/src/app/explore.tsx`
