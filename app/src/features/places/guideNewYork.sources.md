# New York — sources et vérifications

Les huit fiches de `guideNewYork.json` reprennent les adresses, coordonnées et faits de sources
officielles ou institutionnelles. Les textes sont renseignés en français, anglais et finlandais.
Les horaires ne sont pas codés en dur : les conseils renvoient aux pages sources.

| ID | Fiche | Source officielle | Adresse et coordonnée |
| --- | --- | --- | --- |
| nyc-0 | NYPL Stephen A. Schwarzman Building | https://www.nypl.org/locations/schwarzman | Fifth Ave & 42nd St, Manhattan, NY 10018 ; 40.753345, -73.982152 |
| nyc-1 | Chelsea Market | https://www.chelseamarket.com/visit ; https://www.chelseamarket.com/our-story | 75 Ninth Ave, between 15th & 16th Sts, Manhattan, NY 10011 ; 40.742051, -74.004897 |
| nyc-2 | Katz’s Delicatessen | https://www.nyctourism.com/restaurants/katzs-delicatessen/ | 205 E Houston St, Manhattan, NY 10002 ; 40.722343, -73.987353 |
| nyc-3 | The High Line | https://www.thehighline.org/ | Gansevoort Street to West 34th Street, Manhattan, NY 10011 ; 40.747704, -74.004891 |
| nyc-4 | Central Park | https://www.centralparknyc.org/park-history ; https://www.centralparknyc.org/activities | Between Fifth Ave and Central Park West, Manhattan, NY 10024 ; 40.782773, -73.965363 |
| nyc-5 | Brooklyn Bridge Park | https://brooklynbridgepark.org/ | 334 Furman St, Brooklyn, NY 11201 ; 40.698289, -73.999930 |
| nyc-6 | Coney Island Beach | https://www.nyctourism.com/attractions-tours/coney-island/ | Coney Island Beach & Boardwalk, Brooklyn ; point représentatif 40.572842, -73.976089 |
| nyc-7 | Rockaway Beach | https://www.nyctourism.com/places/rockaway-beach/ | Beach 2nd St to Beach 149th St, Queens, NY 11693 ; point 40.571494, -73.851524 |

## Points de géographie et choix éditoriaux

- Coney Island Beach et son boardwalk forment une bande linéaire. Le point `40.572842, -73.976089`
  est une position représentative, pas une entrée unique. La page NYC Tourism citée utilise
  `Surf Avenue` ; la plage Corbin Place–West 37th Street n’a pas été conservée dans la fiche sans
  source de plage dédiée.
- Rockaway Beach s’étend de Beach 2nd St à Beach 149th St. Le point `40.571494, -73.851524` est
  à l’intérieur des limites de la zone New York, tandis que le polygone plus vaste de la plage
  s’étend au-delà. Cette note de géographie reste dans le manifest, pas dans le récit visiteur.
- Central Park est présenté comme créé en 1858, après la compétition de design de 1857–1858 selon
  le Conservancy. Le zoo et le patinage sont à billet ; les concerts peuvent être gratuits ou
  payants. La fiche distingue ces activités de l’accès au parc.
- Chelsea Market conserve la transformation de l’ancienne factory National Biscuit Company,
  documentée par la page Our Story. Les affirmations sur l’Oreo et 1997 ne sont pas reprises sans
  source dédiée vérifiée.

## Exclusions et limites éditoriales

- Smorgasbord, Hook & Ladder, Essex Market et Strand Book Store ne sont pas repris dans ce pack.
- Aucune allusion à When Harry Met Sally pour Katz’s et aucune allusion cinématographique liée à
  DUMBO pour Brooklyn Bridge Park ne sont incluses, car elles ne sont pas vérifiées.
- Aucune donnée d’événement ou audio n’est ajoutée avec ce pack ; l’illustration et la balade sont
  documentées plus bas. Les catégories du seed sont limitées aux valeurs valides et `areaId` est
  `new-york`. Le fuseau horaire est géré ailleurs.

## Ajout ultérieur des assets

L’illustration originale `app/assets/images/new-york.png` est une création locale en PNG RGB
1260×1020, sans photo ni asset tiers, avec l’eau à partir de `y=600`. La balade
`new-york-chelsea-high-line.json`, copiée à l’identique dans `app/assets/walks/` et
`server/walks/`, relie `nyc-1` et `nyc-3` avec leurs coordonnées vérifiées. Le tracé piéton
FOSSGIS `routed-foot` est validé : 845 m au total ; l’écart direct est de 629,3 m selon la
projection de l’app. Les fiches `nyc-0`, `nyc-2`, `nyc-4`, `nyc-5`, `nyc-6` et `nyc-7` sont
exclues des balades : leur point le plus proche parmi les autres fiches est à plus de 2 000 m,
et aucun point de liaison n’a été inventé.
