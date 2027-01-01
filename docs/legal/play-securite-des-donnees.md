# Formulaire « Sécurité des données » du Play Store

_Brouillon du 16 décembre 2026, tiré du code (app et serveur). À relire avec la politique de confidentialité avant de remplir la Play Console._

## Réponses générales

- L'app collecte-t-elle ou partage-t-elle des données ? **Oui**, seulement avec un compte ou un partage volontaire.
- Les données sont-elles chiffrées en transit ? **Oui** (HTTPS vers notre API, Supabase, openrouteservice et OpenFreeMap).
- L'utilisateur peut-il demander la suppression de ses données ? **Oui** : dans l'app (Profil, Réglages, Compte, « Supprimer mon compte »). Google demande aussi un lien web de suppression de compte : [URL à créer].
- Partage avec des tiers (au sens de Google) : **non**. Supabase, Render, Resend et openrouteservice sont des sous-traitants qui agissent pour nous, ce que Google ne compte pas comme un partage.

## Données collectées

| Catégorie Play | Type | Collecté | Facultatif | Finalité |
| --- | --- | --- | --- | --- |
| Infos personnelles | Adresse e-mail | Oui | Oui (compte facultatif) | Gestion du compte |
| Infos personnelles | Identifiants utilisateur (pseudo, identifiant de compte) | Oui | Oui | Gestion du compte, fonctionnalités de l'app |
| Photos et vidéos | Photos | Oui, celles que l'utilisateur partage | Oui | Fonctionnalités de l'app |
| Fichiers audio | Enregistrements vocaux | Oui, les extraits de balade gardés | Oui | Fonctionnalités de l'app |
| Messages | Autres contenus créés par l'utilisateur (commentaires, mots doux, textes des extraits, noms de balades) | Oui | Oui | Fonctionnalités de l'app |
| Position | Position précise | Oui, seulement les lieux et tracés que l'utilisateur publie ou envoie | Oui | Fonctionnalités de l'app |
| Activité dans l'app | Autres actions (« J'y vais », signalements, amis) | Oui | Oui | Fonctionnalités de l'app, sécurité |

## Données traitées seulement sur le téléphone

Google ne compte pas comme « collectées » les données qui ne quittent pas l'appareil : la position en direct et en arrière-plan, les chemins parcourus, la carte découverte, les photos non partagées, la galerie lue à l'import, les voyages et les zones privées. Elles restent sur le téléphone.

## Points à vérifier

- **Position précise envoyée à openrouteservice** (ou à FOSSGIS s'il ne répond pas) : le téléphone appelle directement ce service avec le départ et l'arrivée d'un itinéraire. Il faut décider avec Google si c'est une collecte : le service agit pour nous, mais la requête ne passe pas par nos serveurs.
- **Déclaration de la position en arrière-plan** : un formulaire à part, avec une vidéo qui montre l'explication avant la demande et l'usage (la carte se dévoile écran éteint).
- **Achats** : traités par Google Play, rien n'est gardé par nous tant que `MAP_SALES_OPEN` est à `false`.
