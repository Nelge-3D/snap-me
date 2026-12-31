// Le bouton photo de la barre de navigation existe sur tous les écrans, mais
// l'analyse se fait sur l'accueil : la photo choisie attend ici.
let enAttente: File | null = null;
let ecouteur: (() => void) | null = null;
let auRetour: (() => void) | null = null;

export function proposerPhoto(photo: File): void {
  enAttente = photo;
  ecouteur?.();
}

/** Appelle `traiter` pour la photo en attente, puis pour chaque nouvelle photo. */
export function ecouterPhotos(traiter: (photo: File) => void): () => void {
  const relever = () => {
    const photo = enAttente;
    enAttente = null;
    if (photo) traiter(photo);
  };
  ecouteur = relever;
  queueMicrotask(() => {
    if (ecouteur === relever) relever();
  });
  return () => {
    if (ecouteur === relever) ecouteur = null;
  };
}

/** « Accueil » dans la barre : l'écran garde son état, il faut donc fermer le résultat affiché. */
export function demanderAccueil(): void {
  auRetour?.();
}

export function definirRetourAccueil(action: () => void): void {
  auRetour = action;
}
