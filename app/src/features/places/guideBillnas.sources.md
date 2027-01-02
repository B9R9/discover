# Billnäs — sources et vérifications

Quatre fiches sont retenues dans `guideBillnas.json`. Chacune a une source officielle
et une coordonnée recoupée avec Nominatim/OSM ; les points ci-dessous sont donnés dans
l’ordre **latitude, longitude**. Les horaires restent à revérifier avant une visite.

| Fiche | Source éditoriale officielle | Coordonnées / adresse |
| --- | --- | --- |
| Billnäsin ruukki | https://billnas.fi/en | 60.0851449, 23.6428579 |
| Brukspatrons wärdshus & restaurant | https://billnas.fi/ravintola-en/ ; https://billnas.fi/majoitus-en/ | 60.0855669, 23.6423568 ; Bruksvägen |
| Billnäs Chocolate Factory | https://www.billnas-chocolate-factory.com/ ; https://billnas.fi/have-you-ever-made-chocolate-before/ | Point OSM de la factory 60.0848112, 23.6416796 ; adresse officielle de la boutique Ruukintie 7 |
| Scarlett O'Karis restaurant | https://billnas.fi/scarlett-okaris-4/ | 60.0855385, 23.6433728 |

## Exclusions et points de vigilance

- **Hébergement Brukspatrons** : la page principale présente 30 chambres d’hôtel, tandis que la
  page d’hébergement détaille 43 chambres et appartements avec 87 lits au total. La fiche
  distingue ces deux presentations au lieu de choisir silencieusement un chiffre.
- **Chocolate Factory** : le site dédié donne Ruukintie 7 pour la boutique, alors que le point
  OSM disponible est celui de la factory à Bruksvägen 8. La fiche utilise l’adresse officielle
  Ruukintie 7 et conserve le point OSM comme point représentatif du site, sans le présenter comme
  une entrée arpentée. Les deux sources sont documentées ci-dessus.
- **Café Ellen** : la page officielle https://billnas.fi/cafe-ellen/ est disponible, mais le
  seul point fourni est le point d’adresse Nominatim pour Ruukintie 8
  (60.0848947, 23.6414208), pas une entrée de café arpentée. La fiche est donc exclue.
- **Brukspatrons hotel node** : le nœud hôtel (60.0855763, 23.6422831) est documenté, mais aucun
  hôtel/spa distinct n’est ajouté pour éviter deux fiches pour le même établissement.
- **Mustionjoki** : le point représentatif (60.0929277, 23.6373558) et le contexte officiel du
  village ne vérifient pas un tracé de sentier exact. La rivière n’est pas créée comme fiche
  autonome ; son paysage est seulement mentionné dans `bil-0`, sans itinéraire.
- **Candidats uniquement OSM**, sans source officielle correspondante : historic pharmacy,
  garden restaurant, Vohveleita & Kuplia, Härkätalli deli et Billnäsin riihi. Ils sont exclus du
  guide et du seed recommandé.

Aucun audio, licence ou horaire fixe n’est ajouté à ce pack.

## Assets ajoutés

L’illustration `app/assets/images/billnas.png` est une création originale générée localement en
PNG RGB plat (1260 × 1020), sans photo ni asset tiers ; l’eau commence à la ligne `y=600`.

La balade `billnas-village-fer.json`, copiée à l’identique dans `app/assets/walks/` et
`server/walks/`, reprend les quatre points du guide dans l’ordre Chocolate Factory → ruukki →
Scarlett O’Karis → Brukspatrons. Les écarts directs sont de 75,23 m, 52,32 m et 56,49 m. Le tracé
piéton FOSSGIS `routed-foot` a répondu `Ok` : 236 m et 188,7 s. Aucun point ni itinéraire de
Mustionjoki n’a été inventé.
