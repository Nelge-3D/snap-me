# Snap Me

Apprendre l'anglais à partir des objets qui t'entourent, une photo à la fois.

Snap Me est une application web qui apprend l'anglais aux francophones débutants à partir de photos de leur propre environnement : tu photographies un objet autour de toi, le modèle l'identifie, te donne le mot anglais, le fait prononcer par une voix naturelle, et te propose de construire des phrases avec.

Projet réalisé pour le **Hacktoberfest Hack Day Libreville 2026**, organisé par le Microsoft User Group Gabon, sur le thème *« AI belongs to everyone »*.

**Essayer la démo : [snap-me-omega.vercel.app](https://snap-me-omega.vercel.app)** (la landing est sur `/`, l'application sur `/app`).

## Le problème

Apprendre l'anglais à Libreville coûte cher. Un professeur particulier est hors de portée de la plupart des familles, et les méthodes classiques (manuels, listes de vocabulaire) demandent une discipline que peu de débutants tiennent sur la durée.

## Pourquoi la photo

On retient mieux un mot attaché à un objet de son propre quotidien qu'un mot perdu dans une liste. Photographier la banane sur sa table plutôt que lire *"banana"* dans un manuel crée une association concrète entre le mot et le monde réel de l'utilisateur, et donne une raison de revenir chaque jour.

## Comment ça marche

1. Tu prends ou choisis une photo d'un objet.
2. L'image est redimensionnée et compressée dans le navigateur avant tout envoi.
3. **Gemma 4** identifie l'objet et renvoie un JSON structuré : le mot anglais, sa transcription phonétique, trois phrases d'exemple au temps grammatical de ton niveau, et deux exercices à trous.
4. Tu peux écouter la prononciation. La voix du navigateur démarre tout de suite, puis **Kokoro-82M**, un modèle de synthèse vocale qui tourne entièrement dans ton navigateur, prend le relais une fois son modèle (92 Mo) chargé en arrière-plan. Ce chargement se fait seulement en Wi-Fi ou sur ordinateur, jamais sans prévenir sur données mobiles. Un bouton animé indique chaque étape.
5. Chaque exercice réussi rapporte de l'XP, qui débloque progressivement le passé puis le futur.
6. Le snap est archivé dans un carnet stocké sur ton appareil.

Un quota de 10 photos par jour est volontaire : il pousse à choisir un objet qui compte plutôt qu'à mitrailler, et crée une habitude quotidienne plutôt qu'un usage compulsif.

## Deux modèles ouverts d'abord, un modèle fermé en secours

Le cœur du projet repose sur des modèles aux poids ouverts :

- **[Gemma 4](https://ai.google.dev/gemma)** (Google DeepMind) pour la compréhension de l'image et la génération pédagogique, via l'API Gemini.
- **[Kokoro-82M](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)** (Apache-2.0) pour la synthèse vocale, exécutée à 100% côté client via [Transformers.js](https://huggingface.co/docs/transformers.js), sans qu'aucune donnée audio ne soit envoyée à un serveur.

Deux précisions. Gemma est ouvert, mais Snap Me l'appelle par l'API de Google, qui n'est pas un service ouvert. Et quand cette API ne répond pas avec Gemma, **Gemini 3.1 Flash-Lite**, un modèle fermé de Google, prend le relais : lors de nos mesures, 14 appels à Gemma sur 33 ont échoué. L'écran indique quel modèle a reconnu la photo. Les chiffres et les raisons sont dans [EVOLUTION.md](EVOLUTION.md).

Avec l'offre gratuite de l'API, Google peut utiliser les photos envoyées pour améliorer ses produits : évite les visages et les papiers personnels.

## Le choix de la compression d'image

Chaque photo est redimensionnée et réencodée en JPEG qualité 0.7 via un canvas, avant tout envoi réseau : une version à 512px part vers l'API (moins d'octets à envoyer, moins de tokens image à traiter côté modèle), une version à 768px reste affichée à l'écran et sauvegardée dans le carnet, où la qualité visuelle compte plus que la vitesse. Le réseau à Libreville est lent et les forfaits data se paient : envoyer une photo brute de plusieurs méga-octets à chaque snap est un défaut produit, pas un détail technique. C'est aussi pour ça que la voix tourne en local plutôt que de dépendre d'un aller-retour réseau à chaque écoute.

## Captures d'écran

L'interface a évolué vers une palette claire (fond quasi blanc, accent orange, texte sombre), plus lisible en plein soleil, un contexte d'usage fréquent pour une app mobile à Libreville.

| Landing | Accueil | Mot identifié | Carnet |
|---|---|---|---|
| ![Page d'accueil du produit, version mobile](docs/screenshot-landing.jpg) | ![Écran d'accueil de l'app avec les niveaux présent/passé/futur](docs/screenshot-home.jpg) | ![Tasse identifiée, mot anglais, phrases d'exemple et bouton d'écoute](docs/screenshot-result.jpg) | ![Carnet des snaps passés](docs/screenshot-carnet.jpg) |

<img src="docs/screenshot-exercises.jpg" alt="Exercices à trous réussis avec feedback +10 XP" width="260">

## Usage de l'IA

- **Pour construire le projet** : le code a été écrit avec l'aide de Claude Code (Anthropic, modèles Claude Sonnet 5 et 5.5), sous la direction de l'auteur, qui a défini le produit, relu les changements et testé l'application sur de vraies photos.
- **Dans l'application** : Gemma 4 (via l'API Gemini) reconnaît l'objet et écrit les phrases et exercices, avec Gemini 3.1 Flash-Lite en secours, et Kokoro-82M génère la voix dans le navigateur.
- **Images** : les maquettes de référence de `docs/references/` ont été générées par IA et ont servi d'inspiration pour le design ; elles ne sont pas utilisées dans l'application. Le logo, les icônes et l'image de partage sont dessinés en code, et les captures sont de vraies captures de l'application.

## Stack technique

- **Next.js**, App Router, TypeScript
- **Tailwind CSS v4**
- **Space Grotesk** et **Manrope** (licence SIL OFL) pour la marque et la landing ; les fichiers de `assets/fonts` servent à dessiner l'image de partage
- **Google Gemini API** pour accéder à Gemma 4 : clé API côté serveur uniquement, jamais exposée au client
- **kokoro-js** pour la synthèse vocale dans le navigateur, calculée dans un worker pour ne pas figer la page. `window.speechSynthesis` donne la voix immédiate tant que Kokoro n'est pas prêt, ou s'il met plus de 2,5 s à répondre
- **localStorage** pour toute la persistance (XP, niveau, quota, carnet)
- Pas de base de données, pas d'authentification : une contrainte délibérée pour rester livrable dans le temps du hackathon

## Lancer le projet en local

```bash
npm install
```

Crée un fichier `.env.local` à la racine avec ta clé API Gemini :

```
GEMINI_API_KEY=ta_clé_ici
```

Puis :

```bash
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000) pour la landing, puis [/app](http://localhost:3000/app) pour l'application.

## Limites assumées

- Pas de compte, pas de synchronisation entre appareils : la progression vit dans le navigateur utilisé.
- Le carnet est plafonné à 50 snaps pour rester dans les limites raisonnables du `localStorage`.
- Un seul mot est retenu par photo, même si plusieurs objets sont visibles : l'objet principal, ou un mot de groupe (« team », « family », « friends »...) quand la photo montre surtout des personnes ensemble.
- La latence dépend de l'API de Google. Mesurée depuis un PC à Libreville, le 31 décembre 2026 : 1,8 s en médiane pour trouver le mot avec Gemma, puis 5,5 s pour les phrases et exercices. Détail et limites dans [EVOLUTION.md](EVOLUTION.md).
- L'app est installable sur l'écran d'accueil (manifest PWA) mais n'a pas de mode hors ligne : il faut du réseau pour la charger et pour identifier un objet.

## Suite envisagée

- Export/import de la progression pour changer d'appareil sans tout perdre.
- Reconnaissance de plusieurs objets par photo.
- Mode révision espacée sur le carnet, au lieu d'une simple liste chronologique.

## Auteur

Louis-Gériel Ngabi (Nelge 3D), développeur web et artiste 3D à Libreville, professeur d'anglais à l'English Language Institute.

## Licence

Code sous licence [Apache 2.0](LICENSE).
