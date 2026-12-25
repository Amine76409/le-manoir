# Le Manoir

Un jeu du pendu sans pendu, en 3D, dans le navigateur.
Tu es au bout d'un couloir éclairé par six bougies. Chaque erreur en éteint une, et la créature du fond en profite pour avancer.

![L'accueil](captures/accueil.jpg)
![Plus qu'une bougie](captures/derniere-bougie.jpg)
![Le jour se lève](captures/victoire.jpg)

## Lancer le jeu

Il faut Go 1.22 ou plus récent. Pas besoin d'Internet.

```
go run .
```

Sous Windows, on peut aussi double-cliquer sur `lancer.bat`.

Le navigateur s'ouvre tout seul sur http://127.0.0.1:1313. Pour arrêter : `Ctrl + C`.

| Option | Effet |
|---|---|
| `-port 9000` | choisir le port (s'il est pris, le jeu essaie les suivants) |
| `-sans-navigateur` | ne pas ouvrir le navigateur |
| `-sauvegarde partie.json` | choisir le fichier de sauvegarde |

Pour avoir un seul fichier à lancer : `go build -o manoir.exe .`

## Les modes

- **L'ascension** : 7 pièces, de la cave au toit. Chaque pièce a ses couleurs, les mots s'allongent et les bougies éteintes le restent. Entre deux pièces, on choisit un objet.
- **Une nuit** : un seul mot, avec la catégorie et la difficulté de son choix.
- **Le mot du jour** : le même pour tout le monde, une seule chance.
- **Duel** : un ami écrit le mot en secret.

## Les règles

- On a 6 bougies (4 en cauchemar). Une mauvaise lettre en éteint une.
- Proposer un mot entier qui est faux en éteint 2.
- Lire l'indice en coûte une.
- En cauchemar, le vent souffle une bougie si on attend 25 secondes.

| Objet | Effet |
|---|---|
| Allumettes | rallume une bougie |
| Miroir | montre une lettre |
| Cercle de sel | la prochaine erreur ne compte pas |
| Corbeau | enlève 4 mauvaises lettres |
| Vieux journal | donne l'indice gratuitement |
| Cloche | montre toutes les voyelles du mot |

Le **mode calme** (dans les réglages) enlève le sursaut, les éclairs et les mouvements de caméra.

## Au clavier

| Touche | Effet |
|---|---|
| A à Z | jouer une lettre |
| Entrée | écrire le mot entier |
| 1 à 4 | utiliser un objet |
| Échap | pause |

## On ne peut pas tricher

Le mot secret reste dans le programme Go. Le navigateur reçoit seulement les lettres trouvées : même avec F12, on ne voit rien.
Le test `TestLeMotResteSecret` le vérifie.

Le site écoute seulement sur cet ordinateur (`127.0.0.1`) et refuse les demandes qui viennent d'un autre site.

## Les dossiers

```
main.go        démarre le serveur et ouvre le navigateur
jeu/           les règles : mots, partie, ascension, objets, trophées
stockage/      la sauvegarde dans donnees/manoir.json
serveur/       les adresses du site et la sécurité
web/js/scene/  le manoir en 3D
web/js/        l'interface et les sons
web/css/       le style
```

Les images des murs, des tableaux et de la créature sont peintes par le code (`textures.js`). Les sons aussi sont fabriqués par le code (`son.js`).

## Ajouter des mots

Dans `jeu/mots.txt`, une ligne par mot : `mot | son indice`.

## Tests

```
go test ./...
```

## Merci

Ce projet part du [pendu en ligne de commande](https://github.com/theosugier/pendu-cli) fait à Ynov par Théo Sugier et Amine Kouaidi.
La 3D utilise [Three.js](https://threejs.org) (licence MIT). Les polices sont Grenze Gotisch et Alegreya (licence OFL).
