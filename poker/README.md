# Hénaff Poker Day Classement

Classement de tous les temps du tournoi. Page statique, sans dépendance, servie sous `/poker/`.

## Ajouter une édition

Tout se passe dans [`resultats.json`](resultats.json) : ajouter un bloc à `editions`.

```json
{
  "annee": 2027,
  "payes": 5,
  "classement": ["Premier", "Deuxième", "Troisième"],
  "feuille": { "Premier": [0, 1], "Deuxième": [2, 1], "Autre joueur": [1, 0] }
}
```

- `payes` : nombre de places payées.
- `classement` : du 1er au dernier classé ; `null` pour une place dont le joueur est inconnu.
- `feuille` : tous les inscrits, avec `[recaves, add-on]`. La cave est comptée d'office. Facultatif si la feuille est perdue.
  Une ligne illisible s'écrit `"?"` : elle compte dans les totaux, sans joueur.
- `participants` : si la feuille est perdue, liste des joueurs dont on sait seulement qu'ils ont joué (sans les classés). Compte une participation, aucune mise.
- Toujours écrire un joueur de la même façon. S'il a deux noms, les relier dans `alias` : `"alias": { "Autre nom": "Nom affiché" }`.
- `bareme` : points de la 1re à la 8e place. Au-delà, 0 point.

Classement, records et fiches joueurs sont recalculés tout seuls (`stats.js`). Le build refuse un
fichier mal rempli (année en double, joueur classé deux fois…) : le site en ligne reste alors inchangé.

`og.png` est l'image d'aperçu des liens partagés (1200 × 630).
Sur téléphone, le tableau montre les 6 dernières éditions ; la fiche d'un joueur les montre toutes.
`logo.svg` : lettrage officiel, vectorisé depuis l'affiche. Pages : `#classement`, `#statistiques`, `#editions`.
