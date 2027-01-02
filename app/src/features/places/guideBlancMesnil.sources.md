# Le Blanc-Mesnil — sources et vérifications

Les cinq fiches de `guideBlancMesnil.json` reprennent les lieux pour lesquels la recherche fournie
donne une source officielle et un point retenu. Les coordonnées ci-dessous sont exprimées en
`latitude, longitude`. Les horaires ne sont pas codés en dur : les conseils renvoient aux pages
officielles.

| Fiche | Source officielle | Coordonnées retenues |
| --- | --- | --- |
| blo-0 — Parc Anne de Kiev | https://www.blancmesnil.fr/votre-mairie/bienvenue-au-blanc-mesnil/le-parc-anne-de-kiev | `48.945181, 2.468851` |
| blo-1 — Médiathèque Édouard-Glissant | https://www.blancmesnil.fr/les-loisirs/la-culture-au-blanc-mesnil/mediatheques | OSM `48.944008, 2.465703` |
| blo-2 — Marché du centre | https://www.blancmesnil.fr/votre-mairie/bienvenue-au-blanc-mesnil/les-marches-alimentaires | OSM, pin final documenté `48.935142, 2.462700` |
| blo-3 — La Pièce Pointue / cité Pierre Semard | https://www.caue-observatoire.fr/ouvrage/la-piece-pointue-cite-pierre-semard-au-blanc-mesnil/ | `48.933300, 2.473901` |
| blo-4 — Musée de l’Air et de l’Espace | https://www.museeairespace.fr/visiteurs/acces/ ; https://www.museeairespace.fr/a-voir-a-faire/activites/boarding-pass/ | GPS officiel `48.947988, 2.437012` |

## Choix de points et conflits

- **Parc Anne de Kiev :** la page municipale utilise ce nom. Le nom Jacques-Duclos visible sur un
  plan est différent ; l’alias n’est pas confirmé et n’est pas utilisé dans la fiche ou le seed.
- **Médiathèque Édouard-Glissant :** le point OSM `48.944008, 2.465703` est retenu. Le GPS de
  l’annuaire municipal diffère d’environ 65 m ; aucun point moyen n’a été calculé.
- **Marché du centre :** la page municipale liste Casanova Sud, Tilleuls Nord et les marchés du
  centre. Les points OSM, municipal et BAN diffèrent d’environ 230 m. Le point OSM
  `48.935142, 2.462700` est choisi comme pin final documenté ; cette divergence est conservée ici
  et l’ancien pin du seed n’est pas repris.
- **La Pièce Pointue / cité Pierre Semard :** les faits reprennent le CAUE : ensemble de 6 ha,
  225 logements, 6 ateliers d’artistes, architecte Iwona Buczkowska et achèvement en 1993.
  L’attribution à Lurçat n’est pas reprise.
- **Musée de l’Air et de l’Espace :** le GPS officiel et les informations pratiques sont retenus
  depuis la page d’accès. La page Boarding Pass confirme les aéronefs : 1 Boeing, 2 Concorde et
  1 Dakota.

## Exclusions

- **Ferme Notre-Dame :** la page officielle et l’adresse sont disponibles, mais le point OSM
  `48.948156, 2.464070` contredit le point BAN approximatif `48.949958, 2.465055` et le GPS
  municipal. Le conflit n’est pas résolu : la ferme est exclue du guide et du seed.
- **Espace culturel Musique & Danse / ex-2 Pièces Cuisine :** la page municipale et le point OSM
  `48.928938, 2.475140` sont fournis, mais l’ancienne URL `deuxpiecescuisine.net` n’est pas une
  source pour ce lieu et le GPS de l’annuaire contredit le point OSM. L’identité et la position ne
  sont pas silencieusement résolues : l’entrée est exclue du guide et du seed.

Les anciennes entrées du seed avec des noms ou des pins non vérifiés ne sont pas conservées. Aucun
audio ni événement n’est ajouté avec ce pack ; l’illustration et la balade sont documentées plus bas.

## Ajout ultérieur des assets

L’illustration originale `app/assets/images/blanc-mesnil.png` a été générée localement en PNG RGB
1260×1020, sans photo ni asset tiers. La balade `blanc-mesnil-centre.json`, copiée à l’identique dans
`app/assets/walks/` et `server/walks/`, relie `blo-0`, `blo-1`, `blo-2` et `blo-3` avec leurs coordonnées
vérifiées. Le tracé piéton FOSSGIS `routed-foot` est validé : 2 797,6 m au total, avec des tronçons de
564,6 m, 1 239,3 m et 993,7 m. `blo-4` — Musée de l’Air et de l’Espace — est exclu de cette balade :
son point le plus proche des autres fiches est à 2 143,8 m, au-delà de la limite de 2 000 m ; aucun point
de liaison n’a été inventé.
