# Politique de confidentialité de Détour

_Brouillon du 16 décembre 2026, à relire avant publication. Les passages entre crochets sont à compléter._

Détour est une application mobile qui dévoile une carte là où tu marches et autour des lieux que tu prends en photo. Elle est conçue pour que ta position et ton historique de déplacements restent sur ton téléphone.

## Qui est responsable de tes données

[Nom ou raison sociale, adresse, pays]. Contact : [adresse e-mail de contact].

## Ce qui reste sur ton téléphone

Les données suivantes ne quittent jamais ton téléphone. Nous ne pouvons pas y accéder :

- ta position et les chemins que tu as parcourus, y compris quand l'app enregistre en arrière-plan ;
- ta carte découverte, tes lieux découverts et leurs dates ;
- tes photos et leur position ;
- les photos de ta galerie que tu importes. Détour lit leur date et leur position sur le téléphone, sans les copier ni les envoyer ;
- tes voyages, tes zones privées et tes réglages ;
- les lieux que tu crées, tant que tu ne les partages pas.

Si tu supprimes l'app, ces données sont effacées avec elle.

## Ce qui part vers nos serveurs, et pourquoi

Tu peux utiliser Détour sans compte. Rien de personnel ne part alors vers nos serveurs. Pour connaître les lieux de ta carte, l'app demande la liste des lieux d'une zone sans envoyer ta position.

Si tu crées un compte, ou si tu choisis de partager quelque chose, nous recevons :

| Donnée | Quand | Pourquoi |
| --- | --- | --- |
| Ton adresse e-mail | À la création du compte | Te connecter par un code envoyé par e-mail |
| Ton pseudo, tes amis, les invitations et les blocages | Dans l'onglet Cercle | Te permettre de retrouver tes amis |
| Les photos et commentaires que tu partages | Quand tu touches « Partager » | Les montrer à tes amis. Les données cachées de la photo, dont sa position, sont retirées avant l'envoi |
| Les mots doux | Quand tu en écris un | Les montrer sous le post |
| Les lieux que tu envoies à des amis (nom, position exacte, commentaire) | Quand tu les envoies | Les montrer aux amis choisis |
| Ta carte partagée (la liste des lieux découverts, sans dates ni chemins) | Quand tu la partages | La montrer à tes amis |
| Les balades et les voyages que tu publies (tracé, lieux, nom) | Quand tu les publies | Les montrer à tes amis. Pour un voyage, le trajet est coupé dans tes zones privées et raccourci au début et à la fin, sans heures |
| Les extraits audio de balade (ta voix) et leur texte | Quand tu les gardes | Les faire écouter à ceux qui suivent la balade |
| Les lieux que tu proposes à la communauté | Quand tu confirmes | Les vérifier, puis les publier sur les cartes de tous |
| Les sorties où tu dis « J'y vais » | Quand tu touches le bouton | Les montrer à tes amis |
| Tes signalements | Quand tu signales un contenu | Modérer l'app |

La base légale est le contrat (le service que tu demandes en créant un compte ou en partageant), et notre intérêt légitime pour la modération et la sécurité.

## Les services que nous utilisons

- **Supabase** (base de données, comptes et stockage des fichiers partagés), hébergé en [région].
- **Render** (notre API), hébergé à Francfort (Allemagne). Comme tout serveur, il voit l'adresse IP des requêtes.
- **Resend** (envoi des e-mails de connexion) reçoit ton adresse e-mail.
- **openrouteservice** (HeiGIT, Allemagne) calcule les itinéraires à pied. Ton téléphone l'appelle directement, sans passer par nos serveurs, avec le point de départ et d'arrivée, quand tu demandes l'itinéraire vers un lieu découvert ou quand tu dessines une balade.
- **FOSSGIS** (routing.openstreetmap.de, Allemagne) prend le relais quand openrouteservice ne répond pas, et reçoit les mêmes points.
- **OpenFreeMap** fournit le fond de carte. Ton téléphone télécharge les tuiles de la carte, ce qui lui donne ton adresse IP et la zone affichée.
- **Google Play** traite les paiements. Nous ne voyons jamais tes moyens de paiement.

Nous ne vendons pas tes données. Il n'y a ni publicité, ni outil de mesure d'audience, ni pisteur dans l'app.

[Si des services traitent des données hors de l'Union européenne : préciser les garanties, par exemple les clauses contractuelles types.]

## Combien de temps nous gardons tes données

- Ton compte et ce que tu as partagé restent tant que tu ne les supprimes pas.
- Tu peux supprimer un post, un mot doux, une balade, un extrait ou un lieu envoyé à tout moment.
- Si tu supprimes ton compte (Profil, Réglages, Compte), tout ce qui y est lié est effacé : profil, amis, posts, mots doux, balades, extraits audio et leurs fichiers, lieux envoyés, carte partagée, propositions et signalements. Un lieu proposé et déjà publié reste sur les cartes, sans lien avec toi.
- Les journaux techniques de nos hébergeurs sont gardés [durée].

## Tes droits

Tu peux accéder à tes données, les corriger, les supprimer, t'opposer à un traitement, en demander la limitation ou la portabilité. Écris-nous à [adresse e-mail de contact]. Tu peux aussi saisir l'autorité de protection des données de ton pays (en France, la CNIL ; en Finlande, le Tietosuojavaltuutetun toimisto).

## Permissions demandées par l'app

- **Position** : pour dévoiler la carte et vérifier qu'une photo est prise près d'un lieu. La position « toujours » sert à dévoiler la carte écran éteint. Tu peux la refuser.
- **Appareil photo** : pour valider un lieu.
- **Photos** : pour importer des photos de ta galerie, si tu le demandes.
- **Micro** : pour enregistrer un extrait de balade, si tu le demandes.
- **Notifications** : pour te rappeler un voyage resté ouvert. Elles ne contiennent jamais le nom du voyage.

## Enfants

Détour n'est pas destinée aux enfants de moins de [13 / 15] ans.

## Modifications

Nous te préviendrons dans l'app de tout changement important de cette politique.
