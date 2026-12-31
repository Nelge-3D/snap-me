"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Icone } from "@/components/Icons";
import { SnappyMessage } from "@/components/SnappyMascot";
import { jouerSon } from "@/lib/sons";
import type { Exercise } from "@/lib/types";

export function ExerciseCard({
  exercise,
  numero,
  total,
  gain,
  onAnswer,
}: {
  exercise: Exercise;
  numero: number;
  total: number;
  /** Texte affiché en cas de réussite, par exemple « +10 XP ». */
  gain?: string;
  onAnswer: (correct: boolean) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);

  const isAnswered = selected !== null;
  const isCorrect = selected === exercise.answer;
  const [before, after] = exercise.prompt.split("____");

  function handleSelect(option: string) {
    if (isAnswered) return;
    setSelected(option);
    void jouerSon(option === exercise.answer ? "juste" : "erreur");
    onAnswer(option === exercise.answer);
  }

  return (
    <div className="rounded-3xl bg-card p-5 shadow-sm ring-1 ring-surface-border">
      <p className="text-sm font-bold text-second">
        Exercice {numero}/{total}
      </p>
      <p className="mt-1.5 text-lg font-semibold">
        {before}
        <span className="mx-0.5 inline-block min-w-14 border-b-2 border-second text-center text-second">
          {isAnswered ? exercise.answer : "\u00A0"}
        </span>
        {after}
      </p>
      <motion.div
        className="mt-4 grid gap-2 sm:grid-cols-3"
        animate={isAnswered && !isCorrect ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}
      >
        {exercise.options.map((option, i) => {
          const bonne = option === exercise.answer;
          const choisie = option === selected;
          const style = !isAnswered
            ? "border-surface-border hover:border-second"
            : bonne
              ? "border-green-600 bg-green-50 font-bold text-green-800"
              : choisie
                ? "border-red-500 bg-red-50 text-red-800"
                : "border-surface-border text-muted";
          return (
            <button
              key={`${i}-${option}`}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelect(option)}
              className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl border-2 px-4 py-2 text-left font-medium transition active:scale-[0.98] ${style}`}
            >
              {option}
              {isAnswered && bonne && <Icone nom="valide" className="h-5 w-5" />}
              {isAnswered && choisie && !bonne && <Icone nom="croix" className="h-5 w-5" />}
            </button>
          );
        })}
      </motion.div>
      {isAnswered && (
        <SnappyMessage
          className="mt-4"
          mood={isCorrect ? "celebrate" : "encourage"}
          titre={isCorrect ? `Excellent !${gain ? ` ${gain}` : ""}` : "Presque !"}
        >
          {!isCorrect && `La bonne réponse était « ${exercise.answer} ».`}
        </SnappyMessage>
      )}
    </div>
  );
}
