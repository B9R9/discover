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

## Balades thématiques de Paris (ajoutées le 2026-12-30)

Même méthode que pour Helsinki : étapes placées à la main, à environ 100 m près, recalées sur les chemins au semis. Une copie de chaque fichier est embarquée dans l'app (`app/assets/walks/`) ; un test vérifie que les deux sont identiques.

| Fichier | Thème | Étapes |
|---|---|---|
| `paris-centre.json` | Incontournables | Parvis de Notre-Dame, Sainte-Chapelle, pont des Arts, Louvre, Orangerie |
| `paris-passages-couverts.json` | Passages couverts | Véro-Dodat, Vivienne, Panoramas, Jouffroy, Verdeau (ferment le soir, certains le dimanche) |
| `paris-art-nouveau-auteuil.json` | Architecture | Castel Béranger, immeubles Agar, hôtel Mezzara, hôtel Guimard, maison La Roche, rue Mallet-Stevens |
| `paris-street-art-13e.json` | Street art | Boulevard Vincent-Auriol (171 à 81), place Pinel, rue du Chevaleret |
| `paris-montmartre.json` | Quartier | Abbesses, Moulin de la Galette, Maison Rose, Lapin Agile, musée de Montmartre, place du Tertre, Sacré-Cœur |
| `paris-canal-saint-martin.json` | Au fil de l'eau | République, Hôtel du Nord, Point Éphémère, Rotonde, pont levant de Crimée |
| `paris-belleville-bars.json` | Quartier, sortie | Rue Denoyez, Le Baratin, belvédère Willy-Ronis, regard Saint-Martin, église de Ménilmontant, La Bellevilloise |
| `paris-marais.json` | Patrimoine | Hôtel de Ville, hôtel de Soubise, musée Picasso, Carnavalet, place des Vosges, hôtel de Sully, hôtel de Sens |
| `paris-coulee-verte.json` | Nature | Bastille, viaduc des Arts, jardin de Reuilly, allée Vivaldi, square Charles-Péguy (la promenade est en hauteur : vérifier que le tracé ne suit pas l'avenue Daumesnil) |
| `paris-quartier-latin.json` | Jardins, histoire | Saint-Julien-le-Pauvre, Cluny, Panthéon, arènes de Lutèce, Grande Mosquée, Grandes Serres |
| `paris-faubourg-marches.json` | Marchés | Marché d'Aligre, cour de l'Étoile-d'Or, cour Damoye, marché Bastille (jeudi et dimanche) |

Récits audio (`app/src/features/audioWalk/catalogParis.json`) pour centre, Montmartre, Marais et passages couverts. Leurs étapes sont des étapes de la balade : déplacer un point ici demande de le déplacer aussi là-bas (un test le vérifie). Sources des faits, vérifiées le 2026-12-30 : Wikipédia (pont des Arts, pyramide du Louvre, Moulin de la Galette, Lapin Agile, Sacré-Cœur, place des Vosges, musée Carnavalet, galeries Véro-Dodat et Vivienne, passages des Panoramas et Verdeau), musée de l'Orangerie (Nymphéas), paris.fr (mur des je t'aime), Paris ZigZag (place de Grève), Sortir à Paris (boulet de l'hôtel de Sens), Brut (dates de Notre-Dame).
