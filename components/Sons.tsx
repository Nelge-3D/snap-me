"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Icone } from "@/components/Icons";
import { abonnerSons, jouerSon, preparerSons, reglerSons, sonsActifs } from "@/lib/sons";

/** Prépare les sons au premier geste, sans rien jouer. */
export function PreparerSons() {
  useEffect(() => {
    const gestes = ["pointerdown", "keydown"] as const;
    gestes.forEach((g) => window.addEventListener(g, preparerSons, { passive: true }));
    return () => gestes.forEach((g) => window.removeEventListener(g, preparerSons));
  }, []);
  return null;
}

/** La voix des mots n'est pas concernée : elle ne parle que si on la demande. */
export function ReglageSons() {
  const actifs = useSyncExternalStore(abonnerSons, sonsActifs, () => true);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actifs}
      onClick={() => {
        reglerSons(!actifs);
        if (!actifs) void jouerSon("tap");
      }}
      className="flex min-h-14 w-full items-center gap-4 rounded-2xl bg-surface p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-second"
    >
      <Icone nom="son" className="h-6 w-6 text-second" />
      <span className="flex-1">
        <span className="block font-semibold">Sons de l&apos;application</span>
        <span className="block text-sm text-muted">La prononciation des mots reste active.</span>
      </span>
      <span className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${actifs ? "bg-second" : "bg-muted"}`} aria-hidden="true">
        <span className={`h-5 w-5 rounded-full bg-white transition-transform ${actifs ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
