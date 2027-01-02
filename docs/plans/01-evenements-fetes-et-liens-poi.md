# Plan 01 — Événements du jour, Fêtes avec POIs, Images & Sites officiels des POIs

## Vue d'ensemble

Ce premier lot corrige les irritants visibles tout de suite sur la carte et dans Explorer :
1. **Helsinki n'affiche pas les concerts et expos** (la collecte Linked Events n'est pas disponible hors base peuplée, contrairement à Paris).
2. **La carte affiche 30 jours d'événements à l'avance** (`MAP_DAYS = 30`) au lieu des seuls **événements actifs le jour même**.
3. **Les fêtes** (Vappu, **Lux Helsinki**, etc.) doivent toutes être consultables dans **Explorer**, mais n'apparaître sur la **carte** que lorsqu'elles sont **actives aujourd'hui**, avec leurs **POIs d'étapes** (ex. Vappu : place Havis Amanda → parc Kaivopuisto).
4. **Les événements n'ont pas d'images** sur leurs fiches.
5. **Les liens web de nombreux POIs pointent vers des comparateurs ou tops médias** (`timeout.fr`, `pariszigzag.fr`, `myhelsinki.fi`) au lieu du site officiel du lieu.

---

## Décisions d'architecture

- **Filtrage « actif le jour même » dans le fuseau de la ville** : un événement ou une fête est affiché sur la carte si et seulement si `[startsAt, endsAt]` intersecte la journée civile courante `[00:00:00, 23:59:59]` dans le fuseau horaire de la ville (`Europe/Helsinki`, `Europe/Paris`, etc.). Dans Explorer / liste complète, les fêtes à venir restent toutes visibles.
- **Fallback résilient pour Helsinki** : appliquer la migration `20270101000000_collected_events.sql` et le job quotidien Linked Events côté serveur, **et** embarquer un petit snapshot frais du jour/semaine ou hydrater automatiquement le cache SQLite `cityEvents` dès le premier appel API réussi, avec journalisation claire en cas d'erreur réseau.
- **Licences des images d'événements** : dans Linked Events (`api.hel.fi/linkedevents/v1/event/`), chaque objet `images[]` porte `license` (`cc_by` ou `event_only`) et `photographer_name`. On n'accepte une image que pour illustrer l'événement concerné lorsque `url` est HTTPS valide et que la licence l'autorise (`cc_by` ou `event_only` dans le cadre strict de la fiche de l'événement), en affichant systématiquement le crédit photographe (`imageCredit`). Sinon, affichage d'une vignette thématique de la charte (`concert`, `exhibition`, `feast`).
- **POIs de fêtes ordonnés** : chaque `FeastRule` peut référencer une liste ordonnée d'étapes (`steps: { order, placeId | coordinates, labelKey, timeHintKey }`) afin que Vappu ou Lux Helsinki dessine sur la carte ses lieux clés (« 1. Place du Marché / Havis Amanda → 2. Kaivopuisto ») uniquement pendant les dates actives de la fête.
- **Règle anti-comparateurs** : un test unitaire permanent vérifie qu'aucun catalogue POI ne contient de domaine interdit (`timeout.`, `tripadvisor.`, `pariszigzag.`, `yelp.`, `thefork.`, `lafourchette.`, `booking.`, `expedia.`, `foursquare.`, `petitfute.`).

---

## Liste des tâches (tranches verticales)

### Tâche 1.1 : Réparer l'affichage des concerts et expos d'Helsinki
**Taille :** M (4–5 fichiers) · **Dépendances :** Aucune

**Diagnostic de cause racine (identifié dans le code et le runbook) :**
Trois causes cumulées empêchent aujourd'hui Helsinki d'afficher ses concerts et expositions alors que Paris fonctionne :
1. **Migrations & collecte en ligne non exécutées** (`docs/runbook.md` l. 395 & `.claude/CLAUDE.md` l. 160–161) : `server/src/api/eventsStore.ts` sélectionne `venue_id, url, texts` ajoutés par `20270101000000_collected_events.sql` (sur `20261107060000_events.sql`). Tant que ces migrations et `node server/src/events/index.ts collect` n'ont pas tourné sur la base Supabase de production, `GET /events` renvoie **HTTP 500** (et même avec d'anciens seeds manuels sans `venueId`, `currentEvents()` dans `cityEvents.ts` filtre `event.venueId && event.kind === kind` et renvoie `[]`).
2. **Cold start Render (~30 s) coupé par le timeout client de 10 s** (`fetchWithTimeout.ts` : `TIMEOUT_MS = 10_000` vs `runbook.md` l. 393 : Render gratuit met ~30 s à se réveiller après 15 min d'inactivité) : au premier lancement quand SQLite `cityEvents` est vide, l'appel avorte à 10 s, ne réessaie pas, et `useCityEvents.ts` fige `events` à `[]` (« Aucun événement en ce moment ») sans aucun snapshot embarqué de secours (contrairement à Paris qui lit `parisEvents.json`).
3. **Validation tout-ou-rien fragile** (`outingsApi.ts` l. 49 : `events.every(isEvent)`) : un seul événement mal formé sur 150 jette toute la réponse API au lieu d'écarter uniquement la ligne invalide, et la clé SQLite `'cityEvents'` n'est pas préfixée par ville.

**Description :**
- Appliquer les migrations `20261107060000_events.sql` + `20270101000000_collected_events.sql` et lancer la collecte initiale Linked Events (et générer un snapshot initial léger `helsinkiEvents.json` via `npm run events -- helsinki` servant de repli immédiat tant que le cache SQLite est vide ou que Render se réveille).
- Dans `useCityEvents.ts` : stocker le cache SQLite par ville (`cityEvents:helsinki`), afficher immédiatement le cache SQLite ou le snapshot de secours, puis rafraîchir en arrière-plan depuis `/events` avec un second essai tolérant le réveil Render (ou timeout dédié 25 s sur ce refresh silencieux).
- Dans `outingsApi.ts` : filtrer les entrées valides (`events.filter(isEvent)`) au lieu de rejeter les 150 événements si une ligne externe est atypique.

**Critères d'acceptation :**
- [ ] Au premier lancement à froid (même serveur Render endormi ou hors-ligne), Helsinki affiche immédiatement ses concerts et expositions dans Explorer et sur la carte, puis se met à jour dès que `/events` répond.
- [ ] `parseEvents` dans `outingsApi.ts` conserve les événements valides si 1 entrée sur N est mal formée (tout en rejetant une réponse qui n'est pas un tableau `{ events: [...] }`).
- [ ] Le cache SQLite est isolé par ville (`cityEvents:<cityId>`).

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/events/events.test.tsx app/src/features/outings/ server/src/events/linkedEvents.test.ts`
- [ ] Typecheck : `npm run typecheck`
- [ ] Collecte : `cd server && npm run events -- collect --dry-run` (et `npm run events -- helsinki` / `collect` sur la base).

**Fichiers touchés :**
- `app/src/features/events/useCityEvents.ts`
- `app/src/features/outings/outingsApi.ts`
- `app/src/features/events/events.test.tsx`
- `server/src/events/index.ts`
- `docs/runbook.md`

---

### Tâche 1.2 : N'afficher sur la carte que les événements actifs le jour même
**Taille :** S (2 fichiers) · **Dépendances :** Tâche 1.1

**Description :** Remplacer dans `cityEvents.ts` la fenêtre glissante de 30 jours (`MAP_DAYS = 30`) utilisée pour les badges et salles sur la carte par un prédicat `isActiveToday(event, now, timeZone)` vérifiant que l'événement a lieu ou est ouvert aujourd'hui dans le fuseau horaire de la ville (ex. concert prévu aujourd'hui et non terminé, ou exposition déjà ouverte et non clôturée).

**Critères d'acceptation :**
- [ ] Un concert prévu demain ou dans 10 jours n'affiche ni salle ni badge sur la carte aujourd'hui.
- [ ] Une exposition dont `startsAt <= finDuJour` et `endsAt >= maintenant` s'affiche sur la carte aujourd'hui ; une exposition qui n'ouvre que la semaine prochaine n'apparaît pas sur la carte.
- [ ] Un concert du jour déjà terminé (`endsAt < maintenant`, ou `startsAt + 3h < maintenant` sans `endsAt`) disparaît de la carte.

**Vérification :**
- [ ] Tests unitaires couvrant concert le jour J, concert à J+1, expo en cours, expo future, changement de fuseau (`Europe/Helsinki` vs `Europe/Paris`) : `npm test -- app/src/features/events/events.test.tsx`
- [ ] Typecheck : `npm run typecheck`

**Fichiers touchés :**
- `app/src/features/events/cityEvents.ts`
- `app/src/features/events/events.test.tsx`

---

### Tâche 1.3 : Fêtes actives sur la carte avec POIs d'étapes (Vappu, Lux Helsinki…) & calendrier complet dans Explorer
**Taille :** M (5 fichiers) · **Dépendances :** Tâche 1.2

**Description :** Ajouter **Lux Helsinki** (début janvier, parcours lumineux : Place du Sénat, Esplanadi, Kansalaistori…) et autres grands rendez-vous saisonniers dans `feasts.ts`, enrichir chaque fête d'étapes géolocalisées ordonnées (`steps` : ex. Vappu → `1. Havis Amanda (Place du Marché)` la veille à 18h, `2. Kaivopuisto / Ullanlinnanmäki` le 1er mai). Afficher **toutes les fêtes de l'année** dans l'onglet Explorer, mais n'afficher sur la **carte** que les **fêtes actives à la date du jour** (`isFeastActiveOnDay`), avec leurs repères numérotés/badgés et leur infobulle dédiée.

**Critères d'acceptation :**
- [ ] `feasts.ts` inclut `luxHelsinki` (dates actives uniquement) et associe des étapes ordonnées à `vappu`, `luxHelsinki`, `lucia`, `independence`, `helsinkiDay`.
- [ ] Dans `explore.tsx`, la section Fêtes liste toutes les fêtes de la ville (actives en tête avec mention « En cours aujourd'hui », puis les suivantes).
- [ ] Sur `MapScreen`, hors jour de fête (ex. le 15 mars), aucun POI de fête n'encombre la carte ; un jour de Vappu (30 avril / 1er mai) ou de Lux (pendant le festival), les POIs de la fête s'affichent avec leur ordre et leur explication.
- [ ] Traductions ajoutées dans `frEvents.ts`, `enEvents.ts`, `fiEvents.ts`, `svEvents.ts`.

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/events/events.test.tsx app/src/lib/i18n/t.test.ts`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/features/events/feasts.ts`
- `app/src/components/EventVenueLayers.tsx`
- `app/src/app/explore.tsx`
- `app/src/screens/MapScreen.tsx`
- `app/src/lib/i18n/*Events.ts`

---

### Checkpoint A (après Tâches 1.1 à 1.3)
- [ ] `npm run typecheck && npm run lint && npm test` passent au vert.
- [ ] Sur la carte (date simulée au 7 janv. pour Lux, au 30 avr. pour Vappu, et à un jour ordinaire) : seuls les concerts/expos/fêtes actifs du jour apparaissent.

---

### Tâche 1.4 : Collecter et afficher les images des événements
**Taille :** M (5 fichiers) · **Dépendances :** Tâche 1.1

**Description :** Étendre `DetourEvent` dans `/shared` avec `imageUrl?: string | null` et `imageCredit?: string | null`, ajouter une migration SQL `20270102000000_event_images.sql` (`image_url`, `image_credit`), extraire l'image et le crédit photographe dans `linkedEvents.ts` (en vérifiant la licence de l'image) et `parisEvents.ts` (champ `cover_url` / `cover_credit` Open Data Paris), puis afficher la vignette en haut de `EventVenueCard` et `PlaceEvents` avec un fallback illustré propre si l'image est absente ou échoue au chargement.

**Critères d'acceptation :**
- [ ] Les événements collectés à Helsinki et Paris conservent `imageUrl` (HTTPS uniquement) et `imageCredit` lorsque la licence source l'autorise.
- [ ] `EventVenueCard` et `PlaceEvents` affichent l'image de l'événement (ratio fixe, chargement fluide, crédit discret sous l'image si présent) et retombent proprement sur un bandeau graphique de la charte sans saut de mise en page si `imageUrl` est absent.
- [ ] Les fakes de tests serveur et app compilent sans erreur.

**Vérification :**
- [ ] Tests : `npm test -- server/src/events/linkedEvents.test.ts server/src/events/parisEvents.test.ts app/src/features/events/events.test.tsx`
- [ ] Typecheck : `npm run typecheck`

**Fichiers touchés :**
- `shared/src/index.ts`
- `server/supabase/migrations/20270102000000_event_images.sql`
- `server/src/events/linkedEvents.ts`
- `server/src/events/parisEvents.ts`
- `app/src/components/EventVenueCard.tsx` (et `PlaceEvents.tsx`)

---

### Tâche 1.5 : Remplacer les sites de comparaison par les sites officiels des POIs
**Taille :** S (4 fichiers) · **Dépendances :** Aucune (parallélisable dès le départ)

**Description :** Auditer toutes les entrées `url` de `app/src/features/places/guide.json`, `guideParis.json`, `server/recommended/helsinki.json` et `server/recommended/paris.json`. Remplacer chaque lien vers `timeout.fr`, `pariszigzag.fr`, `myhelsinki.fi` (quand l'établissement a son propre site officiel, ex. `ekberg.fi`, `telescopecafe.com`, `tenbelles.com`, `bouillonlesite.com`…) par l'URL officielle directe de l'établissement (ou la page municipale officielle uniquement pour un jardin/parc public sans site propre). Ajouter un test automatique interdisant les domaines de comparateurs et médias de classement.

**Critères d'acceptation :**
- [ ] 0 URL dans `guide.json`, `guideParis.json` et `server/recommended/*.json` ne pointe vers un comparateur, agrégateur d'avis ou article « top 10 ».
- [ ] Un test unitaire `guideUrls.test.ts` valide le format HTTPS et rejette toute liste noire de domaines comparateurs.
- [ ] Si un lieu artisanal n'a réellement aucun site officiel, `url` est vide `""` et le bouton « Site web » de `PlaceBubble` se masque proprement au lieu d'envoyer vers un comparateur.

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/places/`
- [ ] Typecheck & format : `npm run format && npm run typecheck`

**Fichiers touchés :**
- `app/src/features/places/guide.json`
- `app/src/features/places/guideParis.json`
- `app/src/components/MapBubbles.tsx`
- `app/src/features/places/guideUrls.test.ts` (nouveau)

---

### Tâche 1.6 : Afficher la version de l'app dans les Réglages (`SettingsModal`)
**Taille :** S (4 fichiers) · **Dépendances :** Aucune (parallélisable dès le départ, zéro nouvelle dépendance)

**Description :** Permettre d'identifier au premier coup d'œil quel build tourne sur le téléphone dans `Profil → Réglages` (`SettingsModal.tsx`, en activant la ligne `ValueRow` dans la section Aide/À propos qui est aujourd'hui grisée avec `soon`). Exposer un helper `appVersionLabel()` (`app/src/lib/appVersion.ts`) s'appuyant sur `expo-constants` (déjà installé dans `app/package.json`) et un `app/app.config.ts` léger qui lit `app/app.json` et injecte automatiquement à la compilation le SHA Git court (`git rev-parse --short HEAD`), la branche si hors `main`, et la date de build (`ex. 1.0.0 · 3fbb64d · 02/01`).

**Critères d'acceptation :**
- [ ] Ouvrir `Profil → Réglages` affiche clairement la version lisible (ex. `Version` → `1.0.0 (3fbb64d · 02/01)` ou avec la branche si build de branche `1.0.0 (feat/monetization@a1b2c3d)`), sans mention « bientôt » grisée.
- [ ] Fonctionne aussi bien en dev client Metro, en APK `assembleDebug`/`Release`, qu'en environnement Jest (repli propre sur `1.0.0` si `git` ou `expoConfig.extra` est absent).
- [ ] Clés i18n présentes en `fr`, `en`, `fi`, `sv` (`t.test.ts` vert), aucune nouvelle dépendance npm ajoutée.

**Vérification :**
- [ ] Tests : `npm test -- app/src/lib/appVersion.test.ts app/src/components/SettingsModal.test.tsx app/src/lib/i18n/t.test.ts`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/app.config.ts` (nouveau, lit `app.json` + injecte `gitSha` / `gitBranch` / `buildDate`)
- `app/src/lib/appVersion.ts` (nouveau) + `app/src/lib/appVersion.test.ts` (nouveau)
- `app/src/components/SettingsModal.tsx`
- `app/src/lib/i18n/{fr,en,fi,sv}.ts`

---

### Checkpoint final Plan 01
- [ ] `npm run format && npm run typecheck && npm run lint && npm test` tout vert.
- [ ] Mise à jour de `docs/README.md`, `docs/runbook.md` et cases cochées dans `docs/roadmap.md`.

## Risques et parades
| Risque | Impact | Parade |
| :--- | :--- | :--- |
| Licence d'image restrictive sur certains événements Linked Events | Moyen | Filtrer explicitement `image.license` (`cc_by` / `event_only` sur la fiche de l'événement) et afficher `photographer_name` ; sinon pas d'URL stockée |
| Décalage horaire entre le téléphone du voyageur et la ville consultée | Moyen | Calculer les bornes « aujourd'hui » dans le `timeZone` de la ville (`Europe/Helsinki`, `Europe/Paris`), jamais dans le fuseau local du téléphone |
