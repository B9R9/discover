# Lieux recommandés

Les lieux choisis par Détour (cafés, restaurants, bars, saunas, lieux touristiques) apparaissent avec le filtre « Recommandés » de la carte.

```
cd server && source .env.production && npm run recommended -- seed recommended/helsinki.json
```

Le fichier est la liste complète de la zone (`areaId`) : relancer le script remplace les recommandations de la zone. Pour chaque lieu, le script cherche un lieu OpenStreetMap à moins de 250 m dont le nom partage un mot (« Ekberg 1852 » et « Café Ekberg ») et le marque recommandé ; sinon, il ajoute le lieu (id `detour/<nom>`, source `detour`). La collecte hebdomadaire OSM ne touche ni à la marque ni aux lieux `detour`. Le script affiche une ligne par lieu : lire les correspondances pour repérer une erreur.

Champs : `name`, `category` (une des catégories de `shared/src/index.ts`), `latitude`, `longitude`, `source` (d'où vient le choix, gardé dans le fichier seulement).

## Helsinki (choix du 2026-12-17)

Choisis dans des guides récents : Time Out Helsinki (cafés juillet 2026, restaurants mars 2026, cuisine finlandaise mai 2026, bars septembre 2026), Visit Finland (saunas, juillet 2026), MyHelsinki et le site de Sea Horse. Les lieux touristiques sont les incontournables de la ville.

À vérifier : les positions sont placées d'après l'adresse, à environ 100 à 200 m près, sans géocodage. Les bars (pas collectés par OSM chez nous) sont ajoutés à cette position : à recaler si besoin. Baptiste peut remplacer ou compléter la liste par ses propres adresses.
