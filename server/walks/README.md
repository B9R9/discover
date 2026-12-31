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

Ajoutées le 2026-12-31, à la demande de Baptiste :

| Fichier | Thème | Étapes |
|---|---|---|
| `paris-pere-lachaise.json` | Cimetière | Avenue principale, Jim Morrison (6e division), chemin Molière et La Fontaine, maréchaux d'Empire, Mur des Fédérés et Édith Piaf (97e), Oscar Wilde (89e), crématorium, porte Gambetta |
| `paris-thermopyles.json` | Ruelles du 14e | Rue Daguerre, rue Hallé, rue du Moulin-Vert, cité Bauer, rue des Thermopyles, Notre-Dame-du-Travail |
| `paris-passages-sentier.json` | Passages couverts | Choiseul, Grand-Cerf, Bourg-l'Abbé, Prado, Brady |
| `paris-allees-menilmontant.json` | Allées | Villa de l'Ermitage, cité Leroy, passage des Soupirs, la Campagne à Paris (escaliers) |
| `paris-allees-mouzaia.json` | Allées | Botzaris, rue de Mouzaïa et ses villas, rue de la Liberté, Danube |

Accès vérifiés le 2026-12-31. Père-Lachaise : jusqu'à 17 h 30 en hiver (6 nov. 2026 au 15 mars 2027), dernier accès 15 min avant ; musique, vélos et chiens interdits ; tombe d'Héloïse et Abélard en restauration jusqu'en août 2027 (paris.fr). Passages Choiseul, Grand-Cerf et Bourg-l'Abbé fermés le dimanche ; passage du Caire laissé de côté, annoncé fermé pour travaux (passagesetgaleries.fr). Hameau du Danube laissé de côté : privé. Les allées sont habitées : y marcher sans bruit. Positions : visorando.com (Père-Lachaise), etvoila.paris (Thermopyles, Bourg-l'Abbé), Wikipédia (tombe d'Oscar Wilde, passage Brady) ; les autres à la main, à environ 100 m près.

Récits audio (`app/src/features/audioWalk/catalogParis.json`) pour centre, Montmartre, Marais et passages couverts. Leurs étapes sont des étapes de la balade : déplacer un point ici demande de le déplacer aussi là-bas (un test le vérifie). Sources des faits, vérifiées le 2026-12-30 : Wikipédia (pont des Arts, pyramide du Louvre, Moulin de la Galette, Lapin Agile, Sacré-Cœur, place des Vosges, musée Carnavalet, galeries Véro-Dodat et Vivienne, passages des Panoramas et Verdeau), musée de l'Orangerie (Nymphéas), paris.fr (mur des je t'aime), Paris ZigZag (place de Grève), Sortir à Paris (boulet de l'hôtel de Sens), Brut (dates de Notre-Dame).

Ambiances des récits français : enregistrements réels faits à Paris, collection radio aporee d'archive.org, tous indiqués « domaine public » par leur auteur (vérifié le 2026-12-31). Quand le lieu exact n'existe pas, un endroit proche ou semblable le remplace.

| Étape | Lieu de l'enregistrement | Auteur | Source |
| --- | --- | --- | --- |
| Place des Abbesses | place des Abbesses | Carlo Patrão | [aporee_24490_28423](https://archive.org/details/aporee_24490_28423) |
| Notre-Dame, pyramide du Louvre | square du Vert-Galant | Thijs Geritz | [aporee_44694_50797](https://archive.org/details/aporee_44694_50797) |
| Pont des Arts, Hôtel de Ville | la Seine, quai Voltaire | Piotrek Zyla | [aporee_52829_60350](https://archive.org/details/aporee_52829_60350) |
| Orangerie | entrée des Tuileries, place de la Concorde | pauline.detavernier | [aporee_70874_82634](https://archive.org/details/aporee_70874_82634) |
| Moulin de la Galette | square d'Anvers | Peter Cusack | [aporee_64288_74175](https://archive.org/details/aporee_64288_74175) |
| Lapin Agile | terrasse de café, rue de La Jonquière | Richard Bentley | [aporee_44371_50460](https://archive.org/details/aporee_44371_50460) |
| Sacré-Cœur | Montmartre | Claire Sauvaget | [aporee_74139_86743](https://archive.org/details/aporee_74139_86743) |
| Carnavalet | rue Roger-Verlomme | henry.yohann | [aporee_55704_63669](https://archive.org/details/aporee_55704_63669) |
| Place des Vosges | arcades de la place | henry.yohann | [aporee_55708_63673](https://archive.org/details/aporee_55708_63673) |
| Hôtel de Sens | merle dans une cour, rue Sedaine | Laurent Vu The | [aporee_51997_59371](https://archive.org/details/aporee_51997_59371) |
| Véro-Dodat, passage Verdeau | passage Choiseul | Carlo Patrao | [aporee_32628_37507](https://archive.org/details/aporee_32628_37507) |
| Galerie Vivienne | coupole de la Bourse de Commerce | Flavien Gillié | [aporee_63981_73775](https://archive.org/details/aporee_63981_73775) |
| Passage des Panoramas | restaurant, place de la Nation | raphaelr | [aporee_62693_72129](https://archive.org/details/aporee_62693_72129) |
