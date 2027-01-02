# Plans d'implémentation — Retour UX du 02/01/2027

Ce dossier découpe l'intégralité du retour UX du 2 janvier 2027 en **8 plans d'exécution autonomes** : **5 lots sur le tronc principal** + **3 branches commerciales indépendantes**, conçus par tranches verticales (*vertical slicing* : 1 à 5 fichiers par tâche, critères d'acceptation et commandes de vérification).

## Index des plans

| Ordre | Plan | Cible Git | Objectif principal |
| :--- | :--- | :--- | :--- |
| **01** | [01-evenements-fetes-et-liens-poi.md](./01-evenements-fetes-et-liens-poi.md) | `main` (Lot 1 — en premier) | Réparer concerts/expos Helsinki, événements & fêtes actifs du jour sur la carte, Lux + POIs d'étapes (Vappu), images d'événements, vrais sites officiels des POIs, **version de l'app dans les Réglages** |
| **02** | [02-fiches-poi-histoire-et-editorial.md](./02-fiches-poi-histoire-et-editorial.md) | `main` (Lot 2) | Page longue par POI (photo en haut, infos, audio, description), POIs historiques en 3 volets (classique, insolite, tips dès l'infobulle), ton amusant/curieux/partageable |
| **03** | [03-filtres-categories-cinema-et-glace.md](./03-filtres-categories-cinema-et-glace.md) | `main` (Lot 3) | Filtres Plages, Marchés & Food courts (séparé), Shopping, Culture (+ Bibliothèques), filtre Balades « Aux alentours » (rayon périurbain ~12–15 km), balades Cinéma, marches sur la glace (statut officiel Helsinki) |
| **04** | [04-app-legere-fetch-et-audio-chatterbox.md](./04-app-legere-fetch-et-audio-chatterbox.md) | `main` (Lot 4) | App légère (~30 Mo) avec fetch delta + cache local par ville/langue, voix Chatterbox **France métropolitaine sans accent québécois + alternance homme/femme** (`fr`, `en`, `fi`), vraies ambiances mixées à part, audio depuis chaque POI |
| **05** | [05-navigation-pays-villes-et-destinations.md](./05-navigation-pays-villes-et-destinations.md) | `main` (Lot 5) | Hiérarchie Pays → Villes autonomes → Villages artistiques (Carte + Réglages + transitions caméra), tips culture du pays, ajout de Turku, Porvoo, Tampere, Rovaniemi, Fiskars, Mathildedal, Billnäs, Le Blanc-Mesnil, Bordeaux, New York |
| **06** | [06-branche-monetisation.md](./06-branche-monetisation.md) | `feat/monetization` | Achats ville/pays, déblocage multi-audio & balades supplémentaires, pub native non intrusive |
| **07** | [07-branche-travel-planner.md](./07-branche-travel-planner.md) | `feat/travel-planner` | Travel Agenda / Planner : listes de choses que l'on veut faire, organisation par journée de séjour, projection sur la carte |
| **08** | [08-branche-recommandations-evenements.md](./08-branche-recommandations-evenements.md) | `feat/personalized-events` | Proposition d'événements basée sur les lieux visités et aimés, calculée 100 % en local sur SQLite (zéro historique envoyé au serveur) |

---

## Graphe de dépendances et parallélisation

```
[Plan 01 : Événements du jour, Fêtes, Images & URLs POI] ──┬──► [Plan 08 : Branche feat/personalized-events]
                                                           │
[Plan 02 : Fiches POI longues, Histoire & Ton éditorial] ──┼──► [Plan 07 : Branche feat/travel-planner]
                                                           │
[Plan 03 : Nouveaux filtres (12-15 km), Cinéma & Glace] ───┴──► [Plan 04 : App légère, Fetch CDN & Voix FR métro H/F]
                                                                           │
                                                                           ▼
                                                                [Plan 05 : Navigation Pays/Villes & 10 nouvelles destinations]
                                                                           │
                                                                           ▼
                                                                [Plan 06 : Branche feat/monetization]
```

### Règles transversales obligatoires (Definition of Done)

1. **Taille des fichiers** : **< 500 lignes** strictes (découper dès 350–400 lignes, une responsabilité par fichier).
2. **Typage & contrats** : TypeScript strict, zéro `any`, types partagés dans `/shared/src/index.ts`, mise à jour simultanée des fakes dans `server/src/api/*.test.ts`.
3. **Traductions i18n** : UI en 4 langues (`fr`, `en`, `fi`, `sv` — vérifié par `t.test.ts`) ; récits audio en `fr`, `en`, `fi` (français de France métropolitaine sans accent québécois, alternance homme/femme).
4. **Contraste & Thèmes** : tokens `on<Fond>` de `app/src/theme/tokens.ts`, `tokens.test.ts` ≥ 4,5:1 en clair et sombre (Nordique et Carnet).
5. **Positions & Villes autonomes** : aucune coordonnée GPS inventée (`api.hel.fi/servicemap`, BAN, NYC Open Data, OSM) ; chaque ville (Helsinki, Porvoo, Turku…) a son périmètre propre et le filtre « Aux alentours » reste périurbain (~12–15 km).
6. **Vie privée intacte** : historique GPS, lieux découverts, agenda et profil de goûts restent dans `expo-sqlite` sur l'appareil.
7. **Commandes de validation à chaque checkpoint** :
   ```bash
   npm run format
   npm run typecheck
   npm run lint
   npm test
   ```
8. **Documentation continue** : mise à jour de `docs/README.md`, `docs/runbook.md` et `docs/roadmap.md` dans le même commit.
