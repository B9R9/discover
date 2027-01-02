# Plan d’implémentation — 10 destinations et transition ville

> État actuel : les contenus, balades, illustrations, la sélection et les transitions sont intégrés pour les 12 destinations. Les packs audio/événements des nouvelles destinations, la revue manuelle sur téléphone et la documentation finale restent à finaliser. Les tests audio sont isolés sur Helsinki/Paris via `AUDIO_CITY_IDS`. Les cases de ce plan décrivent le plan initial ; l’avancement détaillé est dans `tasks/todo.md`.

## Overview

Rendre les 10 destinations restantes de `docs/plans/05-navigation-pays-villes-et-destinations.md` sélectionnables avec des fiches complètes et le même écran animé de changement de ville que pour Helsinki et Paris.

Le pilote sera Porvoo. Les autres destinations reprendront le même contrat, avec des livraisons verticales et des points de contrôle.

## État constaté

- `destinations.ts` contient déjà 12 destinations, mais `cities.ts`, `GUIDES`, `MOODS` et `SKYLINES` ne couvrent que Helsinki et Paris.
- Les 10 autres seeds serveur contiennent 55 lieux au total, sans descriptions longues, ambiances, balades locales ou illustrations.
- Les événements embarqués et les fuseaux sont encore conditionnés à Helsinki/Paris ; un autre pays ne doit jamais hériter des événements d’Helsinki.
- `CityChangeOverlay` existe déjà : son fondu, sa brume, ses 3 secondes et la gestion du mouvement réduit sont à réutiliser, pas à réécrire.

## Références et hypothèses

1. `docs/plans/05-navigation-pays-villes-et-destinations.md` est la spécification de contenu ; aucun doublon de spec n’est créé.
2. « Fiches complètes » suit ce plan : POIs vérifiés, textes localisés, conseils/histoires, ambiances, balades, audio et événements prévus par le plan, ainsi que visuels.
3. La transition demandée est l’écran de changement de ville, pas la transition entre onglets ni la caméra Pays ↔ ville.
4. Aucune coordonnée, affirmation éditoriale ou image ne sera inventée. Les sources et licences doivent être documentées et validées.
5. Les modifications non commitées existantes sur la carte et les marqueurs POI ne sont pas modifiées par ce plan.

## Architecture decisions

- Une source unique pour le catalogue des destinations et les métadonnées (pays, fuseau, centre, bounds), en conservant les identifiants et les réglages SQLite existants.
- Un contenu local par destination, avec les composants partagés existants ; pas de dossier horizontal ni de barrel file.
- Des données d’événements et d’audio isolées par destination, avec un état vide explicite lorsqu’un pack n’existe pas.
- `CITY_IDS` décrit les 12 destinations sélectionnables ; `AUDIO_CITY_IDS` ne liste que les packs audio locaux complets (Helsinki et Paris pour l’instant).
- Un registre d’images validé pour `CityChangeOverlay` et l’onglet Balades ; les dimensions et crédits suivent les assets existants.

## Task list

### Phase 1 — Fondations

- [ ] **T1 — Unifier le catalogue** : aligner `CityId`, `CITIES` et `DESTINATIONS`, sans changer les identifiants existants.
- [ ] **T2 — Supprimer les hypothèses Helsinki/Paris** : pays, fuseau, événements et libellés doivent venir des métadonnées de destination.
- [ ] **T3 — Définir le contrat de pack** : guides, moods, balades, audio, événements et images avec validateur commun.

**Checkpoint fondations**
- [ ] Les 12 destinations sont typées et le sélecteur ne perd aucune destination existante.
- [ ] Tests ciblés, typecheck et lint passent.

### Phase 2 — Pilote Porvoo

- [ ] **T4 — Contenu Porvoo** : guide localisé, moods et coups de cœur, à partir de sources officielles vérifiées.
- [ ] **T5 — Expérience Porvoo** : balades, audio et événements prévus par le plan, avec tracés et fuseaux validés.
- [ ] **T6 — Visuel et sélection Porvoo** : illustration, registre `SKYLINES`, activation dans le sélecteur.
- [ ] **T7 — Génération de la transition** : réutiliser `CityChangeOverlay` pour une destination du catalogue, avec tests de timing et mouvement réduit.

**Checkpoint pilote**
- [ ] Porvoo est sélectionnable et affiche ses contenus.
- [ ] L’écran de transition Porvoo reprend visuellement et fonctionnellement celui d’Helsinki.
- [ ] Revue humaine avant la réplication.

### Phase 3 — Réplication aux autres destinations

Chaque destination est livrée en trois sous-tâches S/M : `content`, `experience`, `media`. Les balades multiples sont splittées avant exécution si nécessaire pour rester dans la limite de fichiers.

- [ ] **T8 — Turku** : château, cathédrale, Aura, Kauppahalli, bibliothèque et Ruissalo.
- [ ] **T9 — Tampere** : Finlayson/Tampella, Tammerkoski, saunas, Kauppahalli, Moomins et Pyynikki.
- [ ] **T10 — Rovaniemi** : Aalto, Arktikum, confluent des rivières et culture lapone/arctique.
- [ ] **T11 — Fiskars** : forges de 1649, ateliers, artisans, brasserie et rivière.
- [ ] **T12 — Billnäs** : forges de 1641, halles, artisans, chocolat et Mustionjoki.
- [ ] **T13 — Mathildedal** : village d’art, boulangerie, microbrasserie, alpagas et Teijo.
- [ ] **T14 — Le Blanc-Mesnil** : parc Jacques Duclos, Ferme Notre-Dame, cités-jardins, marché et médiathèque.
- [ ] **T15 — Bordeaux** : quais, Miroir d’eau, Chartrons, Capucins, Bacalan, Darwin, Cité du Vin et CAPC.
- [ ] **T16 — New York** : Chelsea/Essex Market, NYPL, MoMA, Brooklyn Museum, parcs, plages et balade Cinéma ; fuseau `America/New_York`.

Pour chaque destination `X` :

- [ ] `X-content` : fiches et moods complets, IDs et coordonnées validés, sources officielles et traductions complètes.
- [ ] `X-experience` : balades/audio/événements fournis par le plan, sans fuite de données Helsinki/Paris.
- [ ] `X-media` : image et crédit validés, destination activée, transition et onglet Balades utilisant la bonne illustration.

**Checkpoints réplications**
- [ ] Après chaque pays : tests de contenu, typecheck, lint et parcours de sélection.
- [ ] Après les 10 destinations : tous les packs passent le validateur commun.

### Phase 4 — Validation finale

- [ ] **T17 — Vérification et documentation** : tests app/serveur, format, typecheck, lint, parcours sur téléphone et mise à jour de `docs/README.md`, `docs/runbook.md` et `docs/roadmap.md`.

## Risks and mitigations

| Risque | Impact | Mitigation |
| --- | --- | --- |
| Images absentes ou licences non documentées | Transition incomplète ou non publiable | Constituer un manifest source/licence/crédit ; demander les assets manquants avant activation |
| Coordonnées ou textes non vérifiés | Contenu faux sur le terrain | Validateur de bounds/URL/i18n et revue éditoriale humaine |
| Audio sans licence commerciale | Blocage de publication | Valider la licence et la voix avant génération ; ne pas réutiliser les enregistrements prototypes |
| Catalogue partagé trop large | Régressions sur Helsinki/Paris | Pilote Porvoo, tests de non-régression et checkpoints par pays |
| Travail non commité existant | Perte de modifications | Ne toucher que les fichiers du plan et revoir `git status` avant chaque commit |

## Open Questions

- Quels visuels sont fournis par Baptiste, ou quelles sources Wikimedia/official avec licences sont acceptées ?
- Quel ordre de révursion éditoriale et audio faut-il appliquer aux packs avant publication ?
- Le pilote Porvoo et l’ordre Finlande → France → New York sont-ils validés ?
