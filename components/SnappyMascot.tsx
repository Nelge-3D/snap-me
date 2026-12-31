import type { CSSProperties } from "react";
import "./snappy.css";

export type SnappyMood = "neutral" | "thinking" | "celebrate" | "encourage";

const HUMEURS: SnappyMood[] = ["neutral", "thinking", "celebrate", "encourage"];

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
  return (
    <span
      className={`snappy ${className}`}
      data-mood={mood}
      style={{ "--snappy-size": `${size}px` } as CSSProperties}
      aria-hidden="true"
    >
      {eclats && (
        <svg viewBox="0 0 30 30" className="snappy-eclats" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M4 25 11 27M9 13l5 6M21 5l1.5 8" />
        </svg>
      )}
      {/* key : relance l'animation à chaque changement d'humeur */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={mood} src={`/mascot/snappy-${mood}.webp`} alt="" width={512} height={512} draggable={false} />
    </span>
  );
}

/** Charge les quatre expressions à l'avance (environ 115 Ko), pour changer sans clignotement. */
export function prechargerSnappy(): void {
  for (const humeur of HUMEURS) new Image().src = `/mascot/snappy-${humeur}.webp`;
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
    <div role="status" className={`flex items-center gap-3 rounded-3xl bg-accent-soft p-4 ${className}`}>
      <SnappyMascot mood={mood} size={size} />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{titre}</p>
        {children && <div className="mt-0.5 text-sm text-muted">{children}</div>}
      </div>
    </div>
  );
}
