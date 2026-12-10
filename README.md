# WebéDarts

Comptage de points de fléchettes pour tablette : 501, 301, Cricket, Tour de l'horloge et Killer, profils de joueurs, historique et statistiques.

Cette version fonctionne sur les vieux iPad (Safari iOS 9.3.5) : `index.html` est un seul fichier, en JavaScript ES5, sans dépendance. Les données sont enregistrées dans le navigateur de l'appareil (localStorage).

## Modifier

Le code source est dans `src/` (`app.js` et `template.html`). Pour régénérer `index.html` :

```
npm i @babel/core @babel/preset-env acorn
node src/build.js
```
