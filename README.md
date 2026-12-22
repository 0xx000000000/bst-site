# bst-site

Vitrine de vêtements d'occasion, hébergée gratuitement par GitHub Pages. Ni prix ni paiement sur le site : tout se discute sur Discord.

| | Adresse | Qui |
|---|---|---|
| Vitrine | https://0xx000000000.github.io/bst-site/ | Tout le monde |
| Admin | https://0xx000000000.github.io/bst-site/admin.html | Toi, avec ton jeton GitHub |

## 1. Activer le site (une seule fois)

1. **Rendre le dépôt public.** Avec un compte GitHub gratuit, Pages ne marche que sur un dépôt public.
   Dépôt → **Settings** → **General** → tout en bas, **Danger Zone** → **Change visibility** → **Public**.
2. **Activer Pages.** **Settings** → **Pages** → *Source* : **Deploy from a branch** → *Branch* : **main**, dossier **/ (root)** → **Save**.
3. Attendre une ou deux minutes, puis ouvrir l'adresse de la vitrine.

## 2. Créer ton jeton d'accès (une seule fois)

Le jeton est ton mot de passe pour la page admin.

1. Ouvrir https://github.com/settings/personal-access-tokens/new
2. *Token name* : `bst-site admin`. *Expiration* : à ton choix. Une fois expiré, il suffit d'en refaire un.
3. *Repository access* : **Only select repositories** → **bst-site**.
4. *Permissions* → *Repository permissions* → **Contents** : **Read and write**. Rien d'autre.
5. **Generate token**, copier le jeton (`github_pat_…`) et le garder dans un gestionnaire de mots de passe.

Ouvrir ensuite la page admin, coller le jeton, **Sign in**. Le navigateur s'en souvient jusqu'à **Sign out**.

Ne donne ce jeton à personne et ne le mets jamais dans un fichier du dépôt. En cas de fuite, supprime-le sur https://github.com/settings/personal-access-tokens.

## 3. Régler la boutique

En bas de la page admin, **Shop settings** :

- **Shop name** : le nom affiché en haut du site.
- **Discord link** : une invitation vers ton serveur (`https://discord.gg/…`, réglée pour ne jamais expirer) ou ton profil (`https://discord.com/users/` suivi de ton identifiant numérique). Il est visible par tous. Sans lien, le bouton « Message me on Discord » n'apparaît pas.

## 4. Gérer les articles

| Action | Dans l'admin | Ce que voit le visiteur |
|---|---|---|
| Ajouter | **New item**, remplir, **Publish** | L'article apparaît en premier |
| Modifier | **Edit**, puis **Publish** | La fiche est mise à jour |
| Vendu | **Mark as sold** | L'article passe en fin de liste, grisé, avec la mention « Sold » |
| Remettre en vente | **Mark as available** | L'article redevient normal |
| Supprimer | **Delete** | L'article et ses photos disparaissent |

- **Photos** : autant que tu veux, plusieurs à la fois, depuis le téléphone ou l'ordinateur. Le visiteur clique sur une photo pour l'ouvrir en plein écran. **Make cover** choisit celle de la grille. Elles sont réduites à 1600 px et leurs métadonnées (dont la position GPS) sont effacées avant l'envoi.
- **Size** : écris toujours une même taille de la même façon (`M`, `W32`, `EU 42`), car chaque écriture différente crée un filtre.
- **Condition** : obligatoire, à choisir dans la liste.
- **Maker** : facultatif. Sert de filtre sur la vitrine : garde toujours la même orthographe, les noms déjà utilisés sont proposés.
- **Batch or version** : facultatif, affiché sur la fiche seulement.
- **Measurements** : en cm, vêtement à plat. Les champs dépendent du type. Un champ vide n'est pas affiché.
- **Filtres** : seuls les types, créateurs et tailles présents dans la liste sont proposés. L'adresse garde le filtre, donc `…/?type=Pants&size=W32` se partage.

Un changement met une ou deux minutes à apparaître sur la vitrine.

## 5. En cas de problème

- **« GitHub rejected the token »** : jeton faux ou expiré, en créer un nouveau (étape 2).
- **« The token cannot do this »** : il manque la permission *Contents: Read and write* sur ce dépôt.
- **Photo refusée** : le navigateur ne lit pas ce format, souvent du HEIC d'iPhone ouvert sur PC. Convertir en JPEG, ou publier depuis l'iPhone.
- **Le site ne change pas** : voir l'onglet **Actions** du dépôt, le déploiement est peut-être en cours ou en erreur.
- **Erreur de manipulation** : chaque action est un commit, donc l'historique du dépôt permet de revenir en arrière. En contrepartie, une photo supprimée reste visible dans cet historique.

## Limites

GitHub Pages est prévu pour un site d'environ 1 Go et 100 Go de trafic par mois, soit plusieurs milliers de photos.

## Fichiers

- `items.json` et `photos/` : le contenu, géré par l'admin.
- `index.*` : la grille. `item.*` : la fiche. `admin.*` et `github.js` : l'admin.
- `shop.js` : les listes des types, mesures et états, à modifier ici.
- `node test.mjs` : vérifie les filtres et la publication.
