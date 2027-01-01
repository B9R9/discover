# Sorties de Détour

Les sorties de l'onglet Sorties sont ajoutées à la main. Les expos et concerts d'Helsinki, eux, sont collectés chaque jour (voir plus bas).

```
cd server && source .env.production && npm run events -- seed events/<fichier>.json
```

Un fichier est un tableau d'événements : `title`, `kind`, `placeName`, `latitude`, `longitude` et `startsAt` (avec le décalage horaire, ex. `2026-11-14T11:00:00+02:00`) sont obligatoires ; `endsAt`, `theme`, `description`, `area`, `free` (faux par défaut) et `priceNote` sont facultatifs. Relancer le même fichier met à jour les événements (même titre, même début). Un événement disparaît de l'app trois heures après son début, ou à sa fin s'il en a une.

`exemple-helsinki.json` est un exemple inventé pour essayer l'écran : ne pas le semer en production tel quel. Remplace les événements par de vrais avant.

# Expos et concerts collectés

```
cd server && npm run events -- collect --dry-run                          # affiche, sans base
cd server && source .env.production && npm run events -- collect          # enregistre
```

Source : [Linked Events](https://dev.hel.fi/apis/linkedevents), l'API ouverte de la Ville d'Helsinki (CC BY 4.0, citée dans l'app). On ne prend pas les images : leur licence est plus stricte. Lancée chaque jour par `.github/workflows/events.yml`. Les règles de tri sont dans `src/events/linkedEvents.ts`. Un événement retiré de la source est supprimé ; ceux ajoutés à la main ne sont jamais touchés.

# Expos et concerts de Paris (collecte unique)

```
cd server && npm run events -- paris      # réécrit app/src/features/events/parisEvents.json
```

Source : [Que faire à Paris](https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/), l'agenda ouvert de la Ville de Paris (ODbL, citée dans l'app). Pas d'images. Le résultat est embarqué dans l'app, pas en base : on relance à la main avant un nouveau build. Pas de tâche quotidienne, car le robots.txt d'opendata.paris.fr interdit `/api/` aux robots : il faut l'accord de la Ville avant d'automatiser. Les règles de tri (pas de bibliothèques ni conservatoires, pas d'ateliers, concerts d'un soir seulement, un nom de salle écrit de plusieurs façons regroupé) sont dans `src/events/parisEvents.ts`. Les heures de la source sont l'heure de Paris avec un mauvais décalage : on ne garde que l'heure affichée.
