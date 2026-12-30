# Hénaff Poker Day

Classement de tous les temps du tournoi. Page statique, sans dépendance, servie sous `/poker/`.

## Ajouter une édition

Tout se passe dans [`resultats.json`](resultats.json) : ajouter une ligne à `editions`, les joueurs du 1er au dernier.

```json
{ "annee": 2027, "classement": ["Premier", "Deuxième", "Troisième"] }
```

- `null` pour une place dont le joueur est inconnu.
- Toujours écrire un joueur de la même façon. S'il a deux noms, les relier dans `alias` : `"alias": { "Ancien nom": "Nom affiché" }`.
- `bareme` : points de la 1re à la 9e place. Au-delà, 0 point.

Classement, évolutions, records et fiches joueurs sont recalculés tout seuls (`stats.js`). Le build refuse un
fichier mal rempli (année en double, joueur classé deux fois…) : le site en ligne reste alors inchangé.

`og.png` est l'image d'aperçu des liens partagés (1200 × 630).
Sur téléphone, le tableau montre les 6 dernières éditions ; la fiche d'un joueur les montre toutes.
