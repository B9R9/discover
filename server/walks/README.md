# Balades de Détour

Chaque fichier est une balade : `name` et `waypoints` (étapes `[longitude, latitude]`, dans l'ordre). Le script colle les étapes aux chemins piétons avec OpenRouteService, puis enregistre la balade comme balade Détour (sans auteur, lisible sans compte).

```
cd server && source .env.production && npm run walks -- seed walks/<fichier>.json [autres fichiers]
```

Relancer un fichier crée une deuxième balade : ne semer que les nouveaux fichiers.

## Balades thématiques d'Helsinki (ajoutées le 2026-12-17)

Étapes placées à la main d'après les adresses des lieux, à environ 100 m près : le tracé est recalé sur les chemins par OpenRouteService. À vérifier sur la carte après le semis.

| Fichier | Thème | Étapes |
|---|---|---|
| `helsinki-design.json` | Design | Design Museum, Iso Roobertinkatu, Fredrikinkatu, Bulevardi (Ekberg), Amos Rex |
| `helsinki-katajanokka-jugend.json` | Art nouveau | Cathédrale Uspenski, rues jugend de Katajanokka (Luotsikatu), Laivastokatu, Allas |
| `helsinki-street-art.json` | Street art | Métro Sörnäinen, Suvilahti, Kalasatama, Teurastamo |
| `helsinki-saunas-mer.json` | Sauna et mer | Löyly, rivage d'Eira, Café Ursula, port de Kaivopuisto, Allas Sea Pool |
| `helsinki-suomenlinna.json` | Forteresse | Quai principal, église de Suomenlinna, musée, Porte du Roi (bac depuis la place du Marché) |
| `helsinki-kallio-bars.json` | Quartier, sortie | Kulttuurisauna, halle de Hakaniemi, Siltanen, sauna Kotiharju, Vaasankatu, église de Kallio |
| `helsinki-architecture.json` | Architecture | Chapelle de Kamppi, Amos Rex, Kiasma, Oodi, Musiikkitalo, Finlandia |
| `helsinki-halles.json` | Marchés | Vieille halle, place du Marché, Kruununhaka, Pitkäsilta, halle de Hakaniemi |
| `helsinki-seurasaari.json` | Nature, patrimoine | Café Regatta, monument Sibelius, pont de Seurasaari, musée en plein air |
| `helsinki-jardins.json` | Jardins | Jardin botanique de Kaisaniemi, Linnunlaulu, baie de Töölö, Jardin d'hiver |

Les lieux de ces balades sont aussi dans `server/recommended/helsinki.json`.
