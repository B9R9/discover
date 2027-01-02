# Bordeaux — sources du pack

Les huit fiches de `guideBordeaux.json` reprennent les adresses, les coordonnées et les faits
fournis par les pages officielles ci-dessous. Les textes sont complets en français, anglais et
finnois. Les horaires sont à revérifier avant la visite.

| Fiche | Source officielle | Adresse / point |
| --- | --- | --- |
| bor-0 — Miroir d’eau & Place de la Bourse | https://www.bordeaux-tourisme.com/sites-monuments/miroir-eau-place-bourse | Place de la Bourse 33000 ; 44.841692, -0.569083 |
| bor-1 — Marché des Capucins | https://marchedescapucins.com/notre-histoire/ | Place des Capucins ; 44.830443, -0.567787 |
| bor-2 — Les Halles de Bacalan | https://biltoki.com/halles/halles-de-bacalan | 15 quai du Maroc 33300 ; point carte opérateur 44.8630981, -0.5515624 |
| bor-3 — Darwin Écosystème / Caserne Niel | https://www.bordeaux-tourisme.com/patrimoine-culturel/darwin-caserne-niel.html ; https://darwin.camp/mentions-legales/ | 87 quai des Queyries 33100 ; 44.849164, -0.561219 |
| bor-4 — La Cité du Vin | https://www.laciteduvin.com/fr | 134 Quai de Bacalan / Esplanade de Pontac 33300 ; 44.862372, -0.550019 |
| bor-5 — CAPC musée d’art contemporain | https://www.capc-bordeaux.fr/ | 7 rue Ferrère 33300 ; 44.848640, -0.572157 |
| bor-6 — Bibliothèque municipale Mériadeck | https://www.bordeaux.fr/bibliotheque-meriadeck | 85 cours du Maréchal Juin 33000 ; 44.835305, -0.586884 |
| bor-7 — Rue Sainte-Catherine | https://www.bordeaux-tourisme.com/patrimoine-culturel/rue-sainte-catherine.html | Rue Sainte-Catherine, Bordeaux ; point OSM représentatif 44.839700, -0.574146 |

## Points de vigilance

- **bor-0 :** la place de la Bourse date de 1735–1755 ; le Miroir d’eau est une installation plus
  récente avec un réservoir souterrain de 800 m³. Bordeaux Tourisme indique une maintenance de
  novembre à avril : la fiche signale cette période sans figer les horaires.
- **bor-1 :** le marché hebdomadaire date de 1749. Les structures métalliques récupérées après
  l’exposition de 1878 ont été réunies par une galerie en fer et en verre en 1881 ; la fiche ne
  présente pas 1878 comme l’année de la galerie.
- **bor-2 :** l’opérateur actuel donne `15 quai du Maroc` et son lien carte fournit le point
  `44.8630981, -0.5515624`. L’ancienne adresse touristique `10 Esplanade de Pontac` et l’ancienne
  URL Biltoki ne sont plus utilisées. La balade Darwin–Bacalan a été mise à jour avec ce point.
- **bor-3 :** la page légale Darwin donne `87 quai des Queyries 33100`, code postal retenu dans la
  fiche ; la page de tourisme indique 33000.
- **bor-6 :** la Ville de Bordeaux indique 29 000 m² au total, dont 9 000 m² publics, sur 11
  niveaux ; ces chiffres remplacent l’ancienne estimation de 27 000 m².
- **bor-7 :** les coordonnées sont un point OSM représentatif d’un segment, pas une entrée unique
  ni le milieu de toute la rue. La rue fait environ 1 200 m, est piétonne depuis 1984 et relie la
  place de la Comédie à la place de la Victoire.

## Exclusions

- **La Boca Foodcourt** est exclue : son site officiel n’est pas vérifié.
- **Passage Sarget** est exclu : aucune URL officielle n’est disponible.
- La Boca Foodcourt n’a pas été fusionnée avec Les Halles de Bacalan.

Le pack contient les balades et l’illustration listées ci-dessous ; il ne contient pas d’événement.

## Assets média et balades

- `app/assets/images/bordeaux.png` : illustration originale en aplats RVB, 1260 × 1020, avec une
  façade classique inspirée de la place de la Bourse, un pont sur la Garonne et l’eau à partir de
  `y=600`.
- `bordeaux-centre.json` et `bordeaux-darwin-bacalan.json` : copies identiques dans
  `app/assets/walks/` et `server/walks/`. Les waypoints reprennent les coordonnées du guide ;
  les tracés piétons FOSSGIS `routed-foot` sont validés. Le tracé centre fait 4 913,1 m et le
  tracé Darwin–Bacalan, après correction du point Bacalan, fait 2 705,6 m (2 168,3 s).
