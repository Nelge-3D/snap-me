// Mesure la vitesse et l'exactitude de SnapMe, avec les consignes et les réglages réels de lib/gemma.ts.
//
//   npm run mesure -- vitesse                 20 essais sur les photos de rodage
//   npm run mesure -- exactitude              photos de rodage
//   npm run mesure -- exactitude --lot A      photos A des 50 objets (pour améliorer)
//   npm run mesure -- exactitude --lot B      photos B (examen final seulement)
//   npm run mesure:app                        20 essais comme dans l'application, nouveaux essais compris
//
//   npm run mesure -- vitesse --modele gemma-4-31b-it    autre modèle, pour comparer
//
// Options : --essais 20   --pause 4 (secondes entre deux essais, pour respecter le quota gratuit)
// Les photos sont envoyées à Google. La clé est lue dans .env.local et n'est jamais affichée.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import dotenv from "dotenv";
import sharp from "sharp";
import { GoogleGenAI } from "@google/genai";
import { FAST_CONFIG, MODEL, buildDetailsPrompt, buildIdentifyPrompt, generateDetails, identifyObject, parseDetails, parseIdentify } from "../../lib/gemma.ts";
import { estCorrect, intervalle95, lireAcceptes, lireCsv, resumer } from "./calculs.mjs";

const RACINE = path.join(import.meta.dirname, "..", "..");
const DELAI_MAX_MS = 60_000;
const EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    lot: { type: "string", default: "rodage" },
    essais: { type: "string", default: "20" },
    pause: { type: "string", default: "4" },
    app: { type: "boolean", default: false },
    modele: { type: "string", default: MODEL },
  },
});
const mode = positionals[0];
const modele = options.modele;
const lot = options.lot.toLowerCase() === "rodage" ? "rodage" : options.lot.toUpperCase();
const essais = Number(options.essais);
const pauseMs = Number(options.pause) * 1000;

function arreter(message) {
  console.error(message);
  process.exit(1);
}

if (!["vitesse", "exactitude"].includes(mode)) arreter("Usage : npm run mesure -- vitesse | exactitude [--lot A|B]");
if (options.app && modele !== MODEL) arreter("--app mesure l'application telle qu'elle est : retire --modele.");
if (!/^[a-z0-9.-]+$/.test(modele)) arreter("--modele doit être un nom de modèle, par exemple gemma-4-31b-it.");
if (!["rodage", "A", "B"].includes(lot)) arreter("--lot doit être A, B ou rodage.");
if (!Number.isInteger(essais) || essais < 1) arreter("--essais doit être un nombre entier positif.");
if (!Number.isFinite(pauseMs) || pauseMs < 0) arreter("--pause doit être un nombre de secondes.");

dotenv.config({ path: path.join(RACINE, ".env.local"), quiet: true });
if (!process.env.GEMINI_API_KEY) arreter("GEMINI_API_KEY manque dans .env.local.");
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/** Photos du lot demandé, avec la réponse attendue. */
function chargerPhotos() {
  if (lot === "rodage") {
    const dossier = path.join(RACINE, "public", "Photos reference");
    const lignes = lireCsv(readFileSync(path.join(RACINE, "mesures", "rodage.csv"), "utf8"));
    const photos = lignes.map((l) => ({ nom: l.fichier, chemin: path.join(dossier, l.fichier), attendu: l.attendu, acceptes: lireAcceptes(l.acceptes) }));
    return { photos: photos.filter((p) => existsSync(p.chemin)), manquants: photos.filter((p) => !existsSync(p.chemin)).map((p) => p.nom) };
  }
  const dossier = path.join(RACINE, "mesures", "photos");
  const presents = new Map((existsSync(dossier) ? readdirSync(dossier) : []).map((f) => [f.toLowerCase(), f]));
  const photos = [];
  const manquants = [];
  for (const l of lireCsv(readFileSync(path.join(RACINE, "mesures", "objets.csv"), "utf8"))) {
    const nom = EXTENSIONS.map((e) => presents.get(`${l.id}-${lot}${e}`.toLowerCase())).find(Boolean);
    if (nom) photos.push({ nom, chemin: path.join(dossier, nom), attendu: l.attendu, acceptes: lireAcceptes(l.acceptes) });
    else manquants.push(`${l.id}-${lot}`);
  }
  return { photos, manquants };
}

/** Même taille et même qualité que l'application (512 px, JPEG 0,7), mais pas le même encodeur que le navigateur. */
async function preparer(photo) {
  const original = readFileSync(photo.chemin);
  const debut = performance.now();
  const reduite = await sharp(original).rotate().resize(512, 512, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 70 }).toBuffer();
  return { base64: reduite.toString("base64"), reductionMs: performance.now() - debut, octetsAvant: original.length, octetsApres: reduite.length };
}

/** Un appel réel, sans nouvel essai : un échec compte comme un échec. */
async function appeler(parts) {
  const debut = performance.now();
  let premierMs = null;
  let texte = "";
  let usage = null;
  const flux = await ai.models.generateContentStream({
    model: modele,
    contents: [{ role: "user", parts }],
    config: { ...FAST_CONFIG, abortSignal: AbortSignal.timeout(DELAI_MAX_MS) },
  });
  for await (const morceau of flux) {
    if (morceau.text) {
      premierMs ??= performance.now() - debut;
      texte += morceau.text;
    }
    usage = morceau.usageMetadata ?? usage;
  }
  return { texte, premierMs, totalMs: performance.now() - debut, jetonsEntree: usage?.promptTokenCount ?? null, jetonsSortie: usage?.candidatesTokenCount ?? null };
}

/** Type d'erreur seulement : le message complet du serveur n'est pas enregistré. */
function decrireErreur(err) {
  if (err?.name === "TimeoutError" || err?.name === "AbortError") return "délai dépassé";
  if (err?.status) return `HTTP ${err.status}`;
  if (err instanceof SyntaxError || /No JSON/.test(err?.message ?? "")) return "réponse illisible";
  return "réseau ou autre";
}

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const s = (ms) => (ms === null ? "-" : `${(ms / 1000).toFixed(2).replace(".", ",")} s`);
const pct = (x) => `${Math.round(x * 100)} %`;

async function identifier(photo) {
  const image = await preparer(photo);
  const debut = performance.now();
  const base = { photo: photo.nom, attendu: photo.attendu, reductionMs: image.reductionMs, octetsAvant: image.octetsAvant, octetsApres: image.octetsApres };
  try {
    if (options.app) {
      const mot = await identifyObject(image.base64, "image/jpeg");
      return { ...base, premierMs: null, totalMs: performance.now() - debut, modele: mot.modele, reponse: mot.objectEn, objectFr: mot.objectFr, correct: estCorrect(mot.objectEn, photo.attendu, photo.acceptes) };
    }
    const appel = await appeler([{ inlineData: { mimeType: "image/jpeg", data: image.base64 } }, { text: buildIdentifyPrompt() }]);
    const { texte, ...mesures } = appel;
    const mot = parseIdentify(texte);
    return { ...base, ...mesures, reponse: mot.objectEn, objectFr: mot.objectFr, correct: estCorrect(mot.objectEn, photo.attendu, photo.acceptes) };
  } catch (err) {
    return { ...base, erreur: decrireErreur(err), echecApresMs: performance.now() - debut };
  }
}

async function detailler(mot) {
  const debut = performance.now();
  try {
    if (options.app) {
      const d = await generateDetails(mot.reponse, mot.objectFr, "present");
      return { modele: d.modele, premierMs: null, totalMs: performance.now() - debut, phrases: d.sentences.length, exercices: d.exercises.length };
    }
    const { texte, ...mesures } = await appeler([{ text: buildDetailsPrompt(mot.reponse, mot.objectFr, "present") }]);
    const d = parseDetails(texte);
    return { ...mesures, phrases: d.sentences.length, exercices: d.exercises.length };
  } catch (err) {
    return { erreur: decrireErreur(err), echecApresMs: performance.now() - debut };
  }
}

function enregistrer(contenu) {
  let version = "inconnue";
  try {
    version = execFileSync("git", ["describe", "--always", "--dirty", "--exclude", "*"], { cwd: RACINE, encoding: "utf8" }).trim();
  } catch {
    // git absent : la mesure reste valable, sans numéro de version
  }
  const date = new Date();
  const dossier = path.join(RACINE, "mesures", "resultats");
  mkdirSync(dossier, { recursive: true });
  const nom = `${date.toISOString().slice(0, 19).replace(/[:T]/g, "-")}-${mode}-${lot}${options.app ? "-app" : ""}${modele === MODEL ? "" : `-${modele}`}.json`;
  writeFileSync(path.join(dossier, nom), JSON.stringify({ date: date.toISOString(), version, modele, mode, lot, nouveauxEssais: options.app, ...contenu }, null, 2) + "\n");
  console.log(`\nDétail enregistré : mesures/resultats/${nom}`);
}

const { photos, manquants } = chargerPhotos();
if (manquants.length) console.log(`Photos absentes (${manquants.length}) : ${manquants.join(", ")}`);
if (photos.length === 0) arreter("Aucune photo à mesurer.");
console.log(`Modèle : ${modele}. ${photos.length} photo(s), lot ${lot}. Nouveaux essais : ${options.app ? "oui, comme dans l'application" : "non"}. Les photos sont envoyées à Google.\n`);

if (mode === "vitesse") {
  const lignes = [];
  for (let i = 0; i < essais; i++) {
    const mot = await identifier(photos[i % photos.length]);
    const phrases = mot.erreur ? null : await detailler(mot);
    lignes.push({ essai: i + 1, mot, phrases });
    console.log(`${String(i + 1).padStart(2)}/${essais}  ${mot.photo}  mot ${mot.erreur ?? s(mot.totalMs)}  phrases ${phrases ? (phrases.erreur ?? s(phrases.totalMs)) : "-"}`);
    if (i < essais - 1) await attendre(pauseMs);
  }
  const mots = lignes.map((l) => l.mot).filter((m) => !m.erreur);
  const details = lignes.filter((l) => l.phrases && !l.phrases.erreur);
  const resume = {
    essais,
    echecsMot: essais - mots.length,
    secoursMot: mots.filter((m) => m.modele && m.modele !== MODEL).length,
    secoursPhrases: details.filter((l) => l.phrases.modele && l.phrases.modele !== MODEL).length,
    echecsPhrases: lignes.filter((l) => l.phrases?.erreur).length,
    reductionMs: resumer(mots.map((m) => m.reductionMs)),
    motPremierCaractereMs: resumer(mots.map((m) => m.premierMs ?? NaN)),
    motCompletMs: resumer(mots.map((m) => m.totalMs)),
    phrasesPremierCaractereMs: resumer(details.map((l) => l.phrases.premierMs ?? NaN)),
    phrasesCompletesMs: resumer(details.map((l) => l.phrases.totalMs)),
    toutMs: resumer(details.map((l) => l.mot.reductionMs + l.mot.totalMs + l.phrases.totalMs)),
    octetsAvant: resumer(mots.map((m) => m.octetsAvant)),
    octetsApres: resumer(mots.map((m) => m.octetsApres)),
  };
  console.log("\nÉtape                               médiane     pire cas");
  const ligne = (nom, r) => console.log(`${nom.padEnd(34)}${s(r.mediane).padStart(9)}${s(r.pire).padStart(13)}`);
  ligne("Réduction de la photo (sur ce PC)", resume.reductionMs);
  ligne("Mot : premier caractère reçu", resume.motPremierCaractereMs);
  ligne("Mot : réponse complète", resume.motCompletMs);
  ligne("Phrases : premier caractère reçu", resume.phrasesPremierCaractereMs);
  ligne("Phrases : réponse complète", resume.phrasesCompletesMs);
  ligne("Tout, de la photo aux exercices", resume.toutMs);
  console.log(`\nÉchecs : ${resume.echecsMot} mot(s), ${resume.echecsPhrases} série(s) de phrases, sur ${essais} essais.`);
  if (options.app) console.log(`Modèle de secours utilisé : ${resume.secoursMot} mot(s), ${resume.secoursPhrases} série(s) de phrases.`);
  console.log("Non mesuré ici : le passage par Vercel et l'affichage sur le téléphone.");
  enregistrer({ resume, essaisDetail: lignes });
} else {
  const lignes = [];
  for (const [i, photo] of photos.entries()) {
    const r = await identifier(photo);
    lignes.push(r);
    console.log(`${String(i + 1).padStart(2)}/${photos.length}  ${r.erreur ? "ÉCHEC " : r.correct ? "ok    " : "ERREUR"}  ${photo.attendu} -> ${r.erreur ?? r.reponse}`);
    if (i < photos.length - 1) await attendre(pauseMs);
  }
  const repondus = lignes.filter((l) => !l.erreur);
  const justes = repondus.filter((l) => l.correct).length;
  const ic = intervalle95(justes, repondus.length);
  const resume = { photos: lignes.length, echecsTechniques: lignes.length - repondus.length, repondus: repondus.length, justes, taux: repondus.length ? justes / repondus.length : null, intervalle95: ic, photosAbsentes: manquants, motCompletMs: resumer(repondus.map((l) => l.totalMs)) };
  if (ic) console.log(`\nRéussite : ${justes} sur ${repondus.length}, soit ${pct(justes / repondus.length)} (entre ${pct(ic[0])} et ${pct(ic[1])} avec 95 % de confiance).`);
  console.log(`Échecs techniques, comptés à part : ${resume.echecsTechniques}.`);
  const erreurs = repondus.filter((l) => !l.correct);
  if (erreurs.length) {
    console.log("\nErreurs à analyser :");
    for (const e of erreurs) console.log(`  ${e.photo} : attendu « ${e.attendu} », répondu « ${e.reponse} »`);
  }
  if (lot === "rodage") console.log("\nPhotos de rodage : elles servent à vérifier l'outil, pas à annoncer un score.");
  enregistrer({ resume, reponses: lignes });
}
