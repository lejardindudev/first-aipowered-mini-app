# Projet : Résumeur de texte

Mini-app d'une seule page : un textarea, un bouton, et un appel à
l'API Claude qui renvoie un résumé du texte collé.

## Stack

- Front : un seul fichier `index.html` (HTML + JS vanilla, pas de framework).
- Pas de backend, pas de base de données.
- Zéro dépendance, zéro backend
- Appel à https://api.mistral.ai/v1/chat/completions
- Modèle : mistral-small-latest (gratuit)
- Clé API : dans config.js, exclu du git

## Contraintes

- Garder le code dans un seul fichier tant que ce n'est pas justifié.
