# Lieux recommandés

Les lieux choisis par Détour (cafés, restaurants, bars, saunas, lieux touristiques) apparaissent avec le filtre « Recommandés » de la carte.

```
cd server && source .env.production && npm run recommended -- seed recommended/helsinki.json
```

Le fichier est la liste complète de la zone (`areaId`) : relancer le script remplace les recommandations de la zone. Pour chaque lieu, le script cherche un lieu OpenStreetMap à moins de 250 m dont le nom partage un mot (« Ekberg 1852 » et « Café Ekberg ») et le marque recommandé ; sinon, il ajoute le lieu (id `detour/<nom>`, source `detour`). La collecte hebdomadaire OSM ne touche ni à la marque ni aux lieux `detour`. Le script affiche une ligne par lieu : lire les correspondances pour repérer une erreur.

Champs : `name`, `category` (une des catégories de `shared/src/index.ts`), `latitude`, `longitude`, `source` (d'où vient le choix, gardé dans le fichier seulement).

## Helsinki (choix du 2026-12-17)

Choisis dans des guides récents : Time Out Helsinki (cafés juillet 2026, restaurants mars 2026, cuisine finlandaise mai 2026, bars septembre 2026), Visit Finland (saunas, juillet 2026), MyHelsinki et le site de Sea Horse. Les lieux touristiques sont les incontournables de la ville.

Ajout du 2027-01-01 : 24 lieux le long des balades longues, avec leurs positions du registre de la Ville (api.hel.fi/servicemap).

Positions recalées le 2027-01-01 : placées à la main au départ, 36 des 50 premières étaient fausses de plus de 50 m (jusqu'à 590 m), trop pour valider une photo sur place. Elles viennent maintenant du registre de la Ville, sauf trois : Nokka et Kaisan pitseria (point de leur adresse) et Kuninkaanportti (Sygic). Pour un nouveau lieu, chercher sa position avec `https://api.hel.fi/servicemap/v2/search/?q=<nom>&type=unit&municipality=helsinki`. Baptiste peut remplacer ou compléter la liste par ses propres adresses.

## Paris (choix du 2026-12-30)

50 lieux choisis dans Time Out Paris (cafés juillet 2026, restaurants avril 2026, bistrots novembre 2026, bars juin 2025), Paris ZigZag (bouillons, 2026), le classement World's 50 Best Bars 2026 et Paris je t'aime (office de tourisme). Les lieux touristiques sont les incontournables de la ville.

Écartés car fermés à cette date : Centre Pompidou (travaux jusqu'en 2030), observatoire de la tour Montparnasse, musée Nissim de Camondo, marché des Enfants-Rouges (incendie d'octobre 2026, à remettre quand la halle rouvre), piscine de la Butte-aux-Cailles (jusqu'en 2028), piscine Joséphine-Baker (définitif).

Positions : une partie des monuments vient des listes de monuments historiques de Wikipédia (à la seconde d'arc, soit 30 m). Les autres étaient placés à la main. Contrôle du 2027-01-01 : cafés, restaurants, bars et hammams recalés sur OpenStreetMap (Nominatim) ou, s'ils n'y sont pas, sur leur adresse dans la Base Adresse Nationale (`data.geopf.fr/geocodage`). 12 lieux sur 50 étaient faux de plus de 50 m (155 m au plus). Les grands monuments et les parcs, déjà justes, gardent leur position ; pour le Louvre et le Père-Lachaise, c'est la pyramide et le côté de l'entrée principale, pas le centre du site.

Avant de semer : la zone `paris` doit exister en base (`npm run collect -- paris`), et l'API ne la sert que si `paris` est dans `OPEN_DEPARTMENTS` (`server/src/api/openAreas.ts`).
