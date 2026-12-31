# Mesures de SnapMe

Cet outil appelle Gemma avec les consignes et les réglages réels de l'application (`lib/gemma.ts`).

## Avant de commencer

- Relis `objets.csv` : les mots acceptés décident du score. Corrige-les **avant** de lancer la mesure, jamais après avoir vu les réponses.
- Place les photos dans `mesures/photos/`, nommées `pen-A.jpg` et `pen-B.jpg` (la colonne `id`, puis le lot). Ce dossier n'est pas envoyé sur GitHub.
- Évite les visages et les papiers personnels : les photos partent chez Google.

## Commandes

```bash
npm run mesure -- vitesse              # 20 essais sur les 7 photos de rodage
npm run mesure:app                     # pareil, avec les nouveaux essais de l'application
npm run mesure -- vitesse --modele gemma-4-31b-it   # autre modèle, pour comparer
npm run mesure -- exactitude           # vérifie l'outil sur ces 7 photos
npm run mesure -- exactitude --lot A   # photos A : pour trouver et corriger les erreurs
npm run mesure -- exactitude --lot B   # photos B : examen final
npm test                               # tests automatiques, sans appel à Google
```

Le lot B ne sert qu'à la fin. Si on corrige l'application après l'avoir vu, son score ne prouve plus rien.

## Ce que les chiffres veulent dire

- Les temps vont de ce PC à Google. Ils ne comptent ni Vercel, ni l'affichage sur le téléphone.
- La photo est réduite comme dans l'application (512 px, qualité 0,7), mais avec un autre encodeur que le navigateur.
- « Premier caractère reçu » mélange l'envoi de la photo, l'attente et le début du calcul : l'API ne permet pas de les séparer.
- Aucun nouvel essai n'est fait, sauf avec `mesure:app`. Un échec technique est compté à part, pas comme une mauvaise réponse.
- L'intervalle à 95 % montre l'incertitude due au nombre de photos.
- Chaque lancement est enregistré dans `resultats/`, même s'il est mauvais.
