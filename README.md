# Résumeur de texte

Mini-app d'une seule page pour résumer un texte via l'API Mistral, avec traduction et copie du résultat.

## Fonctionnalités

- Résumé de texte via l'API Mistral (`mistral-small-latest`)
- Traduction FR ↔ EN via l'API gratuite MyMemory
- Copie du résultat dans le presse-papiers
- Interface bilingue (FR / EN)

## Structure

```
index.html   # App complète (HTML + CSS)
app.js       # Logique JS (i18n, résumé, traduction, copie)
config.js    # Clé API Mistral — non versionné (voir .gitignore)
```

## Démarrage

1. Créer `config.js` à la racine :

```js
const API_KEY = 'votre-clé-mistral';
```

2. Ouvrir `index.html` dans un navigateur (ou servir via un serveur local).

> La clé Mistral est gratuite sur [console.mistral.ai](https://console.mistral.ai).
