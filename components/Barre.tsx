export function Barre({ valeur, max, nom, className = "" }: { valeur: number; max: number; nom: string; className?: string }) {
  const part = max > 0 ? Math.min(1, Math.max(0, valeur / max)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={nom}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(valeur, max)}
      className={`h-2.5 overflow-hidden rounded-full bg-track ${className}`}
    >
      <div className="h-full rounded-full bg-second transition-[width] duration-500" style={{ width: `${part * 100}%` }} />
    </div>
  );
}
