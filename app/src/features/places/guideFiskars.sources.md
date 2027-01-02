# Fiskars — sources du pack

Les huit fiches de `guideFiskars.json` utilisent des sources officielles dédiées lorsque celles-ci
existent. Les adresses portent le code postal `10470 Fiskars`, confirmé par les pages des lieux.
Les coordonnées ci-dessous sont données en `latitude, longitude` et restent dans les bounds Fiskars.

| Fiche | Source officielle | Coordonnées / adresse |
| --- | --- | --- |
| Fiskars Museum (fisk-0) | https://fiskarsmuseum.fi/en ; https://fiskarsvillage.fi/nae-ja-koe/museot-ja-galleriat/ | Peltorivi 13, 10470 ; 60.1317625, 23.5546259 |
| Veitsitehdas (fisk-1) | https://fiskarsvillage.fi/elamykset/veitsitehdas/ | Peltorivi 7, 10470 ; 60.1308875, 23.5504844 |
| Fiskars Wärdshus (fisk-2) | https://www.wardshus.fi/hotelli/ | Fiskarsvägen 326 A, 10470 ; 60.1273761, 23.5383212 |
| KWUM Ceramics Museum (fisk-3) | https://www.kwum.fi/ | Baklurantie 12, 10470 ; 60.1351631, 23.5605304 |
| Bianco Blu Glass Studio (fisk-4) | https://biancoblu.fi/ | Kuparivasarantie 7, 10470 ; 60.1269981, 23.5410575 |
| ONOMA Artisans Cooperative (fisk-5) | https://onoma.fi/meista/ | Fiskarsintie 360, 10470 ; 60.1298720, 23.5422892 |
| Tree Species Path (fisk-6) | https://fiskarsvillage.fi/elamykset/puulajipolku/ | Fiskarsvägen 347, 10470 ; 60.1287217, 23.5414899 |
| Rissla Forest Trail (fisk-7) | https://fiskarsvillage.fi/elamykset/risslan-metsapolku/ | Départ Långdalintie, 10470 ; 60.1365300, 23.5445394 |

## Vérifications éditoriales

- Le musée est décrit seulement à partir de la présence documentée de la fonderie depuis 1649 et de
  la vie quotidienne des ateliers. Les affirmations sur des privilèges de la Reine Christine et sur
  une production pour toute la Finlande ont été retirées faute de source primaire suffisante.
- La page ONOMA `meista` date les nouveaux locaux d’Uusi Kasarmi de mai 2024, tandis que le pied de
  page indique « starting from 1.3.2024 ». La fiche ne retient que l’année 2024 et renvoie à la page
  dédiée pour vérifier les informations pratiques.
- Les horaires, expositions et conditions d’accès sont à revérifier sur les sources dédiées ; aucun
  horaire fixe n’est codé en dur.

## Illustration et balades Détour

L’illustration originale `app/assets/images/fiskars.png` est une scène plate RGB de 1260 × 1020
pixels, avec l’eau à partir de y=600, créée pour ce pack sans image tierce. Les balades
`fiskars-village.json` (Rissla → Veitsitehdas → Fiskars Museum → KWUM) et
`fiskars-artisans.json` (Fiskars Wärdshus → Bianco Blu → Tree Species Path → ONOMA) reprennent
uniquement les coordonnées du guide, en `[longitude, latitude]`, avec des copies identiques dans
`app/assets/walks/` et `server/walks/`. Les tracés ont été validés avec FOSSGIS `routed-foot`
(HTTP 200, code `Ok`) ; les distances totales des tracés piétons sont de 2 240,4 m et 717,1 m.
