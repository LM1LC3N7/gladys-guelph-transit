# Passages de bus Guelph

Les **prochains passages des bus de Guelph** en temps réel et l’**état
de la 99 Mainline** près de chez vous, dans Gladys.

Intégration non officielle : elle n’est ni affiliée à la Ville de Guelph, ni
approuvée ou soutenue par elle. Les noms et logos de Guelph Transit et de la Ville
sont réservés par la Ville de Guelph, et la licence ne les accorde pas. L’intégration ne porte aucun logo de Guelph Transit ni de
la Ville : la Licence du gouvernement ouvert de la Ville de Guelph n’en couvre
ni les noms, ni les armoiries, ni les logos, ni les symboles officiels, ni les
marques.

« Contains information licensed under the Open Government Licence – City of
Guelph » (contient des informations sous la Licence du gouvernement ouvert de
la Ville de Guelph, [licence](https://explore.guelph.ca/pages/open-data-license)).

Elle a été lue contre les flux Guelph Transit réels, mais jamais testée dans
une vraie maison avec Gladys : dites-nous sur le forum Gladys comment elle se
comporte chez vous.

## Démarrer en 3 étapes

Aucune connaissance technique, aucun compte : **rien à créer, aucune clé**.

1. **Vérifiez l’adresse de votre maison dans Gladys** : _Paramètres →
   Maisons_. La maison doit avoir une position sur la carte. L’intégration
   s’en sert pour trouver les arrêts près de chez vous. La position reste dans
   votre Gladys.
2. **Installez l’intégration** depuis le catalogue des intégrations et
   acceptez l’accès à la position de la maison. Ouvrez sa page de
   configuration et cliquez sur **Enregistrer**, sans rien remplir.
3. Ouvrez l’onglet **Découverte** de l’intégration. Les 3 arrêts les plus
   proches de chez vous y sont proposés, avec leur nom et la direction de leurs
   lignes, ex. « Guelph – Gordon at Kortright southbound (99 →
   Mainline Southbound) », ainsi que l’appareil **Guelph –
   Mainline**. Cliquez sur **Ajouter** pour chacun de ceux que vous voulez.

C’est tout. Vous avez les **prochains passages** à chaque arrêt et l’état de
la 99 Mainline.

Le message en haut de la page de configuration dit quoi faire ensuite. Par
exemple : « Prêt : 3 arrêts et les lignes à ajouter. Ouvrez l’onglet
« Découverte »… ».

Les noms des appareils commencent par **Guelph –** : faciles à
retrouver dans la liste des appareils de Gladys. Vous pouvez les renommer
librement dans Gladys.

### Afficher les passages sur le tableau de bord

1. Ouvrez le tableau de bord, puis cliquez sur **Modifier**.
2. Ajoutez un widget et choisissez **Passages bus Guelph**.
3. Choisissez l’arrêt, puis enregistrez.

Le widget **Mainline Guelph** s’ajoute de la même façon.

Les passages suivis en temps réel sont en vert. Les horaires prévus portent un
**~** et sont en gris : « ~12 min » veut dire « prévu dans 12 minutes ». Quand il
manque quelque chose à la liste, la carte le dit sous les passages.

## D’où viennent les passages

- **Bus** : les prévisions en temps réel de Guelph Transit (GTFS-Realtime,
  ouvert, sans clé, publié par la Ville de Guelph), lues toutes les 30
  secondes par défaut pour tous vos arrêts à la fois, jamais plus souvent que
  toutes les 27 secondes. Guelph Transit les reconstruit toutes les 5 à 10
  secondes.
- **Numéros de ligne** : Guelph Transit donne à ses lignes de nouveaux
  numéros internes à chaque changement de service (quelques fois par an).
  L’intégration lit le fichier des horaires de Guelph Transit (0,8 Mo, tenu
  par la Ville sur Google Drive) pour les connaître : une fois par jour au
  plus. Un flux qui nomme une ligne inconnue la fait vérifier plus tôt, une
  heure après le dernier essai au plus ; une ligne que le fichier ne liste
  pas non plus (un nolisé, un trajet spécial) ne la fait plus relire avant
  la vérification du lendemain. La table est gardée dans le stockage de
  l’intégration : un redémarrage ne la télécharge pas de nouveau tant que ce
  stockage se lit et s’écrit (sinon, pas avant 10 minutes de marche). Lors
  d’un changement de service, la table précédente est gardée aussi : les
  anciens numéros se lisent encore jusqu’à la version suivante.
- **Bus pas encore annoncés** : Guelph Transit n’annonce un bus que 15 à 30 minutes avant
  son départ du premier arrêt. Les autres viennent des **horaires** de l’arrêt (en
  gris, avec un **~**). Un bus n’apparaît qu’une fois : dès qu’il est suivi, sa
  prévision remplace l’heure prévue. Un bus en retard à son premier arrêt quitte
  la liste 30 secondes après son heure prévue, et revient quand Guelph Transit le suit. Une
  course annulée, un bus déjà passé en avance et un bus qui finit sa course à
  votre arrêt ne sont pas affichés.
- **Les horaires, les directions et les descriptions des arrêts** viennent de
  Transitous, un service communautaire gratuit. Chacun de vos arrêts l’interroge
  une fois par demi-heure (48 requêtes par jour) ; un arrêt filtré sur une ligne
  dans un grand terminus, jusqu’à trois fois de plus, pour trouver une ligne rare.
  Les arrêts suggérés et ceux que vous cherchez le sont environ une fois par jour.
  Un redémarrage de l’intégration le réinterroge.
- **Si les horaires ne répondent pas**, ou ne couvrent pas ce jour, les bus suivis
  restent affichés, avec « (liste incomplète) » dans le résumé. Si aucun bus suivi
  n’arrive non plus, l’arrêt dit que les passages sont inconnus, jamais « aucun
  passage » à tort. Les horaires sont redemandés quelques minutes plus tard, puis de
  moins en moins souvent tant que la panne dure (toutes les 6 heures au plus long). Un arrêt
  refusé alors que les autres ont leur réponse est redemandé après 5 minutes, puis 10,
  20 et 30.
- **État de la Mainline** : les alertes de service de Guelph Transit, lues
  toutes les 2 minutes.

L’intégration envoie une seule requête à la fois au serveur de Guelph Transit
(les conditions de la Ville le demandent). Quand un serveur répond par une
erreur, est surchargé (HTTP 429, 5xx) ou ne répond pas, l’intégration le laisse
tranquille une minute, puis 2, 4… jusqu’à 6 heures, ou plus si le serveur le
demande (`Retry-After`, plafonné à 6 heures). Cette pause survit à un
redémarrage de l’intégration. Une lecture ratée ne change rien aux appareils ;
après environ 3 minutes (3 lectures ratées de suite au moins), ils affichent 999
et une ligne vide (arrêts), `Inconnu` (Mainline) et « Pas de données pour
l’instant » dans le résumé, et la ligne d’état de l’intégration dit quand a lieu
le prochain essai, jusqu’à la prochaine bonne lecture. Une ligne perturbée ou
rétablie entre-temps lance ses scènes à cette lecture. Au-delà de 5 minutes, le
déclencheur de passage n’annonce pas en retard les seuils franchis entre-temps.
Les widgets et les actions de scène le disent aussi. Un flux temps réel qui ne
bouge plus (plus vieux que 10 minutes, ou non daté) compte comme une lecture
ratée : ses prévisions ne sont jamais affichées. De même pour un arrêt avec un
filtre de lignes dont tous les bus nomment des lignes que l’intégration ne
connaît pas encore (juste après un changement de service) : inconnu, pas « aucun
passage ».

## Surveiller d’autres arrêts (travail, école…)

Pour un arrêt loin de chez vous :

1. En bas de la page de configuration, cliquez sur **Chercher un arrêt**.
   Tapez une rue, une station ou le numéro de l’arrêt, ex. « Gordon at
   Kortright » ou « Guelph Central Station ».
2. La réponse liste les arrêts avec leur numéro et la direction de leurs
   lignes, ex. `103 — Gordon at Kortright southbound (99 → Mainline
Southbound)`.
3. Copiez le numéro (`103`) dans **Arrêts**, enregistrez, puis ajoutez
   l’arrêt dans l’onglet **Découverte**.

Le numéro est celui écrit sur le panneau de l’arrêt Guelph Transit (103,
5889…). Chaque quai de Guelph Central Station et du University Centre a
son propre numéro.

### Aller plus loin

Le champ **Arrêts** accepte plusieurs numéros séparés par des virgules, un
filtre de lignes après `@` et un nom après `:`.

| Saisie                 | Signification                           |
| ---------------------- | --------------------------------------- |
| `103`                  | toutes les lignes qui passent au 103    |
| `103@99`               | la ligne 99 (Mainline) seulement        |
| `103@99\|7`            | les lignes 99 et 7                      |
| `103@1:Bus du travail` | la ligne 1, affichée « Bus du travail » |
| `103@58U`              | la ligne 58 U (écrite sans espace)      |

Les lignes s’écrivent comme sur les panneaux : `1`, `99`, `50U`, `EdiCol`.

## Ce que contient chaque appareil

**Arrêt :**

- **Prochain passage**, **Passage 2**… : les minutes d’attente, pour un bus suivi
  ou, à défaut, prévu. 999 veut dire aucun passage dans les 16 prochaines heures,
  ni en direct ni à l’horaire, ou pas de données pour l’instant (le résumé dit
  lequel des deux).
- **Ligne du prochain passage**… : la ligne (« 1 », « 99 »).
- **Prochains passages** : un résumé, ex. `99 3 min · 7 ~25 min` (« ~ » : prévu,
  non suivi).

**Mainline :** pour la 99 Mainline, un **état** (`Normal`, `Perturbé`,
`Avis` ou `Inconnu`) et le **message** de l’alerte Guelph Transit. Pas de
service, service réduit ou gros retards sont une perturbation ; un détour ou
toute autre annonce est un avis. Guelph Transit publie ses détours et ses
arrêts fermés par ligne et par arrêt (« Stop closure on 99 Mainline
Northbound ») : ils s’affichent comme un avis sur la ligne. `Inconnu` : le
flux d’alertes a plus de 10 minutes, n’a pas été lu depuis un moment, ou
nomme une ligne que l’intégration ne connaît pas encore (juste après un
changement de service) : elle n’est alors jamais affichée `Normal`.

## Scènes

**Déclencheurs :**

- **Passage imminent** : un bus **suivi en direct** descend sous 1, 2, 3, 5, 10 ou
  15 minutes. Exemple : « quand le 99 est à 5 minutes, allumer l’entrée ». Vos
  scènes existantes continuent de fonctionner, sans rien changer.
- **Passage imminent (au choix)** : le même, avec un choix de plus, **Passages
  pris en compte**. « Suivis en direct seulement », le réglage de départ, est le
  déclencheur ci-dessus. « Aussi les passages prévus, non suivis » compte aussi les
  heures marquées **~** : la scène peut alors partir pour un bus qui passera bien
  plus tard, ou déjà passé en avance.
- Pour les deux :
  - À chaque passage, un bus ne lance qu’une fois la scène pour un même nombre de
    minutes, même si son heure oscille, ou s’il est d’abord prévu puis suivi (redémarrer
    l’intégration l’oublie). Si Gladys refuse l’événement, il est renvoyé une seule
    fois, à la lecture suivante, s’il est encore vrai.
  - Un bus déjà sous ce nombre de minutes quand il arrive dans la liste ne lance
    pas la scène, ni un bus déjà parti.
  - Quand Guelph Transit cesse de suivre un bus en approche, son heure prévue compte de
    nouveau pour « Aussi les passages prévus, non suivis », si le bus en était à
    2 minutes au plus.
  - **Ligne** : écrivez-la exactement comme sur le tableau, majuscules comprises
    (`99`, `50U`). « 50u » ne lance jamais la scène.
  - La scène reçoit l’arrêt, la ligne, les minutes, **Suivi en direct** (oui/non) et
    **Suivi ou prévu** (en toutes lettres).
- **État d’une ligne modifié** : la ligne est perturbée, revient à la
  normale ou reçoit un avis. Exemple : « si la Mainline est perturbée,
  m’envoyer un message ».

**Actions :**

- **Lire les prochains passages** : ex. un message chaque matin « Votre 99
  passe dans {{minutes}} minutes ({{timing}}) ». Elle donne le premier passage même
  quand il est seulement prévu : **Suivi en direct** et **Suivi ou prévu** le disent,
  **Suivant suivi en direct** le dit pour le suivant. L’action échoue, plutôt que de
  répondre « 0 passage », quand la ligne demandée peut manquer à la liste.
- **Lire l’état d’une ligne** : renvoie l’état, le message de Guelph Transit
  et `normal` (vrai ou faux).

## Dépannage

| Message ou symptôme                                                          | Que faire                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| « indiquez l’adresse de votre maison »                                       | _Paramètres → Maisons_ : placez la maison sur la carte, puis enregistrez de nouveau la configuration.                                                                                                                  |
| « Gladys n’a pas partagé la position de votre maison »                       | Réinstallez l’intégration en acceptant l’accès à la position, ou tapez des numéros d’arrêt.                                                                                                                            |
| Rien dans l’onglet Découverte                                                | Lisez le message de la page de configuration : il dit ce qui manque.                                                                                                                                                   |
| « L’arrêt … n’est pas dans la liste des arrêts Guelph »                      | Vérifiez le numéro sur le panneau. Un tout nouvel arrêt arrive avec la version suivante de l’intégration.                                                                                                              |
| « Guelph a mal répondu ces derniers temps : prochain essai… »                | Rien à faire : l’intégration réessaie seule à ce moment ; les appareils affichent 999 / `Inconnu`.                                                                                                                     |
| Un arrêt reste à 999                                                         | Aucun passage dans les 16 prochaines heures, ou un filtre qui ne garde aucune ligne.                                                                                                                                   |
| Un passage sans son numéro de ligne                                          | Juste après un changement de service Guelph Transit : les numéros reviennent dans l’heure.                                                                                                                             |
| « (liste incomplète) », « Le service d’horaires (Transitous) ne répond pas » | Rien à faire : les bus suivis restent affichés. Les horaires sont redemandés, de moins en moins souvent tant que la panne dure (toutes les 6 heures au plus long).                                                     |
| « … n’est plus mis à jour depuis … min »                                     | Le flux de Guelph Transit s’est arrêté : rien à faire, les appareils reviennent avec lui.                                                                                                                              |
| « Le flux de données ouvertes de Guelph a disparu », « … refuse le flux »    | La Ville a déplacé, retiré ou restreint son flux : suivez les mises à jour de cette intégration.                                                                                                                       |
| « … passages des lignes choisies inconnus »                                  | Juste après un changement de service, sur un arrêt filtré par ligne : les numéros reviennent dans l’heure.                                                                                                             |
| La scène « Passage imminent » ne part pas                                    | Le bus n’était pas suivi en direct (**~**) : prenez « Passage imminent (au choix) » et choisissez « Aussi les passages prévus, non suivis ». Ou la **Ligne** n’est pas écrite comme sur le tableau (`50U`, pas `50u`). |

## Vie privée, données et licences

- La position de la maison sert seulement à chercher les arrêts proches, dans
  la liste des arrêts livrée avec l’intégration : elle n’est envoyée nulle
  part.
- **« Contains information licensed under the Open Government Licence – City
  of Guelph »** ([licence, version 2.0](https://explore.guelph.ca/pages/open-data-license) ;
  les [conditions d’utilisation](https://explore.guelph.ca/pages/terms-of-use)
  du site de données ouvertes de la Ville l’appliquent aux données de
  transport) : la liste des arrêts (tirée du GTFS statique de Guelph Transit,
  mise à jour à chaque version), la table des lignes du jour, le temps réel et
  les alertes. Les informations sont fournies « telles quelles », sans
  garantie de la Ville de Guelph. La mention est aussi affichée à la fin de la
  ligne d’état de l’intégration.
- Les noms et logos de Guelph Transit et de la Ville sont réservés par la Ville de Guelph, la licence ne les accorde pas ; cette
  intégration est non officielle, ni affiliée à la Ville, ni approuvée ou
  soutenue par elle, et ne porte aucun de ses logos.
- Horaires, directions et descriptions des arrêts : [Transitous](https://transitous.org/sources/),
  un service communautaire gratuit, à partir des données Guelph Transit.
- Code de l’intégration : licence Apache 2.0.
