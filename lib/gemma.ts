import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { Part } from "@google/genai";
import { avecSecours } from "./essais.ts";
import type { DetailsResult, Exercise, IdentifyResult, Level } from "./types";

export const MODEL = "gemma-4-26b-a4b-it";
// Modèle fermé de Google, appelé seulement quand Gemma ne répond pas. Choisi
// après comparaison (voir EVOLUTION.md) : 17 parcours complets sur 20, contre 6.
export const MODELE_SECOURS = "gemini-3.1-flash-lite";

// Coupe le raisonnement interne de Gemma 4 (non documenté officiellement,
// mais thoughtsTokenCount tombe à 0 et c'est stable sur 6 appels testés).
// Gain mesuré : identify 9-13s -> ~3s, details 34-66s -> ~6s, JSON toujours
// valide. thinkingBudget: 0 n'est lui pas supporté par ce modèle (400).
export const FAST_CONFIG = { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } };

const TENSE_LABEL: Record<Level, string> = {
  present: "present tense",
  past: "past tense",
  future: "future tense (using 'will')",
};

// Appel 1 : identification seule, image + quelques dizaines de tokens de
// sortie. Rapide, pour afficher le mot à l'utilisateur sans attendre le reste.
export function buildIdentifyPrompt(): string {
  return `You are a vision-based English vocabulary tutor for absolute beginner (A1) French speakers in Gabon.

Look at the photo and pick exactly ONE English word that best names what the photo is about.

Rules:
- If the photo shows one main object, name that object (something a learner could point to and hold). If several objects are visible, pick the most central one.
- If the photo is mainly of two or more people together, name the group with one simple word that fits the scene: "team" (colleagues, an event, a sport, badges or matching t-shirts, people working together), "family", "friends", "class" or "group". Do not name the objects around them.
- If the photo shows only one person, name a tangible object they hold, wear or sit next to. Only if there is none, answer "man", "woman", "boy" or "girl".
- Never name real people and never guess anything about them.
- Use absolute beginner (A1) vocabulary.
- "ipa" is the IPA pronunciation of the ENGLISH word in "objectEn", never of the French word.
- If nothing is identifiable, return "objectEn": "unknown" and leave other fields empty.

Respond with ONLY valid JSON, no markdown code fences, no text before or after, matching exactly this schema:

{ "objectEn": "string", "objectFr": "string", "ipa": "string" }

Examples:
{ "objectEn": "cup", "objectFr": "tasse", "ipa": "/kʌp/" }
{ "objectEn": "team", "objectFr": "équipe", "ipa": "/tiːm/" }

Output ONLY the JSON object. No markdown, no commentary.`;
}

// Appel 2 : texte seul (pas d'image), déclenché juste après avec le mot déjà
// identifié. Tâche plus simple pour le modèle, donc nettement plus rapide.
export function buildDetailsPrompt(
  objectEn: string,
  objectFr: string,
  level: Level
): string {
  return `You are an English vocabulary tutor for absolute beginner (A1) French speakers in Gabon.

The student just learned the English word "${objectEn}" (French: "${objectFr}").

Respond with ONLY valid JSON, no markdown code fences, no text before or after, matching exactly this schema:

{
  "sentences": [ { "en": "string", "fr": "string" } ],
  "exercises": [ { "prompt": "string with ____", "answer": "string", "options": ["string"] } ]
}

Rules:
- Write exactly three sentences, all in the ${TENSE_LABEL[level]}, describing realistic everyday use of "${objectEn}" (not abstract textbook examples).
- Write exactly two fill-in-the-blank exercises built around "${objectEn}", each with three options and exactly one correct answer.
- Use absolute beginner (A1) vocabulary.
- Output ONLY the JSON object. No markdown, no commentary.`;
}

/**
 * Gemma est un petit modèle sans sortie structurée garantie : JSON.parse ne
 * dit rien sur la forme du JSON. On ne fait confiance à rien de ce qu'il
 * renvoie sans l'avoir vérifié champ par champ.
 */
function sanitizeIdentify(parsed: unknown): IdentifyResult {
  const p = (parsed ?? {}) as Record<string, unknown>;
  const str = (v: unknown, fallback = "") =>
    typeof v === "string" ? v : fallback;

  return {
    objectEn: str(p.objectEn, "unknown"),
    objectFr: str(p.objectFr),
    ipa: formatIpa(str(p.ipa)),
  };
}

// Le modèle renvoie tantôt "/kʌp/", tantôt "kʌp" ou "[kʌp]" : on affiche
// toujours entre barres obliques.
function formatIpa(raw: string): string {
  const core = raw.trim().replace(/^[/[]+|[/\]]+$/g, "").trim();
  return core ? `/${core}/` : "";
}

function sanitizeDetails(parsed: unknown): DetailsResult {
  const p = (parsed ?? {}) as Record<string, unknown>;
  const str = (v: unknown, fallback = "") =>
    typeof v === "string" ? v : fallback;

  const sentences = Array.isArray(p.sentences)
    ? p.sentences
        .filter(
          (s): s is Record<string, unknown> => !!s && typeof s === "object"
        )
        .map((s) => ({ en: str(s.en), fr: str(s.fr) }))
        .filter((s) => s.en.length > 0)
    : [];

  const exercises: Exercise[] = Array.isArray(p.exercises)
    ? p.exercises
        .filter(
          (e): e is Record<string, unknown> => !!e && typeof e === "object"
        )
        .map((e) => ({
          prompt: str(e.prompt),
          answer: str(e.answer),
          options: Array.isArray(e.options)
            ? e.options.map((o) => str(o)).filter(Boolean)
            : [],
        }))
        .filter((e) => e.prompt && e.answer && e.options.includes(e.answer))
    : [];

  return { sentences, exercises };
}

function extractJson(raw: string): string {
  const withoutFences = raw.replace(/```json/gi, "").replace(/```/g, "");
  const start = withoutFences.indexOf("{");
  const end = withoutFences.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("No JSON object found in model response");
  }
  return withoutFences.slice(start, end + 1);
}

/** Réponse brute du modèle -> résultat vérifié. Lève une erreur si aucun JSON valide. */
export function parseIdentify(raw: string): IdentifyResult {
  return sanitizeIdentify(JSON.parse(extractJson(raw)));
}

export function parseDetails(raw: string): DetailsResult {
  return sanitizeDetails(JSON.parse(extractJson(raw)));
}

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not set");
    }
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

// Un appel normal à Gemma prend 2 à 6 s : au-delà de 12 s, on passe au suivant.
const DELAI_MAX_MS = 12_000;
const ETAPES = [
  { modele: MODEL, pauseAvantMs: 0 },
  { modele: MODELE_SECOURS, pauseAvantMs: 0 },
  { modele: MODEL, pauseAvantMs: 1500 },
];

/** `lire` fait partie de l'essai : une réponse illisible déclenche aussi le secours. */
async function demander<T extends object>(
  nom: string,
  parts: Part[],
  lire: (raw: string) => T
): Promise<T & { modele: string }> {
  const ai = getClient();
  const start = Date.now();
  const { resultat, modele } = await avecSecours(ETAPES, async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: { ...FAST_CONFIG, abortSignal: AbortSignal.timeout(DELAI_MAX_MS) },
    });
    return lire(response.text ?? "");
  });
  console.log(`[ia] ${nom}: ${Date.now() - start}ms (${modele})`);
  return { ...resultat, modele };
}

/** base64Image: no "data:image/...;base64," prefix */
export function identifyObject(base64Image: string, mimeType: string): Promise<IdentifyResult> {
  return demander(
    "identify",
    [{ inlineData: { mimeType, data: base64Image } }, { text: buildIdentifyPrompt() }],
    parseIdentify
  );
}

export function generateDetails(objectEn: string, objectFr: string, level: Level): Promise<DetailsResult> {
  return demander("details", [{ text: buildDetailsPrompt(objectEn, objectFr, level) }], parseDetails);
}
