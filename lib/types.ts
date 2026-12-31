export type Level = "present" | "past" | "future";

export type Exercise = {
  prompt: string; // "I ____ bananas at the market."
  answer: string; // "buy"
  options: string[]; // ["buy", "buys", "buying"]
};

export type Snap = {
  id: string;
  imageDataUrl: string; // miniature compressée, pour le carnet
  objectEn: string;
  objectFr: string;
  ipa: string;
  sentences: { en: string; fr: string }[];
  exercises: Exercise[];
  level: Level;
  createdAt: number;
  favori?: boolean; // absent des snaps enregistrés avant la refonte
};

export type Progress = {
  xp: number;
  level: Level;
  snapsToday: number;
  lastSnapDate: string; // "2026-10-25"
  snaps: Snap[];
};

export type SnapResult = Omit<Snap, "id" | "imageDataUrl" | "createdAt">;

// Appel 1 (vision, rapide) : juste de quoi afficher le mot tout de suite.
export type IdentifyResult = {
  objectEn: string;
  objectFr: string;
  ipa: string;
  modele?: string; // celui qui a répondu : Gemma ou le secours
};

// Réponse de /api/snap : le mot, et le jeton à renvoyer pour demander les phrases.
export type IdentifyResponse = IdentifyResult & { jeton: string };

// Appel 2 (texte seul, en arrière-plan) : le reste du contenu pédagogique.
export type DetailsResult = {
  sentences: { en: string; fr: string }[];
  exercises: Exercise[];
  modele?: string;
};
