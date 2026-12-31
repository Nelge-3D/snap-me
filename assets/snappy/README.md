# Rendu de Snappy

`scene.js`, `toon.py` et `rendu.py` transforment le modèle `snappy_v2.glb` en bandes d'images WebP (`public/mascot/`). Ils servent seulement à fabriquer ces images : l'application n'en a pas besoin.

Il faut `three`, `esbuild`, Playwright, Pillow, NumPy, SciPy et Chrome, installés hors du projet. Le modèle 3D n'est pas dans le dépôt.
