// Les petits sons de l'application. Un seul à la fois, et jamais pendant que la
// voix anglaise parle : c'est elle qu'on vient écouter.

const NOMS = ["tap", "photo", "curiosite", "trouve", "juste", "erreur", "debloque"] as const;
export type Son = (typeof NOMS)[number];

const CLE = "snapme:sons";
const VOLUME = 0.6; // les fichiers sont déjà bas : leur crête est vers 0,3
const ECART_TAP_MS = 200;
// Un son en retard tromperait plus qu'il n'aide.
const RETARD_MAX_MS = 400;

let contexte: AudioContext | null = null;
const sons = new Map<Son, Promise<AudioBuffer>>();
let enCours: AudioBufferSourceNode | null = null;
let finEnCours = 0;
let dernierTap = -Infinity;
let paroles = 0;

const ecouteurs = new Set<() => void>();

export function abonnerSons(ecouteur: () => void): () => void {
  ecouteurs.add(ecouteur);
  return () => ecouteurs.delete(ecouteur);
}

export function sonsActifs(): boolean {
  try {
    return window.localStorage.getItem(CLE) !== "non";
  } catch {
    return true;
  }
}

export function reglerSons(actifs: boolean): void {
  try {
    window.localStorage.setItem(CLE, actifs ? "oui" : "non");
  } catch {
    // Stockage refusé : le réglage ne peut pas être gardé.
  }
  if (!actifs) couperSons();
  ecouteurs.forEach((prevenir) => prevenir());
}

/** À appeler pendant un geste : les navigateurs refusent le son avant cela. */
export function preparerSons(): void {
  if (!sonsActifs() || typeof AudioContext === "undefined") return;
  contexte ??= new AudioContext();
  const ctx = contexte;
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  for (const nom of NOMS) {
    if (sons.has(nom)) continue;
    const chargement = fetch(`/sounds/snappy/${nom}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`Son absent : ${nom}`))))
      .then((donnees) => ctx.decodeAudioData(donnees));
    chargement.catch(() => sons.delete(nom)); // nouvel essai au prochain geste
    sons.set(nom, chargement);
  }
}

/** Joue un son. Il remplace le précédent, sauf avec `apres`, qui attend sa fin. */
export async function jouerSon(nom: Son, { apres = false } = {}): Promise<void> {
  const demande = performance.now();
  if (nom === "tap") {
    if (demande - dernierTap < ECART_TAP_MS) return;
    dernierTap = demande;
  }
  preparerSons();
  const ctx = contexte;
  const son = await sons.get(nom)?.catch(() => null);
  if (!ctx || !son || paroles > 0 || !sonsActifs() || performance.now() - demande > RETARD_MAX_MS) return;

  const debut = apres ? Math.max(ctx.currentTime, finEnCours) : ctx.currentTime;
  if (!apres) couperSons();
  const source = ctx.createBufferSource();
  const volume = ctx.createGain();
  volume.gain.value = VOLUME;
  source.buffer = son;
  source.connect(volume).connect(ctx.destination);
  source.start(debut);
  enCours = source;
  finEnCours = debut + son.duration;
}

export function couperSons(): void {
  try {
    enCours?.stop();
  } catch {
    // Déjà terminé.
  }
  enCours = null;
  finEnCours = 0;
}

/** Coupe les sons et les retient tant que la voix parle. */
export async function pendantLaParole(parler: () => Promise<void>): Promise<void> {
  paroles++;
  couperSons();
  try {
    await parler();
  } finally {
    paroles--;
  }
}
