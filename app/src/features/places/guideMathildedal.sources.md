# Mathildedal — sources du pack

Les huit fiches de `guideMathildedal.json` reprennent les huit entrées principales de la recherche. Les contenus et les adresses ont été confrontés aux sites officiels ci-dessous. Les coordonnées sont celles fournies dans la recherche et restent dans les bounds Mathildedal du catalogue (`[22.87, 60.2, 22.94, 60.24]`).

| Fiche | Sources éditoriales officielles | Adresse / coordonnées |
| --- | --- | --- |
| mat-0 — Ruukkitehtaat & History Exhibition | https://mathildedal.fi/en/things-to-do et https://mathildedal.fi/en/faq/ | Zone des forges de Mathildedal ; 60.2195367, 22.9052315 |
| mat-1 — Café Mathildedal | https://mathildedal.fi/en/food-drink et https://mathildedal.fi/en/about-us/ | Ruukinrannantie 6 ; 60.2201303, 22.9039541 |
| mat-2 — Bistro Bruket | https://mathildedal.fi/en/food-drink et https://www.bistrobruket.fi/ | Ruukinrannantie 6 ; 60.2202428, 22.9036818 |
| mat-3 — Rooftop Sauna Hotel Mathildedal | https://mathildedal.fi/en/things-to-do, https://mathildedal.fi/en/about-us/ et https://mathildedal.fi/en/762-2/ | Ruukinrannantie 6 ; 60.2201303, 22.9039541 |
| mat-4 — Ironworks boutiques | https://mathildedal.fi/en/things-to-do et https://www.visitmathildedal.fi/en/shopping/ | Ruukinrannantie 6 ; 60.2193842, 22.9045817 |
| mat-5 — Kyläpanimo & Olutpuoti | https://kylapanimo.fi/ et https://www.visitmathildedal.fi/en/shopping/kylapanimon-olutpuoti | Matildan puistotie 4 ; 60.2166142, 22.9089006 |
| mat-6 — Mathilda Marina & sea swimming beach | https://mathildedal.fi/en/things-to-do, https://www.visitmathildedal.fi/en/activities/beaches-sauna-rentals et https://www.mathildanmarina.fi/ | Ruukinrannantie 4 ; 60.2200404, 22.9013457 |
| mat-7 — Teijo National Park & nature centre | https://www.luontoon.fi/en/destinations/teijo-national-park et https://www.visitmathildedal.fi/en/activities/teijo-national-park | Matildanjärventie 84 ; 60.2101669, 22.9361659 |

## Vérifications et limites

- Kyläpanimo & Olutpuoti est bien présent sur le site officiel de la brasserie et sur la page officielle de Visit Mathildedal ; la fiche utilise donc une source officielle au lieu du seul point OSM initial.
- L’URL actuelle de Teijo National Park est vérifiée sur Luontoon, le service officiel de Metsähallitus. La page Visit Mathildedal complète l’information sur Teijo Nature Center et son adresse.
- Les points de Kyläpanimo et de Teijo sont des coordonnées OSM reprises de la recherche. Les sources officielles valident le lieu, son adresse et son contenu éditorial ; elles ne sont pas présentées comme une certification GPS de ces points.
- Les fiches invitent à vérifier les horaires pratiques sur les sites officiels. Aucune nouvelle plage horaire n’a été ajoutée, et les informations d’ouverture incertaines ont été écartées.

## Illustration et balades originales

- `app/assets/images/mathildedal.png` est une illustration originale en aplats RGB (1260 × 1020), avec la mer à partir de `y=600`, dans la palette des autres packs.
- `mathildedal-village.json` suit mat-6 → mat-2 → mat-0 → mat-4 → mat-1 → mat-5 ; `mathildedal-teijo.json` suit mat-5 → mat-7. Les étapes reprennent uniquement les points OSM documentés du guide ; pour mat-5 et mat-7, il s’agit de points représentatifs, pas d’une certification GPS. Les copies de `app/assets/walks/` et `server/walks/` sont identiques.
- Contrôles FOSSGIS pied : 1 086,5 m pour la balade du village et 1 828,5 m pour Teijo. mat-3 n’est pas ajouté comme étape distincte car sa coordonnée est identique à mat-1 (écart de 0 m) ; la coordonnée partagée sert de point mat-1. mat-1 et mat-2 sont séparés dans l’ordre car leur écart direct est de 19,6 m. mat-7 est isolé du village, les autres liaisons directes avec lui dépassant 2 km ; mat-5 sert de point de liaison aux deux balades.
