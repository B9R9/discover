# Contenu SQLite local

`city-packs.db` est un fichier SQLite généré pour la démo locale, sans Supabase ni Postgres.
Il contient la table `city_packs`, utilisée par l’app pour mettre en cache les packs de villes.

Pour régénérer ou mettre à jour les 12 packs depuis les guides, ambiances et balades du repo :

```bash
cd server
npm run import:sqlite
```

Le fichier par défaut est `server/data/city-packs.db`. Un autre chemin peut être fourni :

```bash
npm run import:sqlite -- /tmp/city-packs.db
```

Les fichiers `.db` et leurs fichiers WAL sont ignorés par Git. Cet import ne modifie pas l’API Postgres de production.

## API de démo Android

Lancer le serveur HTTP de démo depuis `server` :

```bash
# Local uniquement
npm run demo:api

# Accessible depuis un Android sur le même Wi-Fi
HOST=0.0.0.0 npm run demo:api
```

Endpoints : `GET /health` et `GET /cities/:cityId/bundle`. Le serveur ouvre SQLite en lecture seule et prend en charge `If-None-Match` / `304`.

Dans `app/.env`, definir pour la démo :

```env
EXPO_PUBLIC_CITY_PACK_API_URL=http://IP_DU_MAC:3000
```

Puis relancer Metro. Cette variable est vide par défaut : l’app utilise donc ses données embarquées ou son cache sans appeler l’API de démo en production. `CITY_PACKS_DB` permet de choisir un autre fichier SQLite.
