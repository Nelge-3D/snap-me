"use client";

import { useState, useSyncExternalStore, type CSSProperties } from "react";
import "./snappy.css";

// images et durée : celles de assets/snappy/rendu.py et des clips du modèle 3D.
const HUMEURS = {
  neutral: { images: 40, duree: 3, boucle: true },
  greet: { images: 32, duree: 1.5, boucle: false },
  thinking: { images: 40, duree: 2.5, boucle: true },
  discovery: { images: 24, duree: 1, boucle: false },
  celebrate: { images: 32, duree: 1.5, boucle: false },
  levelup: { images: 48, duree: 2.5, boucle: false },
  encourage: { images: 32, duree: 1.5, boucle: false },
  sleep: { images: 40, duree: 3, boucle: true },
} as const;

// Chaque fichier est une grille de 8 images par ligne (aussi écrit dans snappy.css).
const COLONNES = 8;

export type SnappyMood = keyof typeof HUMEURS;

function economieDeDonnees(): boolean {
  return !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
}
const sansAbonnement = () => () => {};

/** Toujours décorative : le message écrit à côté dit la même chose aux lecteurs d'écran. */
export function SnappyMascot({
  mood = "neutral",
  size = 90,
  eclats = false,
  className = "",
}: {
  mood?: SnappyMood;
  size?: number;
  eclats?: boolean;
  className?: string;
}) {
  const economie = useSyncExternalStore(sansAbonnement, economieDeDonnees, () => false);
  const [salutFini, setSalutFini] = useState(false);
  // Après avoir salué, Snappy continue de respirer. Les autres réactions s'arrêtent sur un sourire.
  const humeur = mood === "greet" && salutFini ? "neutral" : mood;
  const { images, duree, boucle } = HUMEURS[humeur];

  return (
    <span className={`snappy ${className}`} data-mood={humeur} style={{ "--snappy-size": `${size}px` } as CSSProperties} aria-hidden="true">
      {eclats && (
        <svg viewBox="0 0 30 30" className="snappy-eclats" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M4 25 11 27M9 13l5 6M21 5l1.5 8" />
        </svg>
      )}
      {/* key : relance l'animation à chaque changement d'humeur */}
      <span
        key={humeur}
        className={`snappy-image ${economie ? "snappy-fixe" : "snappy-anime"}`}
        onAnimationEnd={(e) => mood === "greet" && e.animationName === "snappy-lignes" && setSalutFini(true)}
        style={
          {
            "--bande": `url(/mascot/${humeur}.webp)`,
            "--fixe": `url(/mascot/${humeur}-fixe.webp)`,
            "--lignes": images / COLONNES,
            "--duree": `${duree}s`,
            "--tours": boucle ? "infinite" : 1,
            "--tours-ligne": boucle ? "infinite" : images / COLONNES,
          } as CSSProperties
        }
      />
    </span>
  );
}

/** Charge des humeurs à l'avance, pour que Snappy réagisse sans attendre le réseau. */
export function prechargerSnappy(...humeurs: SnappyMood[]): void {
  const fixe = economieDeDonnees() || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const humeur of humeurs) new Image().src = `/mascot/${humeur}${fixe ? "-fixe" : ""}.webp`;
}

/** Snappy et sa bulle. Le message change selon ce que fait l'utilisateur. */
export function SnappyMessage({
  mood,
  titre,
  children,
  size = 72,
  className = "",
}: {
  mood: SnappyMood;
  titre: string;
  children?: React.ReactNode;
  size?: number;
  className?: string;
}) {
  return (
    <div role="status" className={`flex items-center gap-5 rounded-3xl bg-accent-soft p-4 pl-5 ${className}`}>
      <SnappyMascot mood={mood} size={size} />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{titre}</p>
        {children && <div className="mt-0.5 text-sm text-muted">{children}</div>}
      </div>
    </div>
  );
}
