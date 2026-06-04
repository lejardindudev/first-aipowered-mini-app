# Design — Résumeur de texte

Date : 2026-06-04

## Périmètre

Mini-app d'une seule page permettant de résumer, traduire et copier un texte via une interface bilingue fr/en. Zéro backend, zéro dépendance, un seul fichier `index.html`.

---

## Architecture

Un seul fichier `index.html` contenant HTML, CSS (`<style>`) et JS vanilla (`<script>`).

Structure du JS :

- Constante `API_KEY` en haut du fichier (clé Claude)
- Objet `i18n` avec les labels fr et en
- `summarize()` — appel fetch vers `api.anthropic.com/v1/messages`
- `translate()` — appel fetch vers `api.mymemory.translated.net`
- `copyResult()` — `navigator.clipboard.writeText()` sur le contenu de la zone résultat
- Gestionnaire du switch fr/en qui met à jour tous les labels de la page en temps réel

---

## UI & composants

**Fond de page :** gris très clair (`#f5f5f7`)

**En-tête (hors carte) :**
- Titre centré, dynamique selon la langue : "Résumeur de texte" / "Text Summarizer"
- Switch fr | en à droite du titre (toggle pill)

**Carte blanche centrée (max-width : 680px, ombre légère, border-radius) :**
- `<textarea>` pleine largeur, ~8 lignes, placeholder contextuel selon la langue active
- Ligne de 3 boutons équitablement espacés :
  - **Résumer** / **Summarize** — couleur primaire (indigo)
  - **Copier** / **Copy** — secondaire, grisé si aucun résultat disponible
  - **Traduire → EN** / **Translate → FR** — secondaire, libellé dynamique inversé par rapport au switch global
- Zone résultat (cachée par défaut) : fond légèrement coloré, apparaît après toute action réussie

---

## Flux de données

### Résumer (Claude Haiku)

1. Lire le textarea
2. `POST api.anthropic.com/v1/messages`
   - Modèle : `claude-haiku-4-5-20251001`
   - Prompt FR : `"Résume ce texte en français de façon concise :\n\n{texte}"`
   - Prompt EN : `"Summarize this text concisely:\n\n{text}"`
3. Afficher `content[0].text` dans la zone résultat

### Traduire (MyMemory)

1. Lire le textarea
2. `GET api.mymemory.translated.net/get?q={texte}&langpair={source}|{cible}`
   - La paire de langues est l'inverse du switch global (FR actif → `fr|en`, EN actif → `en|fr`)
3. Afficher `responseData.translatedText` dans la zone résultat

### Copier

1. `navigator.clipboard.writeText(contenu zone résultat)`
2. Feedback visuel sur le bouton : "Copié !" / "Copied!" pendant 1,5 s puis retour au label normal

---

## États de l'interface

| État | Description |
|------|-------------|
| `idle` | Départ, zone résultat cachée, bouton Copier grisé |
| `loading` | Boutons désactivés, spinner dans la zone résultat |
| `success` | Résultat affiché, bouton Copier actif |
| `error` | Message d'erreur dans la zone résultat (fond rouge léger) |

Pendant `loading`, les 3 boutons sont désactivés simultanément.

---

## Gestion des erreurs

| Cas | Message affiché |
|-----|-----------------|
| Textarea vide | Message inline, aucun appel API lancé |
| Erreur réseau / API Claude (4xx, 5xx) | "Une erreur est survenue, réessaie." / "An error occurred, please try again." |
| MyMemory — quota épuisé (`responseStatus === 429` ou corps contenant `"YOU USED ALL AVAILABLE FREE TRANSLATIONS"`) | "Quota de traduction épuisé pour aujourd'hui. Réessaie demain." / "Daily translation quota reached. Try again tomorrow." |
| MyMemory — autre erreur | "Erreur de traduction, réessaie." / "Translation error, please try again." |
| Clipboard non disponible (contexte non-HTTPS) | Bouton Copier masqué |

Aucun retry automatique — l'utilisateur relance manuellement.

---

## Hors périmètre

- Historique des résumés
- Sauvegarde locale
- Authentification
- Backend / proxy
- Frameworks JS
