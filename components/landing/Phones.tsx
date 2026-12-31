import { Icone, type NomIcone } from "@/components/Icons";
import { SnappyMascot } from "@/components/SnappyMascot";
import { Wordmark } from "@/components/Wordmark";

function Phone({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className} aria-hidden="true">
      <div className="relative aspect-[9/18.5] w-[15.5rem] overflow-hidden rounded-[2.4rem] border-[6px] border-foreground bg-background font-sans shadow-2xl shadow-accent/20">
        <div className="absolute left-1/2 top-2 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-foreground" />
        <div className="flex h-full flex-col px-3.5 pb-4 pt-9">{children}</div>
      </div>
    </div>
  );
}

function Xp({ xp }: { xp: number }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-accent-soft-strong px-2.5 py-1 text-[0.65rem] font-bold">
      <Icone nom="eclair" plein className="h-3 w-3 text-accent" />
      {xp} XP
    </span>
  );
}

function Bouton({ icone, children }: { icone?: NomIcone; children: React.ReactNode }) {
  return (
    <p className="flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-xs font-bold text-accent-foreground">
      {icone && <Icone nom={icone} className="h-4 w-4" />}
      {children}
    </p>
  );
}

function Jauge({ part }: { part: string }) {
  return (
    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-track">
      <span className="block h-full rounded-full bg-accent" style={{ width: part }} />
    </span>
  );
}

export function HomePhone({ className }: { className?: string }) {
  return (
    <Phone className={className}>
      <div className="flex items-center justify-between">
        <Wordmark className="text-lg" />
        <Xp xp={40} />
      </div>
      <div className="-mx-3.5 mt-3 flex items-center justify-between bg-accent-soft px-3.5 py-3">
        <p className="text-sm font-extrabold leading-tight">Apprends avec ce que tu vois</p>
        <SnappyMascot size={76} />
      </div>
      <div className="mt-3 space-y-2.5">
        <Bouton icone="camera">Prendre une photo</Bouton>
        <div className="rounded-xl bg-accent-soft p-2.5 text-[0.65rem] font-semibold">
          <p className="flex justify-between">
            Photos du jour <span>2 / 10</span>
          </p>
          <Jauge part="20%" />
        </div>
        <p className="pt-1 text-sm font-extrabold">Grammaire</p>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ["Présent", "livre", "Choisi", "100%"],
              ["Passé", "cadenas", "40/50 XP", "80%"],
              ["Futur", "cadenas", "40/150 XP", "27%"],
            ] as const
          ).map(([nom, icone, etat, part]) => (
            <div key={nom} className="rounded-xl bg-accent-soft p-2">
              <Icone nom={icone} className={`h-4 w-4 ${icone === "cadenas" ? "text-muted" : "text-accent"}`} />
              <p className="mt-1 text-[0.65rem] font-bold">{nom}</p>
              <p className="text-[0.5rem] text-muted">{etat}</p>
              <Jauge part={part} />
            </div>
          ))}
        </div>
      </div>
    </Phone>
  );
}

export function ResultPhone({ className }: { className?: string }) {
  return (
    <Phone className={className}>
      <p className="text-center text-xs font-bold">Résultat</p>
      <div className="mt-2 flex aspect-[6/5] items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 via-orange-100 to-sky-100 text-7xl">
        🪑
      </div>
      <div className="mt-3 flex items-start justify-between">
        <div>
          <p className="text-2xl font-extrabold leading-none">Chair</p>
          <p className="mt-1 text-sm text-muted">Chaise</p>
          <p className="ipa text-xs text-muted">/tʃɛər/</p>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-accent-soft-strong px-2.5 py-1.5 text-[0.65rem] font-bold text-accent-text">
          <Icone nom="son" className="h-3.5 w-3.5" />
          Écouter
        </span>
      </div>
      <div className="mt-3 rounded-xl bg-surface px-3 py-2.5">
        <p className="text-xs font-bold">This is a chair.</p>
        <p className="text-[0.65rem] text-muted">C&apos;est une chaise.</p>
      </div>
      <div className="mt-2.5">
        <Bouton>Pratiquer ce mot</Bouton>
      </div>
    </Phone>
  );
}

export function ExercisePhone({ className }: { className?: string }) {
  return (
    <Phone className={className}>
      <div className="flex items-center justify-between">
        <Wordmark className="text-lg" />
        <Xp xp={50} />
      </div>
      <p className="mt-5 text-[0.65rem] font-bold text-accent-text">Exercice 1/2</p>
      <p className="mt-1 text-sm font-semibold">
        I sit on the <span className="border-b-2 border-accent px-1 text-accent-text">chair</span>.
      </p>
      <div className="mt-3 space-y-1.5">
        {["chair", "window", "plant"].map((option, i) => (
          <p
            key={option}
            className={`flex items-center justify-between rounded-xl border-2 px-3 py-2 text-xs ${
              i === 0 ? "border-green-600 bg-green-50 font-bold text-green-800" : "border-surface-border text-muted"
            }`}
          >
            {option}
            {i === 0 && <Icone nom="valide" className="h-4 w-4" />}
          </p>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-2xl bg-accent-soft p-2.5">
        <SnappyMascot mood="celebrate" size={58} />
        <p className="text-xs font-bold">Excellent ! +10 XP</p>
      </div>
    </Phone>
  );
}
