# Manuel d'utilisation

Ton site réunit deux signatures :

- **Candy Sombrelune** : poèmes, journal et photos
- **Caramello** : chansons

Le dépôt GitHub du site : `https://github.com/Candymontana/sombrelune`

- Le site : `https://candymontana.github.io/sombrelune/`
- La page pour écrire : `https://candymontana.github.io/sombrelune/admin/`

---

## 1. Comment le site est mis en ligne

C'est déjà configuré. À chaque publication depuis la page pour écrire, GitHub reconstruit le site et le met en ligne tout seul.

- Suivre une mise en ligne : [onglet Actions](https://github.com/Candymontana/sombrelune/actions). Une coche verte veut dire que c'est en ligne.
- L'hébergement se règle dans **Settings**, puis **Pages** : la source doit rester **GitHub Actions**.

> **À savoir :** le dépôt est public. Tout le monde peut lire les fichiers, brouillons compris. Ne mets rien de secret dans un brouillon.

Si tu modifies le code sur ton PC, envoie tes changements ainsi :

```bash
cd ~/Documents/Claude/site-hobbies
git pull
git add .
git commit -m "Ce que j'ai changé"
git push
```

Une clé réservée à ce dépôt est installée sur ce PC (`~/.ssh/site_hobbies_ed25519`) : git ne demande pas de mot de passe. Ne partage jamais ce fichier. Pour la désactiver : **Settings** du dépôt, puis **Deploy keys**.

---

## 2. Se connecter à la page pour écrire

### Sur ton PC

1. Ouvre l'adresse de ton site suivie de `/admin/`.
2. Choisis **Se connecter avec un jeton d'accès**.
3. Clique sur le lien proposé vers les paramètres de GitHub. Le formulaire est déjà en partie rempli. Vérifie :
   - **Repository access** : *Only select repositories*, puis ton dépôt ;
   - **Permissions** : *Contents* en *Read and write* ;
   - **Expiration** : la durée qui te convient. À la fin, il faudra créer un nouveau jeton.
4. Copie le jeton et colle-le dans la page.

Un jeton est comme un mot de passe : ne le partage pas, ne le publie pas. Si tu l'as perdu ou montré par erreur, supprime-le dans les paramètres de GitHub et crées-en un autre.

### Sur ton iPhone

1. Sur le PC où tu as ouvert ta session, ouvre le menu de ton compte et choisis **Se connecter sur mobile**.
2. Scanne le code QR avec l'iPhone.

Tu peux aussi ouvrir `/admin/` dans Safari et coller ton jeton. Pour y revenir vite : bouton **Partager**, puis **Sur l'écran d'accueil**.

---

## 3. Publier

Le principe est toujours le même :

1. Choisis une rubrique à gauche.
2. Clique sur **Nouveau**.
3. Remplis les champs.
4. **Enregistre**.

Le site se met à jour tout seul, en général en quelques minutes. Si tu ne vois rien changer, recharge la page.

### Une chanson (Caramello)

| Champ | Ce que tu y mets |
|---|---|
| Titre | Le titre de la chanson |
| Paroles | Tes paroles. Les retours à la ligne sont conservés. |
| Liens pour écouter | Un lien par plateforme : un nom (YouTube, Spotify…) et l'adresse complète |
| À propos de cette chanson | Facultatif : l'histoire de la chanson |

Pour marquer une partie, écris son nom entre crochets, seul sur une ligne :

```
[Refrain]
```

Chaque lien devient un bouton au-dessus des paroles. Tu peux en ajouter plus tard, quand la chanson sort.

### Un poème

Écris le texte comme tu veux le voir : retours à la ligne, lignes vides et espaces en début de ligne sont conservés.

### Des photos

1. Donne un titre à la série. Une seule photo suffit.
2. Clique sur **Ajouter Photo**, puis **Parcourir**. Choisis l'image et confirme avec **Importer**.
3. Écris une **description**. Elle sert de légende et elle est lue aux personnes aveugles.
4. Recommence pour les autres photos. La première sert de couverture.

Sur le site, un clic sur une photo l'ouvre en plein écran. Les flèches du clavier passent d'une photo à l'autre.

Les photos de l'iPhone sont allégées et converties avant l'envoi. Tu gardes les originaux dans ta photothèque.

### Une page de journal

Le champ **Texte** a une barre d'outils : gras, italique, titres, liens, citations, images.

### Des titres composés

Dans les titres, les petits mots (le, de, une, the, of…) s'affichent en caractères droits et les autres en italique. C'est automatique.

Pour **barrer** un mot du titre en rouge, entoure-le de `~` :

```
Le silence ~ne~ parle pas
```

### Les champs communs

- **Date** : elle décide de l'ordre d'affichage. Tu peux la changer.
- **Langue du texte** : la langue dans laquelle tu écris. Elle aide les navigateurs et les lecteurs d'écran.
- **Brouillon** : activé, la page n'apparaît pas sur le site. Désactive-le pour publier.

---

## 4. Modifier ou supprimer

- **Modifier** : ouvre l'entrée, change ce que tu veux, enregistre.
- **Supprimer** : dans la liste, coche l'entrée, puis clique sur **Supprimer**.

Commence par supprimer les entrées dont le titre commence par « Exemple ».

GitHub garde l'historique de chaque version. Une erreur se rattrape, mais un texte supprimé reste aussi visible dans l'historique du dépôt public.

---

## 5. Le ciel

Le ciel suit l'heure de la personne qui visite le site :

| Heure | Ciel |
|---|---|
| 21 h 30 à 5 h | Nuit noire étoilée |
| vers 6 h 45 | Aube sombre |
| 9 h à 16 h | Gris violet, avec une éclipse |
| vers 18 h 15 | Couchant rouge sombre, avec une éclipse |
| vers 19 h 45 | Crépuscule violet |

La nuit, la lune affiche sa vraie phase du jour. Des pétales tombent, un train passe, et une étoile filante traverse parfois le ciel. Les corbeaux posés sur le fil s'envolent quand la souris s'approche, puis reviennent.

Le décor s'assombrit quand on descend dans la page, pour que les textes restent lisibles sans fond derrière eux. Il réapparaît tout en bas. En bas de chaque page, un curseur change l'heure du ciel et un bouton arrête les nuages.

---

## 6. Voir le site sur ton PC avant de publier

```bash
cd ~/Documents/Claude/site-hobbies
npm install      # la première fois seulement
npm run dev
```

Ouvre `http://localhost:4321/`. Pour arrêter : `Ctrl + C`.

Avant de modifier le code sur ton PC, récupère toujours ce que tu as publié en ligne :

```bash
git pull
```

### Où changer quoi

| Pour changer… | Fichier |
|---|---|
| Les noms et les textes des menus (français et anglais) | `src/lib/site.js` |
| Les petits mots des titres | `src/lib/site.js`, la liste `PETITS` |
| La phrase d'accueil | `src/pages/[...lang]/index.astro` |
| Les couleurs, les polices et les tailles de texte | `src/styles/site.css`, tout en haut |
| Les couleurs et les heures du ciel, les roses | `src/scripts/ciel.js`, tout en haut |
| Les champs de la page pour écrire | `src/pages/admin/config.yml.js` et `src/content.config.ts` (les deux ensemble) |

### Garder le site en sécurité

- Le site n'accepte que ses propres scripts et styles. Pour intégrer un lecteur ou un outil extérieur, il faut d'abord l'autoriser dans `astro.config.mjs`.
- Les liens d'une chanson doivent commencer par `https://`. Sinon, la mise en ligne échoue et le site garde sa version précédente.
- Active la double authentification sur ton compte GitHub : il donne accès à tout le site.

---

## 7. En cas de problème

**Ma publication n'apparaît pas.** Vérifie que **Brouillon** est désactivé, puis regarde l'onglet **Actions** du dépôt. Une croix rouge veut dire que la mise en ligne a échoué : le site garde alors sa version précédente. Ouvre la ligne en erreur pour lire le message.

**La page pour écrire refuse mon jeton.** Il a peut-être expiré. Crées-en un nouveau (partie 2).

**Le site s'affiche sans couleurs ni ciel.** Dans **Settings**, puis **Pages**, vérifie que la source est bien **GitHub Actions**.

**La page pour écrire affiche des mots comme `arrow_back` à la place des icônes.** Les icônes se chargent depuis Internet : avec une connexion lente, attends un peu ou recharge la page. Les boutons marchent quand même.

**La page pour écrire s'affiche en anglais.** La traduction se charge elle aussi depuis Internet. Recharge la page.
