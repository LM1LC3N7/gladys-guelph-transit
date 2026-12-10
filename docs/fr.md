# Guelph Transit

Les **prochains passages des bus Guelph Transit** en temps réel et l’**état
de la 99 Mainline** près de chez vous, dans Gladys.

Intégration non officielle : elle n’est ni affiliée à la Ville de Guelph, ni
approuvée ou soutenue par elle. Guelph Transit et son logo sont des marques de
la Ville de Guelph. L’intégration ne porte aucun logo de Guelph Transit ni de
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
   lignes, ex. « Guelph Transit – Gordon at Kortright southbound (99 →
   Mainline Southbound) », ainsi que l’appareil **Guelph Transit –
   Mainline**. Cliquez sur **Ajouter** pour chacun de ceux que vous voulez.

C’est tout. Vous avez les **prochains passages** à chaque arrêt et l’état de
la 99 Mainline.

Le message en haut de la page de configuration dit quoi faire ensuite. Par
exemple : « Prêt : 3 arrêts et les lignes à ajouter. Ouvrez l’onglet
« Découverte »… ».

Les noms des appareils commencent par **Guelph Transit –** : faciles à
retrouver dans la liste des appareils de Gladys. Vous pouvez les renommer
librement dans Gladys.

### Afficher les passages sur le tableau de bord

1. Ouvrez le tableau de bord, puis cliquez sur **Modifier**.
2. Ajoutez un widget et choisissez **Passages Guelph Transit**.
3. Choisissez l’arrêt, puis enregistrez.

Le widget **Mainline Guelph Transit** s’ajoute de la même façon.

Les passages suivis en temps réel sont en vert. Les horaires prévus portent un
**~** et sont en gris : « ~12 min » veut dire « prévu dans 12 minutes ».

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
- **Directions et descriptions des arrêts** : Transitous, un service
  communautaire gratuit, interrogé environ une fois par jour et par arrêt
  (un redémarrage de l’intégration l’interroge de nouveau).
- **État de la Mainline** : les alertes de service de Guelph Transit, lues
  toutes les 2 minutes.

L’intégration envoie une seule requête à la fois au serveur de Guelph
Transit (les conditions de la Ville le demandent). Quand un serveur répond
par une erreur, est surchargé (HTTP 429, 5xx) ou ne répond pas, l’intégration
le laisse tranquille une minute, puis 2, 4… jusqu’à 6 heures, ou plus si le
serveur le demande (`Retry-After`, plafonné à 6 heures). Cette pause survit à
un redémarrage de l’intégration. Une lecture ratée ne change rien aux
appareils ; après 3 lectures ratées de suite (ou 5 minutes), ils affichent
999 et une ligne vide (arrêts), `Inconnu` (Mainline) et « Pas de données pour
l’instant » dans le résumé, et la ligne d’état de l’intégration dit quand a
lieu le prochain essai, jusqu’à la prochaine bonne lecture. Les widgets et
les actions de scène le disent aussi. Un flux temps réel qui ne bouge plus
(plus vieux que 10 minutes, ou non daté) compte comme une lecture ratée : ses
prévisions ne sont jamais affichées. De même pour un arrêt avec un filtre de
lignes dont tous les bus nomment des lignes que l’intégration ne connaît pas
encore (juste après un changement de service) : inconnu, pas « aucun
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

- **Prochain passage**, **Passage 2**… : les minutes d’attente. 999 veut dire
  qu’aucun passage n’arrive, ou pas de données pour le moment (le résumé le
  dit alors).
- **Ligne du prochain passage**… : la ligne (« 1 », « 99 »).
- **Prochains passages** : un résumé, ex. `99 3 min · 7 11 min`.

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

- **Passage imminent** : un passage arrive à moins de 1, 2, 3, 5, 10 ou 15
  minutes. Exemple : « quand le 99 est à 5 minutes, allumer la lumière de
  l’entrée ».
- **État d’une ligne modifié** : la ligne est perturbée, revient à la
  normale ou reçoit un avis. Exemple : « si la Mainline est perturbée,
  m’envoyer un message ».

**Actions :**

- **Lire les prochains passages** : ex. un message chaque matin « Votre 99
  passe dans {{minutes}} minutes ».
- **Lire l’état d’une ligne** : renvoie l’état, le message de Guelph Transit
  et `normal` (vrai ou faux).

## Dépannage

| Message ou symptôme                                                   | Que faire                                                                                                   |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| « indiquez l’adresse de votre maison »                                | _Paramètres → Maisons_ : placez la maison sur la carte, puis enregistrez de nouveau la configuration.       |
| « Gladys n’a pas partagé la position de votre maison »                | Réinstallez l’intégration en acceptant l’accès à la position, ou tapez des numéros d’arrêt.                 |
| Rien dans l’onglet Découverte                                         | Lisez le message de la page de configuration : il dit ce qui manque.                                        |
| « L’arrêt … n’est pas dans la liste des arrêts Guelph Transit »       | Vérifiez le numéro sur le panneau. Un tout nouvel arrêt arrive avec la version suivante de l’intégration.   |
| « Guelph Transit a mal répondu ces derniers temps : prochain essai… » | Rien à faire : l’intégration réessaie seule à ce moment ; les appareils affichent 999 / `Inconnu`.          |
| Un arrêt reste à 999                                                  | Aucun passage à venir (la nuit, le dimanche pour certaines lignes), ou un filtre qui ne garde aucune ligne. |
| Un passage sans son numéro de ligne                                   | Juste après un changement de service Guelph Transit : les numéros reviennent dans l’heure.                  |
| « Le flux temps réel Guelph Transit est figé depuis … »               | Le serveur sert un vieux fichier : rien à faire, le tableau revient quand il bouge de nouveau.              |
| « Numéros de ligne Guelph Transit pas encore connus »                 | Juste après un changement de service, sur un arrêt filtré : retour dans l’heure.                            |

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
- Guelph Transit et son logo sont des marques de la Ville de Guelph ; cette
  intégration est non officielle, ni affiliée à la Ville, ni approuvée ou
  soutenue par elle, et ne porte aucun de ses logos.
- Directions et descriptions des arrêts : [Transitous](https://transitous.org/sources/),
  un service communautaire gratuit, à partir des données Guelph Transit.
- Code de l’intégration : licence Apache 2.0.
