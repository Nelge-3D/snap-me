"use client";

import { useState } from "react";
import { Icone } from "@/components/Icons";
import { speak, type SpeakEvent } from "@/lib/speak";

type State = { phase: "idle" | SpeakEvent["phase"]; progress?: number };

const LABELS: Record<State["phase"], string> = {
  idle: "",
  loading: "Chargement de la voix",
  generating: "Préparation de la voix",
  playing: "Lecture en cours",
};

export function SpeakButton({ text, texteVisible = false }: { text: string; texteVisible?: boolean }) {
  const [state, setState] = useState<State>({ phase: "idle" });

  async function handleClick() {
    if (state.phase !== "idle") return;
    // Retour immédiat au toucher : on sait tout de suite que ça travaille.
    setState({ phase: "generating" });
    await speak(text, (event) =>
      setState({ phase: event.phase, progress: event.progress })
    );
    setState({ phase: "idle" });
  }

  const busy = state.phase === "loading" || state.phase === "generating";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={state.phase !== "idle"}
      aria-busy={busy}
      aria-label={
        state.phase === "idle"
          ? `Écouter "${text}"`
          : state.phase === "loading" && state.progress !== undefined
            ? `${LABELS.loading}, ${state.progress}%`
            : LABELS[state.phase]
      }
      className={`flex h-11 shrink-0 items-center justify-center gap-2 rounded-full text-accent-text transition active:scale-95 ${
        texteVisible ? "bg-accent-soft-strong px-5 font-bold" : "w-11 bg-card shadow-sm ring-1 ring-surface-border"
      }`}
    >
      {state.phase === "loading" && state.progress !== undefined ? (
        <span className="text-xs font-bold">{state.progress}%</span>
      ) : busy ? (
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent/30 border-t-accent" />
      ) : (
        <Icone nom="son" className={`h-5 w-5 ${state.phase === "playing" ? "animate-pulse" : ""}`} />
      )}
      {texteVisible && "Écouter"}
    </button>
  );
}
