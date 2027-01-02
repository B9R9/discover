# Plan 04 — Architecture « App légère », Fetch Data & Voix France Métropolitaine Homme/Femme (`fr`, `en`, `fi`)

## Vue d'ensemble

Aujourd'hui, `app/assets/` pèse déjà 16 Mo pour 20 pistes MP3, `parisEvents.json` pèse 520 Ko dans le bundle JavaScript, et les essais Chatterbox sans voix de référence calibrée produisaient un fort accent québécois indésirable. Avant d'ajouter 10 nouvelles destinations et des audios dans **3 langues (`fr`, `en`, `fi`)** pour les balades **et** les fiches POI :
1. **App légère (~25–35 Mo sur le store)** : aucun MP3 ni catalogue lourd embarqué en dur dans le binaire ; synchronisation dynamique et cache local intelligent.
2. **Voix France métropolitaine sans accent québécois, en alternant Homme et Femme** : corriger le pipeline Chatterbox TTS grâce à deux empreintes vocales de référence natives par langue (**1 voix Femme + 1 voix Homme de France métropolitaine** pour `fr`, et idem paire Homme/Femme native pour `en` et `fi`), alternées d'un récit à l'autre.
3. **Vraies ambiances sonores** : bibliothèque d'enregistrements réels (domaine public / CC0), stockée une seule fois et mixée à la volée sous la voix (sans dupliquer l'ambiance dans chaque langue).
4. **Lancer un audio directement depuis la description d'un POI** (infobulle ou page longue) comme depuis une balade.

---

## Décisions d'architecture

- **Pourquoi pré-générer (voix France métropolitaine H/F) + fetch CDN plutôt qu'embarquer un moteur TTS dans l'app :**
  - *Chatterbox* (`resemble-ai/chatterbox`, PyTorch flow-matching ~500 Mo–1 Go) exige un GPU/Apple Silicon : impossible à embarquer dans l'app mobile sans multiplier par 20 la taille de l'APK/IPA et vider la batterie.
  - Sans `audio_prompt_path` de référence français hexagonal, le modèle multilingue Chatterbox dérive vers un accent québécois marqué. En fournissant explicitement **deux voix de référence propres de France métropolitaine (`fr_metro_f.wav` et `fr_metro_m.wav`, 15 s chacune, 24 kHz mono)** — et deux voix natives H/F pour `en` et `fi` — on supprime l'accent québécois et on obtient une **alternance vivante Homme / Femme** entre les POIs et les étapes de balade.
  - En pré-générant en **AAC/M4A ou Opus mono 32–40 kbps** (~200–240 Ko par minute de voix) sur Supabase Storage / CDN public : **50 POIs d'une ville dans 1 langue = ~10 Mo seulement**.
- **Architecture de Fetch Data en 3 couches :**
  1. **Couche 0 — Squelette minimal dans l'app (< 50 Ko)** : liste des pays et métadonnées des destinations (`id`, nom, coordonnées `center`/`bounds`, taille estimée du pack).
  2. **Couche 1 — Données structurées par ville (`GET /cities/:id/pack?since=<etag>`) → `expo-sqlite`** : POIs enrichis, tracés de balades, fêtes et événements actifs du jour (~80–200 Ko compressé gzip). Téléchargé automatiquement à l'ouverture d'une ville et conservé hors-ligne dans SQLite (insertions groupées en transaction unique — règle ANR de `lessons.md`).
  3. **Couche 2 — Médias à la demande (`expo-file-system`)** :
     - *Streaming + cache transparent* : appuyer sur « Écouter » sur un POI ou ouvrir sa photo télécharge le fichier dans `FileSystem.documentDirectory/media/<city>/<lang>/` s'il n'y est pas encore, puis le lit localement les fois suivantes.
     - *Pack hors-ligne 1-clic* : bouton **« Télécharger pour écoute hors-ligne (ex. 12 Mo — Français) »** qui récupère uniquement la langue active + les boucles d'ambiance partagées.
- **Mixage dynamique Voix + Ambiance :**
  - Deux pistes simultanées pilotées par un hook unifié `useDetourAudioPlayer` :
    - Piste 1 : voix Chatterbox (`fr`, `en` ou `fi`) à 100 %.
    - Piste 2 : boucle d'ambiance réelle (`harbor.m4a`, `cafe.m4a`, `park_birds.m4a`, `church_echo.m4a`, `tram_street.m4a`, `market.m4a`, `winter_wind.m4a`, `sauna_wood.m4a`) en fondu à **16 %** sous la voix (désactivable dans les réglages d'écoute).
  - Règle absolue de `lessons.md` : **zéro ambiance synthétisée par programme** ; livrer d'abord une page HTML d'écoute de validation à Baptiste avant de générer tout le catalogue.

---

## Liste des tâches (tranches verticales)

### Tâche 4.1 : Synchronisation des données par ville vers SQLite & Cache média `expo-file-system`
**Taille :** M (5 fichiers) · **Dépendances :** Plans 01–02 (schéma POI stabilisé)

**Description :** Créer la table SQLite `city_packs` (version/`etag`, JSON/lignes groupées des POIs éditoriaux et balades de la ville) et le gestionnaire de fichiers `mediaCache.ts` (`getOrDownloadMedia(url, localPath)`, `downloadCityAudioPack(cityId, lang)`, `deleteCityMedia(cityId)`, `getCityStorageBytes(cityId)`). Exposer côté serveur `GET /cities/:cityId/bundle` avec support `If-None-Match` (`304 Not Modified`). Migrer les MP3 actuels de `app/assets/audio/` et `parisEvents.json` hors du bundle JS vers le stockage servi par l'API/Storage.

**Critères d'acceptation :**
- [ ] Les insertions SQLite d'un pack ville se font en une seule transaction groupée (< 50 ms pour 200 POIs, même poignée `useSQLiteContext` partagée — règle de `lessons.md`).
- [ ] En coupant le réseau (et après vidage du cache HTTP Android), une ville déjà ouverte ou téléchargée affiche ses POIs, balades et joue ses audios mis en cache sans erreur.
- [ ] `app/assets/audio/` ne gonfle plus le bundle de base au-delà d'éventuels sons système ultra-légers.

**Vérification :**
- [ ] Tests : `npm test -- app/src/db/ app/src/features/city/`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/db/migrations.ts`
- `app/src/features/city/cityPackSync.ts` (nouveau)
- `app/src/features/audioWalk/mediaCache.ts` (nouveau)
- `server/src/api/cityBundle.ts` (nouveau + fake dans `server/src/api/*.test.ts`)
- `docs/runbook.md`

---

### Tâche 4.2 : Pipeline Chatterbox TTS France métropolitaine (alternance Homme / Femme en `fr`, `en`, `fi`) + Page d'écoute pilote
**Taille :** M (3–4 fichiers) · **Dépendances :** Aucune (parallélisable avec 4.1)

**Description :** Remplacer `scripts/paris_voices.py` (`sherpa-onnx`) par `scripts/generate_chatterbox_audios.py` s'appuyant sur `ChatterboxMultilingualTTS` configuré avec **deux échantillons vocaux de référence par langue (1 Femme + 1 Homme)** :
- `fr` : **français de France métropolitaine strict (zéro accent québécois)**, alternant `fr_metro_female.wav` et `fr_metro_male.wav` selon l'index de l'étape ou un champ `voice: 'f' | 'm'` déterministe sur le POI.
- `en` et `fi` : paires natives `en_female` / `en_male` et `fi_female` / `fi_male` suivant la même alternance Homme / Femme.
Normalisation `loudnorm=-16 LUFS`, encodage `.m4a` AAC 40 kbps mono + manifeste `audio-manifest.json` (durée, sha256, taille, `voice`, `ambientKey`). Générer d'abord un pilote de **4 POIs (2 Femme, 2 Homme) × 3 langues (`fr`, `en`, `fi`)** et une page `docs/demo/ecoute-voix-pilote.html` pour validation à l'oreille par Baptiste avant génération complète.

**Critères d'acceptation :**
- [ ] Les pistes `fr` ont une diction **France métropolitaine naturelle, sans aucun accent québécois**, et alternent harmonieusement voix d'homme et voix de femme.
- [ ] Le script génère les fichiers `.m4a` normalisés en `fr`, `en` et `fi` de façon incrémentale (ne régénère que les textes modifiés).
- [ ] Page `docs/demo/ecoute-voix-pilote.html` livrée et écoutée avant le batch complet.

**Vérification :**
- [ ] Exécution pilote : `python3 scripts/generate_chatterbox_audios.py --pilot`
- [ ] Contrôle `ffprobe` : niveau `-16 LUFS`, mono, < 300 Ko/min.

**Fichiers touchés :**
- `scripts/generate_chatterbox_audios.py` (nouveau)
- `docs/demo/ecoute-voix-pilote.html` (nouveau)
- `docs/runbook.md` (procédure d'installation Python/Chatterbox, voix de référence H/F et régénération)

---

### Tâche 4.3 : Bibliothèque de vraies ambiances mutualisées & Mixage dynamique dans l'app
**Taille :** M (4 fichiers) · **Dépendances :** Tâche 4.1

**Description :** Constituer 8 à 10 vraies boucles d'ambiance enregistrées sur le terrain (domaine public / CC0 documenté dans `docs/legal/` ou `server/walks/README.md`, **aucun son synthétique**, respect strict du `robots.txt` lors de la récupération) : bord de mer/port, café animé, parc/oiseaux, marché/halle, nef/église, rue/tramway, forêt nordique, hiver/neige. Créer le lecteur unifié `useDetourAudioPlayer.ts` qui joue la voix dans la langue choisie (`fr`, `en` ou `fi`) et superpose en boucle fluide l'ambiance associée au lieu (`ambientKey`) à 16 % de volume, avec fondu d'entrée/sortie et coupure immédiate à la fermeture ou lors d'un appel téléphonique.

**Critères d'acceptation :**
- [ ] Chaque ambiance a sa source réelle et sa licence libre documentées ; 0 son généré mathématiquement.
- [ ] Basculer la langue d'écoute entre `fr`, `en` et `fi` change la piste vocale tout en réutilisant le même fichier d'ambiance local sans téléchargement triple.
- [ ] Mettre en pause, fermer la fiche ou recevoir une interruption audio coupe proprement voix **et** ambiance.

**Vérification :**
- [ ] Tests unitaires du lecteur (états play/pause/stop, sélection langue `fr`/`en`/`fi`, fallback si ambiance absente) : `npm test -- app/src/features/audioWalk/`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/features/audioWalk/useDetourAudioPlayer.ts` (nouveau)
- `app/src/features/audioWalk/ambiances.ts` (nouveau)
- `app/src/features/audioWalk/useAudioGuide.ts`
- `docs/README.md` (crédits et licences des ambiances)

---

### Tâche 4.4 : Lancer l'audio depuis chaque POI (infobulle & page longue) + Gestion du stockage dans Réglages
**Taille :** M (5 fichiers) · **Dépendances :** Tâches 4.1 et 4.3, Plan 02 Tâche 2.1

**Description :** Intégrer le mini-lecteur `PoiAudioButton.tsx` (Lecture / Pause / Progression / Choix langue `FR · EN · FI`) directement dans l'infobulle `PlaceBubble` et en haut de `PlaceDetailScreen`. Ajouter dans `ProfileScreen.tsx` (section Réglages → Contenu hors-ligne) l'affichage de l'espace occupé sur le téléphone par ville (ex. « Helsinki · 11,4 Mo »), un bouton « Télécharger les audios (FR/EN/FI) » et un bouton « Libérer l'espace ».

**Critères d'acceptation :**
- [ ] Depuis l'infobulle d'un POI sur la carte ou depuis sa page longue `/place/[id]`, un tap lance l'audio du POI avec son ambiance.
- [ ] Si une balade audio était en lecture, lancer l'audio d'un POI met proprement la balade en pause (jamais deux voix superposées).
- [ ] Dans Réglages, l'utilisateur voit le poids exact en Mo pris sur son téléphone et peut télécharger ou purger une ville en un tap.

**Vérification :**
- [ ] Tests composants : `npm test -- app/src/components/PoiAudioButton.test.tsx app/src/screens/PlaceDetailScreen.test.tsx`
- [ ] Typecheck, lint & i18n 4 langues : `npm run typecheck && npm run lint && npm test`

**Fichiers touchés :**
- `app/src/components/PoiAudioButton.tsx` (nouveau)
- `app/src/components/PoiAudioButton.test.tsx` (nouveau)
- `app/src/components/MapBubbles.tsx`
- `app/src/screens/PlaceDetailScreen.tsx`
- `app/src/screens/ProfileScreen.tsx`

---

### Checkpoint final Plan 04
- [ ] Validation par Baptiste de la page d'écoute pilote (voix France métropolitaine Homme/Femme sans accent québécois + `en` H/F + `fi` H/F + ambiances réelles).
- [ ] Générer et téléverser le lot complet Helsinki + Paris (`fr`, `en`, `fi`).
- [ ] Vérifier le poids du build Android (`assembleDebug` / bundle JS allégé) et tester hors-ligne cache HTTP vidé.
- [ ] `npm run format && npm run typecheck && npm run lint && npm test` tout vert.

## Risques et parades
| Risque | Impact | Parade |
| :--- | :--- | :--- |
| Dérive d'accent (québécois ou anglophone) sur Chatterbox en français | Élevé | Toujours passer un `audio_prompt_path` natif France métropolitaine (15 s nettes, sans bruit, 24 kHz) avec `cfg_weight` calibré et validation sur `ecoute-voix-pilote.html` ; repli possible sur Kokoro/ElevenLabs pro si une phrase résiste |
| Double lecture simultanée (balade GPS + clic manuel sur un POI) | Élevé | Instance audio singleton dans `useDetourAudioPlayer` : toute nouvelle lecture stoppe la précédente avant de démarrer |
